'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  MarkerType,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  MonitorSmartphone,
  Play,
  Plus,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CanvasNode, sourceHandlesFor, type WorkflowNode } from './canvas-node';
import { AiMentorPanel } from './ai-mentor';
import { WorkflowExamplesDialog } from './workflow-examples';
import {
  NODE_CATEGORY_NAMES,
  NODE_TYPE_DEFS,
  getNodeType,
  type NodeTypeDef,
} from '@/lib/workflow/node-types';
import { validateGraph, type ValidationIssue } from '@/lib/workflow/validator';
import type { ExecResult, WFGraph } from '@/lib/workflow/engine';
import type { ExecutionInfo, RequirementInfo, TaskInfo } from '@/lib/types';

const nodeTypes = { wfNode: CanvasNode };
const PALETTE_ORDER: NodeTypeDef['category'][] = ['basic', 'data', 'compute', 'select', 'loop', 'extend'];

export interface BuildPhaseProps {
  projectId: string;
  task: TaskInfo;
  requirement: RequirementInfo | null;
  initialGraph: WFGraph;
  readOnly: boolean;
  isTeacherView?: boolean;
  initialExecutions: ExecutionInfo[];
  onSubmitClick: () => void;
}

function toCanvasGraph(graph: WFGraph): { nodes: WorkflowNode[]; edges: Edge[] } {
  return {
    nodes: graph.nodes.map((n) => ({
      id: n.id,
      type: 'wfNode' as const,
      position: n.position,
      data: {
        nodeType: n.type,
        name: n.data?.name ?? getNodeType(n.type)?.name ?? n.type,
        config: n.data?.config ?? {},
      },
    })),
    edges: graph.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? undefined,
      type: 'smoothstep',
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
    })),
  };
}

export function BuildPhase(props: BuildPhaseProps) {
  return (
    <ReactFlowProvider>
      <BuildPhaseInner {...props} />
    </ReactFlowProvider>
  );
}

