'use client';

import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, ReactFlowProvider, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { BookOpen, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { executeGraph, type ExecResult } from '@/lib/workflow/engine';
import { WORKFLOW_EXAMPLES, type WorkflowExample } from '@/lib/workflow/examples';
import { getProjectExample } from '@/lib/workflow/project-examples';
import type { TaskInfo } from '@/lib/types';
import { getNodeType } from '@/lib/workflow/node-types';
import { sourceHandlesFor } from './canvas-node';

type ExampleNode = Node<{ label: string; nodeType: string; config: Record<string, string | string[]>; executed: boolean }, 'example'>;

function ExampleDiagramNode({ data, selected }: NodeProps<ExampleNode>) {
  const handles = sourceHandlesFor(data.nodeType, data.config);
  return (
    <div className={`w-40 rounded-xl border bg-card px-3 py-2.5 shadow-sm ${selected ? 'border-primary ring-2 ring-primary/20' : data.executed ? 'border-success/30 bg-success/10' : 'border-border'}`}>
      {data.nodeType !== 'start' && <Handle type="target" position={Position.Left} />}
      <p className="text-[10px] text-muted-foreground">{getNodeType(data.nodeType)?.name}</p>
      <p className="mt-0.5 text-xs font-semibold text-foreground">{data.label}</p>
      {handles.map((handle, index) => (
        <Handle key={handle.id} type="source" position={Position.Right} id={handle.id}
          style={{ top: `${((index + 1) / (handles.length + 1)) * 100}%` }} />
      ))}
    </div>
  );
}

const exampleNodeTypes = { example: ExampleDiagramNode };

export function WorkflowExamplesDialog({ open, onOpenChange, task }: { open: boolean; onOpenChange: (open: boolean) => void; task: TaskInfo }) {
  const returnFocusRef = useRef<HTMLElement | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92svh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl"
        onOpenAutoFocus={() => { returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
        onCloseAutoFocus={(event) => { event.preventDefault(); returnFocusRef.current?.focus(); }}>
        <DialogHeader className="shrink-0 border-b border-border px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-base"><BookOpen className="h-4 w-4 text-primary" />参考示例</DialogTitle>
          <DialogDescription className="pr-6 text-xs leading-6">先看怎么连接，再看怎么填写，最后换一组输入试运行。示例在独立区域运行，你的画布会保留。</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto"><WorkflowExampleExplorer key={task.id} task={task} /></div>
        <div className="flex shrink-0 justify-end border-t border-border bg-card px-5 py-3">
          <DialogClose asChild><Button variant="outline" size="sm">回到我的流程</Button></DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function WorkflowExampleExplorer({ task }: { task: TaskInfo }) {
  const match = getProjectExample(task);
  const examples = [match.example, ...WORKFLOW_EXAMPLES.filter((item) => item.id !== match.example.id)];
  const [exampleId, setExampleId] = useState(match.example.id);
  const example = examples.find((item) => item.id === exampleId) ?? match.example;
  return (
    <div className="bg-muted">
      <div className="border-b border-border bg-primary/60 px-5 py-4">
        <p className="text-[11px] font-medium text-primary">{match.kind === 'reviewed' ? '本项目配套示例 · 教师已审核' : match.kind === 'related' ? '本项目配套示例' : '本项目基础参考'}</p>
        <p className="mt-1 text-sm font-semibold text-foreground">{task.title}</p>
        <p className="mt-1 text-xs leading-6 text-secondary-foreground">{match.reason}</p>
      </div>
      <div className="flex gap-2 overflow-x-auto border-b border-border bg-card p-4" role="group" aria-label="选择参考示例">
        {examples.map((item) => (
          <button key={item.id} type="button" aria-pressed={exampleId === item.id} onClick={() => setExampleId(item.id)}
            className={`min-w-40 flex-1 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${exampleId === item.id ? 'border-primary/40 bg-primary/5 text-primary' : 'border-border text-secondary-foreground hover:bg-muted'}`}>
            <span className="block text-sm font-semibold">{item.title}{item.id === match.example.id && <span className="ml-2 text-[10px] font-normal">项目参考</span>}</span>
            <span className="mt-1 block whitespace-nowrap text-[11px] text-muted-foreground">{item.structure}</span>
          </button>
        ))}
      </div>
      <ExampleDetail key={example.id} example={example} />
    </div>
  );
}

export function ExampleDetail({ example, onRunSuccess }: { example: WorkflowExample; onRunSuccess?: () => void }) {
  const inputId = useId();
  const inputs = example.graph.nodes.filter((node) => node.type === 'input');
  const [selectedId, setSelectedId] = useState(inputs[0]?.id ?? example.graph.nodes[0].id);
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(inputs.map((node) => [node.id, String(node.data.config.defaultValue ?? '')])));
  const [result, setResult] = useState<ExecResult | null>(null);
  const [runError, setRunError] = useState('');
  const selected = example.graph.nodes.find((node) => node.id === selectedId) ?? example.graph.nodes[0];
  const definition = getNodeType(selected.type);
  const executed = new Set(result?.trace.map((entry) => entry.nodeId) ?? []);
  const diagramNodes: ExampleNode[] = example.graph.nodes.map((node) => ({
    id: node.id, type: 'example', position: node.position, selected: node.id === selectedId,
    data: { label: node.data.name ?? node.type, nodeType: node.type, config: node.data.config, executed: executed.has(node.id) },
  }));
  const diagramEdges = useMemo(() => example.graph.edges.map((edge) => {
    const wasTaken = result?.trace.some((entry, index, trace) => entry.nodeId === edge.source && trace[index + 1]?.nodeId === edge.target && (!entry.branch || entry.branch === edge.sourceHandle));
    return { ...edge, sourceHandle: edge.sourceHandle ?? undefined, type: 'smoothstep', label: edge.sourceHandle === 'true' ? '真' : edge.sourceHandle === 'false' ? '假' : '',
      markerEnd: { type: MarkerType.ArrowClosed }, style: { stroke: wasTaken ? '#9bcbb2' : '#688c88', strokeWidth: wasTaken ? 2.5 : 1.5 }, labelStyle: { fontSize: 12 } };
  }), [example.graph.edges, result]);

  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRunError('');
    try {
      const next = executeGraph(example.graph, values);
      setResult(next);
      if (next.status === 'success') onRunSuccess?.();
    } catch (error) {
      setResult(null);
      setRunError(error instanceof Error ? error.message : '示例运行失败，请检查输入。');
    }
  }

  return (
    <div className="p-4 sm:p-5">
      <h3 className="text-base font-semibold text-foreground">{example.title}</h3>
      <p className="mt-1 text-xs leading-6 text-secondary-foreground">{example.description}</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-xl border border-border bg-card" aria-label="示例流程图">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <h4 className="text-xs font-semibold text-foreground">看连接</h4>
              <p className="text-[11px] text-muted-foreground">点击节点查看配置 · 可缩放</p>
            </div>
            <div className="h-64 sm:h-72">
              <ReactFlowProvider>
                <ReactFlow nodes={diagramNodes} edges={diagramEdges} nodeTypes={exampleNodeTypes}
                  onNodeClick={(_, node) => setSelectedId(node.id)} fitView fitViewOptions={{ padding: 0.15 }}
                  nodesDraggable={false} nodesConnectable={false} edgesFocusable={false} deleteKeyCode={null}
                  minZoom={0.25} maxZoom={1.5} proOptions={{ hideAttribution: true }}>
                  <Background color="#2b3e3d" gap={20} /><Controls showInteractive={false} />
                </ReactFlow>
              </ReactFlowProvider>
            </div>
          </section>
          <section className="rounded-xl border border-border bg-card p-4" aria-label="示例节点配置">
            <h4 className="text-xs font-semibold text-foreground">看填写</h4>
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="选择要查看的节点">
              {example.graph.nodes.map((node) => <button type="button" key={node.id} aria-pressed={selectedId === node.id} onClick={() => setSelectedId(node.id)}
                className={`rounded-md border px-2 py-1.5 text-[11px] focus-visible:outline-2 focus-visible:outline-primary ${selectedId === node.id ? 'border-primary/40 bg-primary/5 text-primary' : 'border-border text-secondary-foreground hover:bg-muted'}`}>{node.data.name}</button>)}
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">{selected.data.name} <span className="text-xs font-normal text-muted-foreground">· {definition?.name}</span></p>
            <dl className="mt-2 divide-y divide-border text-xs">
              {definition?.configFields.map((field) => (
                <div key={field.key} className="grid grid-cols-[100px_minmax(0,1fr)] gap-3 py-2">
                  <dt className="text-muted-foreground">{field.label}</dt>
                  <dd className="break-words font-mono text-foreground">{String(selected.data.config[field.key] ?? '无需填写')}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 rounded-lg bg-accent px-3 py-2 text-xs leading-6 text-primary">{example.notes[selected.id] ?? (selected.type === 'start' ? '从「开始」右侧连接点连到下一节点的左侧。' : selected.type === 'end' ? '各条分支都要有去向，最后连到「结束」。' : '对照上方字段，在自己的画布里填写对应配置。')}</p>
          </section>
        </div>
        <div className="min-w-0 space-y-4">
          <section className="rounded-xl border border-border bg-card p-4">
            <h4 className="text-xs font-semibold text-foreground">改输入，试着运行</h4>
            <form onSubmit={run} className="mt-3 space-y-3">
              {inputs.map((node) => <div key={node.id} className="space-y-1.5">
                <Label htmlFor={`${inputId}-${node.id}`} className="text-xs text-secondary-foreground">{String(node.data.config.label)}</Label>
                <Input id={`${inputId}-${node.id}`} value={values[node.id] ?? ''} inputMode={node.data.config.varType === 'number' ? 'decimal' : 'text'}
                  onChange={(event) => { setValues((previous) => ({ ...previous, [node.id]: event.target.value })); setResult(null); setRunError(''); }} className="h-9 bg-card" />
              </div>)}
              <Button type="submit" className="h-9 w-full bg-success text-xs hover:bg-success/85"><Play className="h-3.5 w-3.5" />运行这个示例</Button>
            </form>
            <p className="mt-4 text-[11px] text-muted-foreground">也可以填入一组测试数据：</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {example.cases.map((testCase) => <Button key={testCase.label} size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => { setValues({ ...testCase.inputs }); setResult(null); setRunError(''); }}>{testCase.label}</Button>)}
            </div>
            <div className="mt-4" aria-live="polite" aria-atomic="true">
              {runError || result?.status === 'error' ? <p className="rounded-lg bg-destructive/10 p-3 text-xs leading-6 text-destructive">{runError || result?.error?.message}</p>
                : result ? <div className="rounded-lg border border-success/30 bg-success/10 p-3"><p className="mb-1 text-[11px] text-success">本次输出</p>{result.outputs.map((output, index) => <p key={`${output.nodeId}-${index}`} className="text-sm leading-6 text-success">{output.text}</p>)}</div>
                  : <p className="rounded-lg bg-muted p-3 text-xs leading-5 text-muted-foreground">运行后，在这里看反馈，在图中看本次经过的路径。</p>}
            </div>
            {result && <details className="mt-3 text-xs"><summary className="cursor-pointer text-secondary-foreground">查看执行过程（{result.trace.length} 步）</summary><ol className="mt-2 space-y-2 border-l border-border pl-3">{result.trace.map((entry, index) => <li key={`${entry.nodeId}-${index}`}><button type="button" onClick={() => setSelectedId(entry.nodeId)} className="text-left leading-5 text-secondary-foreground hover:text-primary">{index + 1}. {entry.detail}</button></li>)}</ol></details>}
          </section>
          <section className="rounded-xl border border-warning/70 bg-warning-soft p-4">
            <h4 className="text-xs font-semibold text-warning">换到你的产品里</h4>
            <ul className="mt-2 list-disc space-y-2 pl-4 text-xs leading-6 text-warning">{example.transfer.map((tip) => <li key={tip}>{tip}</li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}
