import { getNodeType, NODE_TYPE_MAP } from './node-types';
import type { WFGraph, WFNode } from './engine';

export interface ValidationIssue {
  level: 'error' | 'warning';
  nodeId?: string;
  nodeName?: string;
  message: string;
}

function definedVarsOf(graph: WFGraph): Set<string> {
  const defined = new Set<string>();
  for (const n of graph.nodes) {
    const cfg = n.data?.config ?? {};
    const add = (key: string) => {
      const v = cfg[key];
      if (typeof v === 'string' && v.trim()) defined.add(v.trim());
    };
    if (n.type === 'input' || n.type === 'variable') add('varName');
    if (n.type === 'arithmetic' || n.type === 'compare' || n.type === 'logic' || n.type === 'array') add('resultVar');
    if (n.type === 'for_loop') add('varName');
  }
  return defined;
}

function referencedVarsOf(graph: WFGraph): Map<string, string[]> {
  const refs = new Map<string, string[]>();
  const push = (nodeId: string, value: unknown) => {
    if (typeof value !== 'string') return;
    const v = value.trim();
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(v)) {
      const list = refs.get(v) ?? [];
      list.push(nodeId);
      refs.set(v, list);
    }
  };
  for (const n of graph.nodes) {
    const cfg = n.data?.config ?? {};
    if (n.type === 'variable') push(n.id, cfg.value);
    if (n.type === 'arithmetic' || n.type === 'compare' || n.type === 'logic') {
      push(n.id, cfg.left);
      push(n.id, cfg.right);
    }
    if (n.type === 'condition' || n.type === 'while_loop') {
      push(n.id, cfg.left);
      push(n.id, cfg.right);
    }
    if (n.type === 'switch' || n.type === 'array') push(n.id, cfg.varName ?? cfg.sourceVar);
    if (n.type === 'for_loop') {
      push(n.id, cfg.from);
      push(n.id, cfg.to);
      push(n.id, cfg.step);
    }
    if (n.type === 'output' && typeof cfg.template === 'string') {
      for (const m of cfg.template.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g)) {
        push(n.id, m[1]);
      }
    }
  }
  return refs;
}

function findUnlockedNodeIssues(graph: WFGraph, unlockedChapterMax: number): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const n of graph.nodes) {
    const def = getNodeType(n.type);
    if (def && def.chapterNo > unlockedChapterMax) {
      issues.push({
        level: 'error',
        nodeId: n.id,
        nodeName: n.data?.name || def.name,
        message: `「${def.name}」节点需要第 ${def.chapterNo} 章的知识，还没有解锁。当前教学进度到第 ${unlockedChapterMax} 章`,
      });
    }
  }
  return issues;
}

