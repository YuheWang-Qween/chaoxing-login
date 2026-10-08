import { getNodeType } from './node-types';

export interface WFNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: {
    name?: string;
    config: Record<string, string | string[]>;
  };
}

export interface WFEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle: string | null;
}

export interface WFGraph {
  nodes: WFNode[];
  edges: WFEdge[];
}

export interface ExecTraceEntry {
  nodeId: string;
  nodeName: string;
  detail: string;
  branch?: string;
}

export interface ExecOutput {
  nodeId: string;
  text: string;
}

export interface ExecError {
  nodeId: string;
  nodeName: string;
  message: string;
}

export interface ExecResult {
  status: 'success' | 'error';
  trace: ExecTraceEntry[];
  outputs: ExecOutput[];
  finalVars: Record<string, string | number | boolean>;
  error?: ExecError;
  steps: number;
}

const MAX_STEPS = 500;
const VAR_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

type VarValue = string | number | boolean;

export function resolveValue(raw: string, vars: Map<string, VarValue>): VarValue {
  const trimmed = raw.trim();
  const v = vars.get(trimmed);
  if (v !== undefined) return v;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

function formatValue(v: VarValue): string {
  return String(v);
}

export function renderTemplate(template: string, vars: Map<string, VarValue>): string {
  return template.replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (match, name: string) => {
    const v = vars.get(name);
    return v === undefined ? match : formatValue(v);
  });
}

function toNumber(v: VarValue, ctx: string): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim())) return Number(v.trim());
  throw new Error(`${ctx}：${formatValue(v)} 不是数字，无法参与${ctx.includes('比较') ? '比较' : '运算'}`);
}

function compare(op: string, left: VarValue, right: VarValue, ctx: string): boolean {
  const ln = toNumber(left, ctx);
  const rn = toNumber(right, ctx);
  switch (op) {
    case '>': return ln > rn;
    case '<': return ln < rn;
    case '>=': return ln >= rn;
    case '<=': return ln <= rn;
    case '==': return ln === rn;
    case '!=': return ln !== rn;
    default: throw new Error(`${ctx}：不支持的比较方式 ${op}`);
  }
}

