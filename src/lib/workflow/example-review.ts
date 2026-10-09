import { executeGraph, type WFEdge, type WFNode } from './engine';
import { getNodeType } from './node-types';
import { validateGraph } from './validator';
import type { WorkflowExample } from './examples';

export interface ExampleTaskContent {
  title: string; scene: string; background: string; problem: string; targetUsers: string;
  requirements: string; recommendedFeatures: string[]; completionCriteria: string;
}
export interface ApprovedWorkflowExample {
  example: WorkflowExample;
  reviewedBy: string;
  reviewedAt: string;
  source: 'ai';
}
export interface ExampleDraft {
  example: WorkflowExample;
  receipt: string;
}
function fail(message: string): never { throw new Error(message); }
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('示例格式应为对象');
  return value as Record<string, unknown>;
}
function text(value: unknown, max = 600): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) fail('示例文字缺失或过长');
  return value.trim();
}
function array(value: unknown, min: number, max: number): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) fail(`示例列表数量应为 ${min}–${max}`);
  return value;
}
function strings(value: unknown, min: number, max: number): string[] { return array(value, min, max).map((v) => text(v)); }
const identifier = (value: unknown) => {
  const id = text(value, 80);
  if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(id)) fail('节点标识只能使用字母、数字、下划线和短横线');
  return id;
};
export function normalizeExampleTask(raw: unknown): ExampleTaskContent {
  const body = object(raw);
  const str = (key: string, max: number) => typeof body[key] === 'string' ? body[key].trim().slice(0, max) : '';
  const result = {
    title: str('title', 200), scene: str('scene', 120), background: str('background', 4000), problem: str('problem', 4000),
    targetUsers: str('targetUsers', 200) || '学生', requirements: str('requirements', 4000), completionCriteria: str('completionCriteria', 2000),
    recommendedFeatures: Array.isArray(body.recommendedFeatures) ? body.recommendedFeatures.filter((v): v is string => typeof v === 'string').map((v) => v.trim().slice(0, 200)).filter(Boolean).slice(0, 10) : [],
  };
  if (!result.title || !result.scene || !result.background || !result.problem || !result.requirements || !result.completionCriteria) fail('请先填写标题、场景、背景、问题、任务要求和完成标准');
  return result;
}
export function exampleHandles(node: WFNode): string[] {
  if (node.type === 'switch') return [...(node.data.config.cases as string[]), 'default'];
  return getNodeType(node.type)!.handles.map((handle) => handle.id);
}