function BuildPhaseInner({
  projectId,
  task,
  requirement,
  initialGraph,
  readOnly,
  isTeacherView = false,
  initialExecutions,
  onSubmitClick,
}: BuildPhaseProps) {
  const initial = useMemo(() => toCanvasGraph(initialGraph), [initialGraph]);
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<'mentor' | 'config' | 'requirement'>('requirement');
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [issuesOpen, setIssuesOpen] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'dirty' | 'saving' | 'error'>('saved');
  const [saveError, setSaveError] = useState('');
  const [executions, setExecutions] = useState<ExecutionInfo[]>(initialExecutions);
  const [lastResult, setLastResult] = useState<ExecResult | null>(null);
  const [running, setRunning] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [inputValues, setInputValues] = useState<Record<string, string>>({});
  const [examplesOpen, setExamplesOpen] = useState(false);

  const skipSaveRef = useRef(false);
  const initializedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const rf = useReactFlow();

  const wfGraph = useCallback(
    (): WFGraph => ({
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.data.nodeType,
        position: n.position,
        data: { name: n.data.name, config: n.data.config },
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
      })),
    }),
    [nodes, edges],
  );

  const saveGraph = useCallback(
    async (snapshot = false): Promise<boolean> => {
      if (readOnly) return true;
      setSaveState('saving');
      try {
        const response = await fetch(`/api/projects/${projectId}/workflow`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ graph: wfGraph(), snapshot }),
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error ?? '保存失败');
        }
        setSaveState('saved');
        setSaveError('');
        return true;
      } catch (err) {
        setSaveState('error');
        setSaveError(err instanceof Error ? err.message : '保存失败');
        return false;
      }
    },
    [projectId, readOnly, wfGraph],
  );

  // 自动保存：节点/连线变化后 1.2 秒内无进一步操作则保存
  useEffect(() => {
    if (readOnly || !initializedRef.current) {
      initializedRef.current = true;
      return;
    }
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }
    setSaveState('dirty');
    const timer = setTimeout(() => void saveGraph(), 1200);
    return () => clearTimeout(timer);
  }, [nodes, edges, readOnly, saveGraph]);

  // 本地逻辑检查（教学进度约束的即时反馈）
  useEffect(() => {
    const graph = wfGraph();
    if (graph.nodes.length === 0) {
      setIssues([]);
      return;
    }
    const timer = setTimeout(() => {
      const next = validateGraph(graph);
      setIssues(next);
      const flagMap = new Map<string, 'error' | 'warning'>();
      for (const issue of next) {
        if (!issue.nodeId) continue;
        if (issue.level === 'error') flagMap.set(issue.nodeId, 'error');
        else if (!flagMap.has(issue.nodeId)) flagMap.set(issue.nodeId, 'warning');
      }
      skipSaveRef.current = true;
      setNodes((prev) => {
        let changed = false;
        const mapped = prev.map((n) => {
          const flag = flagMap.get(n.id);
          const hasError = flag === 'error';
          const hasWarning = flag === 'warning';
          if (n.data.hasError !== hasError || n.data.hasWarning !== hasWarning) {
            changed = true;
            return { ...n, data: { ...n.data, hasError, hasWarning } };
          }
          return n;
        });
        return changed ? mapped : prev;
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [nodes, edges, wfGraph, setNodes]);

  const errorIssues = issues.filter((i) => i.level === 'error');
  const warningIssues = issues.filter((i) => i.level === 'warning');

  const addNode = useCallback(
    (def: NodeTypeDef) => {
      if (readOnly) return;
      const rect = containerRef.current?.getBoundingClientRect();
      const center = rect
        ? rf.screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
        : { x: 200, y: 200 };
      const offset = (nodes.length % 5) * 28;
      const id = crypto.randomUUID();
      setNodes((prev) => [
        ...prev,
        {
          id,
          type: 'wfNode' as const,
          position: { x: center.x - 112 + offset, y: center.y - 40 + offset },
          data: {
            nodeType: def.type,
            name: def.name,
            config: { ...def.defaultConfig } as Record<string, string | string[]>,
          },
        },
      ]);
      setSelectedNodeId(id);
      setRightTab('config');
    },
    [nodes.length, readOnly, rf, setNodes],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (readOnly) return;
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: 'smoothstep',
            markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
          },
          eds,
        ),
      );
    },
    [readOnly, setEdges],
  );

  const inputNodes = nodes.filter((n) => n.data.nodeType === 'input');

  async function runPreview() {
    if (running || (readOnly && !isTeacherView)) return;
    if (errorIssues.length > 0) {
      setIssuesOpen(true);
      return;
    }
    if (nodes.length === 0) return;
    setRunning(true);
    setDrawerOpen(true);
    try {
      const flushed = await saveGraph();
      if (!flushed) return;
      const inputs: Record<string, string> = {};
      for (const n of inputNodes) {
        inputs[n.id] = inputValues[n.id] ?? String(n.data.config.defaultValue ?? '');
      }
      const response = await fetch(`/api/projects/${projectId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputs }),
      });
      const data = (await response.json()) as { ok?: boolean; result?: ExecResult; error?: string };
      if (!response.ok || !data.result) {
        setLastResult({
          status: 'error',
          trace: [],
          outputs: [],
          finalVars: {},
          steps: 0,
          error: { nodeId: '', nodeName: '系统', message: data.error ?? '执行失败，请稍后再试' },
        });
        return;
      }
      const result = data.result;
      setLastResult(result);
      setExecutions((prev) => [
        {
          id: `local-${Date.now()}`,
          inputs,
          result: result as unknown as ExecutionInfo['result'],
          status: result.status,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      highlightExecPath(result);
    } finally {
      setRunning(false);
    }
  }

  function highlightExecPath(result: ExecResult) {
    const traceSet = new Set(result.trace.map((t) => t.nodeId));
    const branchPairs = new Set(
      result.trace.filter((t) => t.branch).map((t) => `${t.nodeId}:${t.branch}`),
    );
    skipSaveRef.current = true;
    setNodes((prev) =>
      prev.map((n) => {
        const executed = traceSet.has(n.id);
        if (n.data.executed !== executed) {
          return { ...n, data: { ...n.data, executed } };
        }
        return n;
      }),
    );
    setEdges((prev) =>
      prev.map((e) => {
        const animated =
          (traceSet.has(e.source) && traceSet.has(e.target)) ||
          (e.sourceHandle ? branchPairs.has(`${e.source}:${e.sourceHandle}`) : false);
        return animated ? { ...e, animated: true, style: { ...e.style, strokeWidth: 2 } } : e.animated ? { ...e, animated: false } : e;
      }),
    );
  }

  function showHistoryExecution(execution: ExecutionInfo) {
    const result = execution.result as unknown as ExecResult;
    if (!result || !result.trace) return;
    setLastResult(result);
    highlightExecPath(result);
  }

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  const paletteGroups = PALETTE_ORDER.map((category) => ({
    category,
    defs: NODE_TYPE_DEFS.filter((d) => d.category === category),
  })).filter((g) => g.defs.length > 0);

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex min-h-0 flex-1">
        {!readOnly && (
          <aside className="hidden w-48 shrink-0 flex-col overflow-y-auto border-r border-border bg-card lg:flex">
            <div className="border-b border-border px-4 py-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-primary">第三步 · 搭建流程</p>
              <p className="mt-1 text-sm font-semibold text-foreground">流程节点</p>
            </div>
            {paletteGroups.map((group) => (
              <div key={group.category} className="px-3 pt-3">
                <div className="px-1 pb-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {NODE_CATEGORY_NAMES[group.category]}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {group.defs.map((def) => {
                    return (
                      <button
                        key={def.type}
                        type="button"
                        onClick={() => addNode(def)}
                        className="w-full rounded-lg border border-border bg-muted px-2 py-2 text-left transition-all hover:-translate-y-px hover:border-primary/35 hover:bg-accent"
                        title={def.description}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-secondary-foreground">
                            {def.name}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="mt-auto border-t border-border bg-muted p-3">
              <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">任务要求</div>
              <p className="mt-1 line-clamp-4 text-[11px] leading-relaxed text-muted-foreground">{task.completionCriteria}</p>
            </div>
          </aside>
        )}

        <div className="relative flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-11 flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2 shadow-[0_2px_8px_rgba(17,35,53,0.025)]">
            <Button size="sm" variant="outline" onClick={() => setExamplesOpen(true)} className="h-8 border-primary/25 bg-primary/5 text-xs text-primary">
              <BookOpen className="h-3.5 w-3.5" />参考示例
            </Button>
            <Button
              size="sm"
              onClick={() => void runPreview()}
              disabled={running || (readOnly && !isTeacherView) || nodes.length === 0}
              className="h-8 bg-success text-xs hover:bg-success/85"
            >
              <Play className="mr-1 h-3.5 w-3.5" />
              {running ? '运行中…' : '运行预览'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void saveGraph(true)}
              disabled={readOnly || nodes.length === 0}
              className="h-8 border-border text-xs"
            >
              <Save className="mr-1 h-3.5 w-3.5" />
              保存版本
            </Button>
            <Button size="sm" variant="outline" asChild className="h-8 border-primary/25 text-xs text-primary">
              <a href={`/workshop/${projectId}/preview`} target="_blank" rel="noreferrer">
                <MonitorSmartphone className="mr-1 h-3.5 w-3.5" />
                产品页
              </a>
            </Button>
            <div className="ml-2 flex items-center gap-1.5 text-[11px]">
              {saveState === 'saving' && <span className="text-muted-foreground">自动保存中…</span>}
              {saveState === 'dirty' && <span className="text-warning">有未保存的修改…</span>}
              {saveState === 'saved' && (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <CheckCircle2 className="h-3 w-3 text-success" />
                  已自动保存
                </span>
              )}
              {saveState === 'error' && <span className="text-destructive">{saveError}</span>}
            </div>
            <button
              type="button"
              onClick={() => setIssuesOpen((v) => !v)}
              className="ml-auto flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] hover:bg-muted"
            >
              逻辑检查
              {errorIssues.length > 0 && (
                <span className="flex items-center gap-0.5 text-destructive">
                  <XCircle className="h-3 w-3" />
                  {errorIssues.length}
                </span>
              )}
              {warningIssues.length > 0 && (
                <span className="flex items-center gap-0.5 text-warning">
                  <AlertTriangle className="h-3 w-3" />
                  {warningIssues.length}
                </span>
              )}
              {issues.length === 0 && <span className="text-success">通过</span>}
              {issuesOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
            {!readOnly && (
              <Button size="sm" onClick={onSubmitClick} className="h-8 text-xs">
                提交作品
              </Button>
            )}
          </div>

          {issuesOpen && (
            <div className="max-h-40 overflow-y-auto border-b border-border bg-muted px-3 py-2 text-xs">
              {issues.length === 0 ? (
                <p className="text-success">任务流结构检查通过，可以运行预览了。</p>
              ) : (
                <ul className="space-y-1">
                  {issues.map((issue, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      {issue.level === 'error' ? (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                      )}
                      <span className={issue.level === 'error' ? 'text-destructive' : 'text-warning'}>
                        {issue.nodeName ? `「${issue.nodeName}」` : ''}
                        {issue.message}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div ref={containerRef} className="canvas-paper relative min-h-0 flex-1">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={readOnly ? undefined : onNodesChange}
              onEdgesChange={readOnly ? undefined : onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_, node) => {
                setSelectedNodeId(node.id);
                setRightTab('config');
              }}
              onPaneClick={() => setSelectedNodeId(null)}
              fitView
              fitViewOptions={{ padding: 0.25 }}
              minZoom={0.3}
              maxZoom={1.8}
              proOptions={{ hideAttribution: true }}
              defaultEdgeOptions={{ type: 'smoothstep' }}
              deleteKeyCode={readOnly ? null : ['Backspace', 'Delete']}
            >
              <Background variant={BackgroundVariant.Dots} gap={24} size={1.1} color="#2b3e3d" />
              <Controls showInteractive={false} />
              <MiniMap
                pannable
                zoomable
                className="!bottom-3 !right-3 hidden sm:block"
                maskColor="rgba(11, 15, 16, 0.75)"
              />
            </ReactFlow>

            {nodes.length === 0 && !readOnly && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="max-w-sm rounded-2xl border border-dashed border-border bg-card/95 p-6 text-center shadow-[0_12px_35px_rgba(17,35,53,0.06)]">
                  <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary"><Plus className="h-4 w-4" /></span>
                  <p className="mt-3 text-sm font-semibold text-foreground">从左侧选择节点，搭出你的产品流程</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    一般从「开始」节点起步，接入「信息输入」收集数据，再用「条件判断」分情况给出反馈，最后接「结果输出」。
                  </p>
                  <Button variant="outline" size="sm" className="mt-4 text-xs" onClick={() => setExamplesOpen(true)}>
                    <BookOpen className="h-3.5 w-3.5" />先看一个相似示例
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="hidden w-80 shrink-0 flex-col border-l border-border bg-card md:flex">
          {rightTab === 'config' && selectedNode ? (
            <NodeConfigPanel
              node={selectedNode}
              readOnly={readOnly}
              onNameChange={(name) => updateNodeData(selectedNode.id, { name })}
              onConfigChange={(key, value) =>
                updateNodeData(selectedNode.id, {
                  config: { ...selectedNode.data.config, [key]: value },
                })
              }
              onDelete={() => deleteNode(selectedNode.id)}
            />
          ) : rightTab === 'requirement' ? (
            <RequirementPanel requirement={requirement} />
          ) : (
            <AiMentorPanel
              phase="build"
              readOnly={readOnly}
              placeholder="搭建遇到困难？描述问题，导师会给你启发…"
            />
          )}
          <div className="flex border-t border-border text-xs">
            <TabButton active={rightTab === 'requirement'} onClick={() => setRightTab('requirement')}>
              需求清单
            </TabButton>
            <TabButton active={rightTab === 'mentor'} onClick={() => setRightTab('mentor')}>
              AI 导师
            </TabButton>
            <TabButton active={rightTab === 'config'} onClick={() => setRightTab('config')}>
              节点配置
            </TabButton>
          </div>
        </aside>
      </div>

      <WorkflowExamplesDialog task={task} open={examplesOpen} onOpenChange={setExamplesOpen} />
      <ExecutionDrawer
        open={drawerOpen}
        onToggle={() => setDrawerOpen((v) => !v)}
        inputNodes={inputNodes}
        inputValues={inputValues}
        onInputChange={(nodeId, value) => setInputValues((prev) => ({ ...prev, [nodeId]: value }))}
        readOnly={readOnly}
        isTeacherView={isTeacherView}
        running={running}
        onRun={() => void runPreview()}
        result={lastResult}
        executions={executions}
        onSelectHistory={showHistoryExecution}
      />
    </div>
  );

  function updateNodeData(nodeId: string, patch: Partial<WorkflowNode['data']>) {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n)),
    );
  }

  function deleteNode(nodeId: string) {
    skipSaveRef.current = true;
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) => prev.filter((e) => e.source !== nodeId && e.target !== nodeId));
    setSelectedNodeId(null);
    setRightTab('mentor');
  }
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 py-2 transition-colors ${
        active ? 'border-t-2 border-primary bg-muted font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-secondary-foreground'
      }`}
    >
      {children}
    </button>
  );
}

function NodeConfigPanel({
  node,
  readOnly,
  onNameChange,
  onConfigChange,
  onDelete,
}: {
  node: WorkflowNode;
  readOnly: boolean;
  onNameChange: (name: string) => void;
  onConfigChange: (key: string, value: string | string[]) => void;
  onDelete: () => void;
}) {
  const def = getNodeType(node.data.nodeType);
  if (!def) return null;
  const config = node.data.config;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-secondary-foreground">{def.name} 配置</span>
        {!readOnly && def.type !== 'start' && (
          <button
            type="button"
            onClick={onDelete}
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-destructive hover:bg-destructive/5"
          >
            <Trash2 className="h-3 w-3" />
            删除节点
          </button>
        )}
      </div>

      <div className="mt-2 rounded-lg border border-warning/25 bg-warning-soft/70 p-2.5 text-[11px] leading-relaxed text-warning">
        {def.knowledgeHint}
      </div>

      <div className="mt-3 space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs text-muted-foreground">节点名称</span>
          <Input
            value={node.data.name}
            disabled={readOnly}
            onChange={(e) => onNameChange(e.target.value)}
            className="h-8 border-border text-sm"
            maxLength={20}
          />
        </label>

        {def.configFields.map((field) => {
          if (field.type === 'cases') {
            const cases = Array.isArray(config.cases) ? config.cases : [];
            return (
              <div key={field.key} className="block">
                <span className="mb-1 block text-xs text-muted-foreground">
                  {field.label}
                  {field.required && <span className="text-destructive"> *</span>}
                </span>
                {field.help && <p className="mb-1 text-[10px] text-muted-foreground">{field.help}</p>}
                <div className="space-y-1.5">
                  {cases.map((c, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <Input
                        value={c}
                        disabled={readOnly}
                        onChange={(e) => {
                          const next = [...cases];
                          next[i] = e.target.value;
                          onConfigChange(field.key, next);
                        }}
                        className="h-8 flex-1 border-border text-sm"
                        maxLength={12}
                      />
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => onConfigChange(field.key, cases.filter((_, j) => j !== i))}
                          className="rounded p-1 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {!readOnly && cases.length < 6 && (
                    <button
                      type="button"
                      onClick={() => onConfigChange(field.key, [...cases, ''])}
                      className="flex items-center gap-1 text-[11px] text-primary hover:underline"
                    >
                      <Plus className="h-3 w-3" />
                      添加情况
                    </button>
                  )}
                </div>
              </div>
            );
          }

          const value = config[field.key];
          const stringValue = typeof value === 'string' ? value : Array.isArray(value) ? value.join(',') : '';

          return (
            <label key={field.key} className="block">
              <span className="mb-1 block text-xs text-muted-foreground">
                {field.label}
                {field.required && <span className="text-destructive"> *</span>}
              </span>
              {field.help && <p className="mb-1 text-[10px] text-muted-foreground">{field.help}</p>}
              {field.type === 'select' && field.options ? (
                <select
                  value={stringValue}
                  disabled={readOnly}
                  onChange={(e) => onConfigChange(field.key, e.target.value)}
                  className="h-8 w-full rounded-md border border-border bg-card px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-muted"
                >
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.type === 'template' || field.type === 'text' ? (
                field.type === 'template' ? (
                  <Textarea
                    value={stringValue}
                    disabled={readOnly}
                    onChange={(e) => onConfigChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="min-h-[64px] border-border text-sm"
                    maxLength={200}
                  />
                ) : (
                  <Input
                    type="text"
                    value={stringValue}
                    disabled={readOnly}
                    onChange={(e) => onConfigChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="h-8 border-border text-sm"
                    maxLength={100}
                  />
                )
              ) : (
                <Input
                  type={field.type === 'number' ? 'number' : 'text'}
                  value={stringValue}
                  disabled={readOnly}
                  onChange={(e) => onConfigChange(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="h-8 border-border text-sm"
                  maxLength={100}
                />
              )}
            </label>
          );
        })}
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">出口连线</div>
        <div className="flex flex-wrap gap-1.5">
          {sourceHandlesFor(node.data.nodeType, config).map((h) => (
            <span key={h.id} className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-secondary-foreground">
              {h.label || '下一步'}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function RequirementPanel({ requirement }: { requirement: RequirementInfo | null }) {
  if (!requirement) {
    return (
      <div className="p-4 text-xs leading-relaxed text-muted-foreground">
        还没有确认的需求清单。回到「需求分析」阶段，和 AI 导师讨论后确认需求，再开始搭建。
      </div>
    );
  }
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <div className="text-sm font-medium text-secondary-foreground">{requirement.content.productName ?? '未命名产品'}</div>
      <div className="mt-3">
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">功能清单</div>
        <ul className="mt-1 space-y-1">
          {(requirement.content.features ?? []).map((f, i) => (
            <li key={i} className="rounded-md border border-border bg-muted/60 px-2 py-1.5 text-xs text-secondary-foreground">
              {f}
            </li>
          ))}
        </ul>
      </div>
      {(requirement.content.dataFields ?? []).length > 0 && (
        <div className="mt-3">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">数据字段</div>
          <ul className="mt-1 space-y-1">
            {(requirement.content.dataFields ?? []).map((f, i) => (
              <li key={i} className="text-xs text-secondary-foreground">
                · {f}
              </li>
            ))}
          </ul>
        </div>
      )}
      {requirement.content.feedbackRules && (
        <div className="mt-3">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">反馈规则</div>
          <p className="mt-1 text-xs leading-relaxed text-secondary-foreground">{requirement.content.feedbackRules}</p>
        </div>
      )}
      {requirement.aiSuggestions.length > 0 && (
        <div className="mt-3 rounded-lg border border-warning/25 bg-warning-soft/70 p-2.5">
          <div className="text-[10px] uppercase tracking-wide text-warning">AI 建议</div>
          <ul className="mt-1 space-y-1">
            {requirement.aiSuggestions.map((s, i) => (
              <li key={i} className="text-[11px] leading-relaxed text-warning">
                · {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ExecutionDrawer({
  open,
  onToggle,
  inputNodes,
  inputValues,
  onInputChange,
  readOnly,
  isTeacherView = false,
  running,
  onRun,
  result,
  executions,
  onSelectHistory,
}: {
  open: boolean;
  onToggle: () => void;
  inputNodes: WorkflowNode[];
  inputValues: Record<string, string>;
  onInputChange: (nodeId: string, value: string) => void;
  readOnly: boolean;
  isTeacherView?: boolean;
  running: boolean;
  onRun: () => void;
  result: ExecResult | null;
  executions: ExecutionInfo[];
  onSelectHistory: (execution: ExecutionInfo) => void;
}) {
  const [tab, setTab] = useState<'preview' | 'trace' | 'vars' | 'history'>('preview');
  const outputs = result?.outputs ?? [];
  const vars = result?.finalVars ?? {};

  return (
    <div className={`flex shrink-0 flex-col border-t border-border bg-card transition-all ${open ? 'h-52' : 'h-9'}`}>
      <div className="flex h-9 shrink-0 items-center gap-2 px-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-1 text-xs font-medium text-secondary-foreground hover:text-foreground"
        >
          执行预览
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
        </button>
        {result && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] ${
              result.status === 'success' ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
            }`}
          >
            {result.status === 'success' ? '运行成功' : '运行出错'}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2 text-[11px] text-muted-foreground">
          <History className="h-3.5 w-3.5" />
          共 {executions.length} 次运行
        </div>
      </div>

      {open && (
        <div className="flex min-h-0 flex-1">
          <div className="w-36 shrink-0 overflow-y-auto border-r border-border p-3 sm:w-56">
            <div className="mb-2 text-[10px] uppercase tracking-wide text-muted-foreground">模拟使用者输入</div>
            {isTeacherView && (
              <p className="mb-2 text-[10px] leading-relaxed text-muted-foreground">
                教师试跑：不会记录运行历史，也不影响学生数据。
              </p>
            )}
            {inputNodes.length === 0 ? (
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                流程中还没有「信息输入」节点。添加后可以在这里模拟使用者的输入，运行你的产品。
              </p>
            ) : (
              <div className="space-y-2.5">
                {inputNodes.map((n) => (
                  <label key={n.id} className="block">
                    <span className="mb-0.5 block truncate text-[11px] text-secondary-foreground">
                      {String(n.data.config.label ?? n.data.name)}
                    </span>
                    <Input
                      type={n.data.config.varType === 'text' ? 'text' : 'number'}
                      value={inputValues[n.id] ?? String(n.data.config.defaultValue ?? '')}
                      disabled={readOnly && !isTeacherView}
                      onChange={(e) => onInputChange(n.id, e.target.value)}
                      className="h-7 border-border text-xs"
                    />
                  </label>
                ))}
                <Button
                  size="sm"
                  onClick={onRun}
                  disabled={running || (readOnly && !isTeacherView)}
                  className="h-7 w-full bg-success text-xs hover:bg-success/85"
                >
                  <Play className="mr-1 h-3 w-3" />
                  {running ? '运行中…' : '运行预览'}
                </Button>
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-3 pt-1.5 text-[11px]">
              {(
                [
                  ['preview', `产品预览${outputs.length > 0 ? `(${outputs.length})` : ''}`],
                  ['trace', '执行轨迹'],
                  ['vars', '变量表'],
                  ['history', '历史'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`shrink-0 whitespace-nowrap rounded-t-md px-2.5 py-1 ${
                    tab === key ? 'border-b-2 border-primary font-medium text-primary' : 'text-muted-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3 text-xs">
              {tab === 'preview' && (
                <div className="mx-auto max-w-sm space-y-2">
                  {outputs.length === 0 && !result?.error && (
                    <p className="py-8 text-center text-muted-foreground">运行后，产品会在这里展示输出结果</p>
                  )}
                  {outputs.map((o, i) => (
                    <div key={i} className="rounded-xl rounded-bl-sm border border-border bg-muted px-3 py-2 text-secondary-foreground">
                      {o.text}
                    </div>
                  ))}
                  {result?.error && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-destructive">
                      <div className="font-medium">运行出错了</div>
                      <div className="mt-1 leading-relaxed">
                        「{result.error.nodeName || '节点'}」：{result.error.message}
                      </div>
                      <div className="mt-1.5 text-[10px] text-warning">
                        对照「执行轨迹」定位问题，也可以问问 AI 导师。
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'trace' && (
                <div>
                  {!result || result.trace.length === 0 ? (
                    <p className="py-6 text-center text-muted-foreground">还没有执行记录</p>
                  ) : (
                    <ol className="space-y-1.5">
                      {result.trace.map((t, i) => (
                        <li key={i} className="flex items-start gap-2 rounded-md bg-muted/70 px-2 py-1.5">
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9px] font-medium text-primary">
                            {i + 1}
                          </span>
                          <div>
                            <span className="font-medium text-secondary-foreground">{t.nodeName}</span>
                            <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">{t.detail}</span>
                            {t.branch && (
                              <span className="ml-1.5 rounded bg-primary/10 px-1 py-0.5 text-[9px] text-primary">
                                走「{t.branch}」
                              </span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}

              {tab === 'vars' && (
                <div>
                  {Object.keys(vars).length === 0 ? (
                    <p className="py-6 text-center text-muted-foreground">暂无变量数据</p>
                  ) : (
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-border text-[10px] uppercase text-muted-foreground">
                          <th className="py-1 pr-2 font-medium">变量</th>
                          <th className="py-1 font-medium">值</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono text-[11px]">
                        {Object.entries(vars).map(([k, v]) => (
                          <tr key={k} className="border-b border-border">
                            <td className="py-1 pr-2 text-secondary-foreground">{k}</td>
                            <td className="py-1 text-primary">{String(v)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {tab === 'history' && (
                <div>
                  {executions.length === 0 ? (
                    <p className="py-6 text-center text-muted-foreground">还没有运行记录</p>
                  ) : (
                    <ul className="space-y-1">
                      {executions.map((e) => (
                        <li key={e.id}>
                          <button
                            type="button"
                            onClick={() => onSelectHistory(e)}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted"
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                e.status === 'success' ? 'bg-success' : 'bg-destructive'
                              }`}
                            />
                            <span className="text-secondary-foreground">
                              {new Date(e.createdAt).toLocaleTimeString('zh-CN', {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </span>
                            <span className="text-muted-foreground">
                              {e.status === 'success' ? '成功' : '出错'} · 输出{' '}
                              {(e.result?.outputs ?? []).length} 条
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