export function executeGraph(
  graph: WFGraph,
  inputs: Record<string, string> = {},
): ExecResult {
  const trace: ExecTraceEntry[] = [];
  const outputs: ExecOutput[] = [];
  const vars = new Map<string, VarValue>();
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const outgoing = new Map<string, WFEdge[]>();
  for (const e of graph.edges) {
    const list = outgoing.get(e.source) ?? [];
    list.push(e);
    outgoing.set(e.source, list);
  }

  const nodeName = (id: string): string => nodeMap.get(id)?.data?.name || getNodeType(nodeMap.get(id)?.type ?? '')?.name || id;

  const fail = (node: WFNode | undefined, message: string): ExecResult => ({
    status: 'error',
    trace,
    outputs,
    finalVars: Object.fromEntries(vars),
    error: { nodeId: node?.id ?? '', nodeName: nodeName(node?.id ?? ''), message },
    steps: 0,
  });

  const startNode = graph.nodes.find((n) => n.type === 'start');
  if (!startNode) return fail(undefined, '任务流缺少「开始」节点，无法执行');
  if (graph.nodes.filter((n) => n.type === 'start').length > 1) {
    return fail(undefined, '任务流存在多个「开始」节点，请只保留一个');
  }

  const nextEdge = (node: WFNode, handle: string): WFEdge | undefined =>
    (outgoing.get(node.id) ?? []).find((e) => (e.sourceHandle ?? 'out') === handle);

  let current: WFNode | undefined = startNode;
  let steps = 0;

  while (current && steps < MAX_STEPS) {
    steps++;
    const def = getNodeType(current.type);
    if (!def) return fail(current, `未知的节点类型：${current.type}`);
    const cfg = current.data.config ?? {};
    const get = (k: string): string => String(cfg[k] ?? '').trim();

    if (current.type === 'start') {
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: '任务流开始执行' });
      current = nodeMap.get(nextEdge(current, 'out')?.target ?? '');
      if (!current) return fail(startNode, '「开始」节点没有连线到任何节点');
      continue;
    }

    if (current.type === 'end') {
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: '任务流执行结束' });
      return {
        status: 'success',
        trace,
        outputs,
        finalVars: Object.fromEntries(vars),
        steps,
      };
    }

    if (current.type === 'input') {
      const varName = get('varName');
      if (!varName) return fail(current, '信息输入节点没有设置变量名');
      if (!VAR_NAME_RE.test(varName)) return fail(current, `变量名 ${varName} 不合法：只能用字母、数字、下划线，且不能以数字开头`);
      const provided = inputs[current.id] ?? get('defaultValue');
      if (provided === undefined || provided === '') return fail(current, `信息输入节点「${nodeName(current.id)}」缺少输入值，也没有设置默认值`);
      const varType = get('varType') || 'number';
      let value: VarValue;
      if (varType === 'number') {
        if (!/^-?\d+(\.\d+)?$/.test(String(provided).trim())) return fail(current, `输入的「${provided}」不是数字，但变量 ${varName} 是数字类型`);
        value = Number(String(provided).trim());
      } else {
        value = String(provided);
      }
      vars.set(varName, value);
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `输入 ${varName} = ${formatValue(value)}` });
      const prev = current;
      current = nodeMap.get(nextEdge(prev, 'out')?.target ?? '');
      if (!current) return fail(prev, `「${nodeName(prev.id)}」之后没有连线`);
      continue;
    }

    if (current.type === 'output') {
      const template = get('template');
      if (!template) return fail(current, '结果输出节点没有设置输出内容');
      const text = renderTemplate(template, vars);
      outputs.push({ nodeId: current.id, text });
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `输出：${text}` });
      const prev = current;
      current = nodeMap.get(nextEdge(prev, 'out')?.target ?? '');
      if (!current) return fail(prev, `「${nodeName(prev.id)}」之后没有连线`);
      continue;
    }

    if (current.type === 'variable') {
      const varName = get('varName');
      if (!varName) return fail(current, '变量设置节点没有设置变量名');
      if (!VAR_NAME_RE.test(varName)) return fail(current, `变量名 ${varName} 不合法`);
      if (!get('value')) return fail(current, '变量设置节点没有设置值');
      const value = resolveValue(get('value'), vars);
      vars.set(varName, value);
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `设置 ${varName} = ${formatValue(value)}` });
      const prev = current;
      current = nodeMap.get(nextEdge(prev, 'out')?.target ?? '');
      if (!current) return fail(prev, `「${nodeName(prev.id)}」之后没有连线`);
      continue;
    }

    if (current.type === 'arithmetic') {
      const resultVar = get('resultVar');
      if (!resultVar || !get('left') || !get('right')) return fail(current, '算术运算节点配置不完整');
      if (!VAR_NAME_RE.test(resultVar)) return fail(current, `结果变量名 ${resultVar} 不合法`);
      const left = toNumber(resolveValue(get('left'), vars), '算术运算');
      const right = toNumber(resolveValue(get('right'), vars), '算术运算');
      const op = get('operator') || '+';
      let result: number;
      switch (op) {
        case '+': result = left + right; break;
        case '-': result = left - right; break;
        case '*': result = left * right; break;
        case '/':
          if (right === 0) return fail(current, '除数为 0：数学上不允许除以零，请检查参与运算的变量值');
          result = left / right; break;
        case '%':
          if (right === 0) return fail(current, '取余的除数为 0，请检查参与运算的变量值');
          result = left % right; break;
        default: return fail(current, `不支持的运算符：${op}`);
      }
      vars.set(resultVar, result);
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `${get('left')} ${op} ${get('right')} → ${resultVar} = ${result}` });
      const prev = current;
      current = nodeMap.get(nextEdge(prev, 'out')?.target ?? '');
      if (!current) return fail(prev, `「${nodeName(prev.id)}」之后没有连线`);
      continue;
    }

    if (current.type === 'compare') {
      const resultVar = get('resultVar');
      if (!resultVar || !get('left') || !get('right')) return fail(current, '比较运算节点配置不完整');
      if (!VAR_NAME_RE.test(resultVar)) return fail(current, `结果变量名 ${resultVar} 不合法`);
      const left = resolveValue(get('left'), vars);
      const right = resolveValue(get('right'), vars);
      const result = compare(get('operator') || '>=', left, right, '比较运算');
      vars.set(resultVar, result);
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `${get('left')} ${get('operator')} ${get('right')} → ${resultVar} = ${result ? '真' : '假'}` });
      const prev = current;
      current = nodeMap.get(nextEdge(prev, 'out')?.target ?? '');
      if (!current) return fail(prev, `「${nodeName(prev.id)}」之后没有连线`);
      continue;
    }

    if (current.type === 'logic') {
      const resultVar = get('resultVar');
      const leftRaw = get('left');
      if (!resultVar || !leftRaw) return fail(current, '逻辑运算节点配置不完整');
      const op = get('operator') || 'and';
      const left = resolveValue(leftRaw, vars);
      const toBool = (v: VarValue): boolean => {
        if (typeof v === 'boolean') return v;
        if (typeof v === 'number') return v !== 0;
        const s = v.trim();
        if (s === '真' || s.toLowerCase() === 'true') return true;
        if (s === '假' || s.toLowerCase() === 'false') return false;
        throw new Error(`逻辑运算：${formatValue(v)} 不是真/假值，请先用比较运算得到判断结果`);
      };
      let result: boolean;
      try {
        if (op === 'not') {
          result = !toBool(left);
        } else {
          if (!get('right')) return fail(current, `逻辑「${op === 'and' ? '与' : '或'}」运算需要两个条件`);
          const right = resolveValue(get('right'), vars);
          result = op === 'and' ? toBool(left) && toBool(right) : toBool(left) || toBool(right);
        }
      } catch (err) {
        return fail(current, err instanceof Error ? err.message : '逻辑运算失败');
      }
      vars.set(resultVar, result);
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `${leftRaw} ${op}${get('right') ? ` ${get('right')}` : ''} → ${resultVar} = ${result ? '真' : '假'}` });
      const prev = current;
      current = nodeMap.get(nextEdge(prev, 'out')?.target ?? '');
      if (!current) return fail(prev, `「${nodeName(prev.id)}」之后没有连线`);
      continue;
    }

    if (current.type === 'condition') {
      if (!get('left') || !get('right')) return fail(current, '条件判断节点没有设置完整的判断条件');
      const left = resolveValue(get('left'), vars);
      const right = resolveValue(get('right'), vars);
      let result: boolean;
      try {
        result = compare(get('operator') || '>=', left, right, '条件判断');
      } catch (err) {
        return fail(current, err instanceof Error ? err.message : '条件判断失败');
      }
      const handle = result ? 'true' : 'false';
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `判断 ${get('left')} ${get('operator')} ${get('right')}：${result ? '真' : '假'}`, branch: handle });
      const edge = nextEdge(current, handle);
      if (!edge) return fail(current, `条件判断的结果是「${result ? '真' : '假'}」，但没有连接对应的分支，请补上这条连线`);
      current = nodeMap.get(edge.target);
      continue;
    }

    if (current.type === 'switch') {
      const varName = get('varName');
      if (!varName) return fail(current, '多分支选择节点没有设置判断变量');
      const value = vars.get(varName);
      if (value === undefined) return fail(current, `变量 ${varName} 还没有定义，请先通过输入或变量设置节点给它赋值`);
      const cases = Array.isArray(cfg.cases) ? cfg.cases.map(String) : [];
      const matched = cases.find((c) => c.trim() === formatValue(value).trim());
      const handle = matched !== undefined ? matched : 'default';
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `${varName} = ${formatValue(value)}，匹配分支「${handle}」`, branch: handle });
      const edge = nextEdge(current, handle);
      if (!edge) {
        return fail(current, matched !== undefined
          ? `分支「${matched}」还没有连线，请把它连接到对应的下一步`
          : `变量 ${varName} 的值 ${formatValue(value)} 不在任何分支中，也没有默认分支可以走`);
      }
      current = nodeMap.get(edge.target);
      continue;
    }

    if (current.type === 'while_loop') {
      if (!get('left') || !get('right')) return fail(current, '条件循环节点没有设置完整的继续条件');
      const left = resolveValue(get('left'), vars);
      const right = resolveValue(get('right'), vars);
      let keepGoing: boolean;
      try {
        keepGoing = compare(get('operator') || '>', left, right, '循环条件');
      } catch (err) {
        return fail(current, err instanceof Error ? err.message : '循环条件判断失败');
      }
      const handle = keepGoing ? 'loop' : 'exit';
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `循环条件 ${get('left')} ${get('operator')} ${get('right')}：${keepGoing ? '继续循环' : '退出循环'}`, branch: handle });
      const edge = nextEdge(current, handle);
      if (!edge) return fail(current, `循环节点缺少「${keepGoing ? '循环体' : '退出循环'}」分支的连线`);
      current = nodeMap.get(edge.target);
      continue;
    }

    if (current.type === 'for_loop') {
      const varName = get('varName');
      if (!varName || !get('from') || !get('to')) return fail(current, '计数循环节点配置不完整');
      if (!VAR_NAME_RE.test(varName)) return fail(current, `计数变量名 ${varName} 不合法`);
      const from = toNumber(resolveValue(get('from'), vars), '计数循环');
      const to = toNumber(resolveValue(get('to'), vars), '计数循环');
      const step = get('step') ? toNumber(resolveValue(get('step'), vars), '计数循环') : 1;
      if (step === 0) return fail(current, '计数循环的步长不能为 0，否则永远数不到终点');
      let i = from;
      if (!vars.has(varName) || typeof vars.get(varName) !== 'number' || (vars.get(varName) as number) < from) {
        i = from;
      } else {
        i = (vars.get(varName) as number) + step;
      }
      const keepGoing = step > 0 ? i <= to : i >= to;
      vars.set(varName, i);
      const handle = keepGoing ? 'loop' : 'exit';
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `计数 ${varName} = ${i}${keepGoing ? `（≤ ${to}，继续循环）` : `（超出 ${to}，退出循环）`}`, branch: handle });
      const edge = nextEdge(current, handle);
      if (!edge) return fail(current, `循环节点缺少「${keepGoing ? '循环体' : '退出循环'}分支」的连线`);
      current = nodeMap.get(edge.target);
      continue;
    }

    if (current.type === 'array') {
      const sourceVar = get('sourceVar');
      const resultVar = get('resultVar');
      if (!sourceVar || !resultVar || !get('operation')) return fail(current, '数组数据处理节点配置不完整');
      const source = vars.get(sourceVar);
      if (source === undefined) return fail(current, `变量 ${sourceVar} 还没有定义，请先输入一组用逗号分隔的数据`);
      const parts = formatValue(source).split(/[,，、\s]+/).filter(Boolean).map((s) => toNumber(s.trim(), '数组处理'));
      if (parts.length === 0) return fail(current, `变量 ${sourceVar} 中没有可统计的数据`);
      const op = get('operation');
      let result: number;
      switch (op) {
        case '求和': result = parts.reduce((a, b) => a + b, 0); break;
        case '平均': result = parts.reduce((a, b) => a + b, 0) / parts.length; break;
        case '最大': result = Math.max(...parts); break;
        case '最小': result = Math.min(...parts); break;
        case '计数': result = parts.length; break;
        default: return fail(current, `不支持的统计方式：${op}`);
      }
      vars.set(resultVar, result);
      trace.push({ nodeId: current.id, nodeName: nodeName(current.id), detail: `对 ${sourceVar}（${parts.length} 个数据）${op} → ${resultVar} = ${result}` });
      const prev = current;
      current = nodeMap.get(nextEdge(prev, 'out')?.target ?? '');
      if (!current) return fail(prev, `「${nodeName(prev.id)}」之后没有连线`);
      continue;
    }

    return fail(current, `节点类型 ${current.type} 暂不支持执行`);
  }

  if (steps >= MAX_STEPS) {
    return {
      status: 'error',
      trace,
      outputs,
      finalVars: Object.fromEntries(vars),
      error: { nodeId: current?.id ?? '', nodeName: current ? nodeName(current.id) : '', message: `执行超过 ${MAX_STEPS} 步被安全终止——任务流可能存在停不下来的循环，请检查循环的退出条件` },
      steps,
    };
  }

  return fail(current, '任务流执行意外中断：没有走到「结束」节点');
}