/** Parse untrusted AI/client JSON before it can reach either the canvas or executor. */
export function parseWorkflowExample(raw: unknown): WorkflowExample {
  const value = object(raw);
  const graph = object(value.graph);
  const nodes: WFNode[] = array(graph.nodes, 3, 24).map((rawNode) => {
    const n = object(rawNode), data = object(n.data), config = object(data.config), position = object(n.position);
    const type = text(n.type, 40), definition = getNodeType(type);
    if (!definition) fail('示例包含不支持的节点类型');
    const cleanConfig: Record<string, string | string[]> = {};
    for (const field of definition.configFields) {
      const v = config[field.key];
      if (v === undefined || v === '') {
        if (field.required) fail(`节点缺少${field.label}`);
        continue;
      }
      cleanConfig[field.key] = field.type === 'cases' ? strings(v, 1, 6) : text(v, 800);
      if (field.options && !field.options.includes(String(cleanConfig[field.key]))) fail(`节点${field.label}不受支持`);
      if (['varName', 'resultVar', 'sourceVar'].includes(field.key) && !/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(v))) fail('变量名不合法');
    }
    if (type === 'switch') {
      const cases = cleanConfig.cases as string[];
      if (new Set(cases).size !== cases.length || cases.includes('default')) fail('选择分支不能重复或使用 default');
    }
    const x = position.x, y = position.y;
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 10000 || Math.abs(y) > 10000) fail('节点位置无效');
    return { id: identifier(n.id), type, position: { x, y }, data: { name: text(data.name, 80), config: cleanConfig } };
  });
  const ids = new Set(nodes.map((n) => n.id));
  if (ids.size !== nodes.length) fail('节点标识重复');
  const edges: WFEdge[] = array(graph.edges, 2, 48).map((rawEdge) => {
    const e = object(rawEdge);
    const source = identifier(e.source), target = identifier(e.target);
    if (!ids.has(source) || !ids.has(target)) fail('连线引用了不存在的节点');
    const sourceHandle = e.sourceHandle === null ? 'out' : text(e.sourceHandle, 600);
    const sourceNode = nodes.find((n) => n.id === source)!;
    if (!exampleHandles(sourceNode).includes(sourceHandle)) fail('连线出口无效');
    return { id: identifier(e.id), source, target, sourceHandle };
  });
  if (new Set(edges.map((e) => e.id)).size !== edges.length) fail('连线标识重复');
  if (new Set(edges.map((e) => JSON.stringify([e.source, e.sourceHandle]))).size !== edges.length) fail('同一个出口只能连接一个节点');
  for (const n of nodes) for (const handle of exampleHandles(n)) {
    if (!edges.some((e) => e.source === n.id && e.sourceHandle === handle)) fail(`「${n.data.name}」缺少出口连线`);
  }
  const notes = object(value.notes);
  const inputIds = nodes.filter((n) => n.type === 'input').map((n) => n.id);
  if (!inputIds.length || !nodes.some((n) => n.type === 'output')) fail('示例必须包含输入和输出');
  const example: WorkflowExample = {
    id: identifier(value.id), title: text(value.title, 80), structure: text(value.structure, 100), description: text(value.description, 1000),
    graph: { nodes, edges }, notes: Object.fromEntries(nodes.map((n) => [n.id, text(notes[n.id], 800)])),
    transfer: strings(value.transfer, 1, 5),
    cases: array(value.cases, 2, 12).map((rawCase) => {
      const c = object(rawCase), inputs = object(c.inputs);
      if (Object.keys(inputs).some((key) => !inputIds.includes(key))) fail('测试输入应使用输入节点 ID');
      return { label: text(c.label, 80), inputs: Object.fromEntries(inputIds.map((id) => [id, text(inputs[id], 400)])), outputs: strings(c.outputs, 1, 30) };
    }),
  };
  if (new Set(example.cases.map((c) => c.label)).size !== example.cases.length) fail('测试名称不能重复');
  return example;
}

export function checkWorkflowExample(example: WorkflowExample): void {
  const issues = validateGraph(example.graph);
  if (issues.length) fail(issues.map((issue) => issue.message).join('；'));
  const covered = new Set<string>();
  const visited = new Set<string>();
  for (const test of example.cases) {
    const result = executeGraph(example.graph, test.inputs);
    if (result.status !== 'success') fail(`测试「${test.label}」运行失败：${result.error?.message}`);
    if (JSON.stringify(result.outputs.map((o) => o.text)) !== JSON.stringify(test.outputs)) fail(`测试「${test.label}」的实际输出与预期不一致`);
    if (Object.values(result.finalVars).some((v) => typeof v === 'number' && !Number.isFinite(v))) fail('运算产生了无效数值');
    for (const entry of result.trace) {
      visited.add(entry.nodeId);
      if (entry.branch) covered.add(JSON.stringify([entry.nodeId, entry.branch]));
    }
    for (const output of result.outputs) if (/\{[A-Za-z_][A-Za-z0-9_]*\}/.test(output.text)) fail('输出引用了尚未赋值的变量');
  }
  for (const node of example.graph.nodes) {
    if (!visited.has(node.id)) fail(`测试尚未覆盖「${node.data.name}」节点`);
    if (['condition', 'switch', 'for_loop', 'while_loop'].includes(node.type)) {
      for (const handle of exampleHandles(node)) if (!covered.has(JSON.stringify([node.id, handle]))) fail(`测试尚未覆盖「${node.data.name}」的 ${handle} 分支`);
    }
  }
}