export function validateGraph(
  graph: WFGraph,
  unlockedChapterMax: number,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const name = (n: WFNode): string => n.data?.name || NODE_TYPE_MAP[n.type]?.name || n.type;

  const starts = graph.nodes.filter((n) => n.type === 'start');
  const ends = graph.nodes.filter((n) => n.type === 'end');

  if (starts.length === 0) {
    issues.push({ level: 'error', message: '任务流缺少「开始」节点——每个算法都要有明确的起点' });
  }
  if (starts.length > 1) {
    issues.push({ level: 'error', message: '任务流只能有一个「开始」节点，请删除多余的' });
  }
  if (ends.length === 0) {
    issues.push({ level: 'error', message: '任务流缺少「结束」节点——算法必须在有限步骤内结束' });
  }

  if (starts.length > 0 && ends.length > 0) {
    const outgoing = new Map<string, string[]>();
    for (const e of graph.edges) {
      const list = outgoing.get(e.source) ?? [];
      list.push(e.target);
      outgoing.set(e.source, list);
    }

    const start = starts[0];
    const visited = new Set<string>([start.id]);
    const queue = [start.id];
    while (queue.length > 0) {
      const id = queue.shift()!;
      for (const t of outgoing.get(id) ?? []) {
        if (!visited.has(t)) {
          visited.add(t);
          queue.push(t);
        }
      }
    }

    for (const n of graph.nodes) {
      if (!visited.has(n.id)) {
        issues.push({
          level: 'warning',
          nodeId: n.id,
          nodeName: name(n),
          message: `「${name(n)}」节点没有连接到主流程，不会被执行到`,
        });
      }
    }

    const reachableEnd = ends.some((e) => visited.has(e.id));
    if (!reachableEnd && starts.length === 1 && graph.nodes.length > 1) {
      issues.push({ level: 'error', message: '从「开始」节点出发，走不到任何「结束」节点——流程可能断在中间了' });
    }

    for (const n of graph.nodes) {
      const outs = outgoing.get(n.id) ?? [];
      if (n.type !== 'end' && outs.length === 0) {
        issues.push({
          level: 'error',
          nodeId: n.id,
          nodeName: name(n),
          message: `「${name(n)}」节点是流程的「断头路」，后面没有连线了`,
        });
      }
    }

    for (const n of graph.nodes) {
      const handles = (outgoing.get(n.id) ?? []);
      const handleIds = new Set(
        graph.edges.filter((e) => e.source === n.id).map((e) => e.sourceHandle ?? 'out'),
      );
      if (n.type === 'condition') {
        for (const h of ['true', 'false']) {
          if (!handleIds.has(h)) {
            issues.push({
              level: 'error',
              nodeId: n.id,
              nodeName: name(n),
              message: `条件判断「${name(n)}」缺少${h === 'true' ? '「真」' : '「假」'}分支的连线——两种结果都要有去向`,
            });
          }
        }
      }
      if (n.type === 'switch') {
        if (!handleIds.has('default')) {
          issues.push({
            level: 'warning',
            nodeId: n.id,
            nodeName: name(n),
            message: `多分支选择「${name(n)}」建议连接「默认」分支，否则遇到没有匹配的值时流程会中断`,
          });
        }
      }
      if (n.type === 'while_loop' || n.type === 'for_loop') {
        for (const h of ['loop', 'exit']) {
          if (!handleIds.has(h)) {
            issues.push({
              level: 'error',
              nodeId: n.id,
              nodeName: name(n),
              message: `循环节点「${name(n)}」缺少${h === 'loop' ? '「循环体」' : '「退出循环」'}分支的连线`,
            });
          }
        }
      }
      if (handles.length === 0 && n.type !== 'end') {
        const def = getNodeType(n.type);
        if (def && def.handles.length > 0) {
          issues.push({
            level: 'error',
            nodeId: n.id,
            nodeName: name(n),
            message: `「${name(n)}」节点没有任何连线`,
          });
        }
      }
    }
  }

  for (const n of graph.nodes) {
    const def = getNodeType(n.type);
    if (!def) {
      issues.push({ level: 'error', nodeId: n.id, nodeName: n.type, message: `未知节点类型：${n.type}` });
      continue;
    }
    const cfg = n.data?.config ?? {};
    for (const field of def.configFields) {
      if (!field.required) continue;
      const v = cfg[field.key];
      const empty = v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
      if (empty) {
        issues.push({
          level: 'error',
          nodeId: n.id,
          nodeName: name(n),
          message: `「${name(n)}」节点还没有设置「${field.label}」`,
        });
      }
    }
  }

  const defined = definedVarsOf(graph);
  const referenced = referencedVarsOf(graph);
  for (const [varName, nodeIds] of referenced) {
    if (!defined.has(varName)) {
      const firstNode = graph.nodes.find((n) => nodeIds.includes(n.id));
      issues.push({
        level: 'warning',
        nodeId: firstNode?.id,
        nodeName: firstNode ? name(firstNode) : undefined,
        message: `变量 ${varName} 在任务流中还没有定义——请先用「信息输入」或「变量设置」节点给它赋值`,
      });
    }
  }

  issues.push(...findUnlockedNodeIssues(graph, unlockedChapterMax));

  return issues;
}
