'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Lightbulb,
  PencilRuler,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { BuildPhase } from './build-phase';
import { AiMentorPanel } from './ai-mentor';
import { MentorConversationProvider } from './mentor-conversation';
import type { WFGraph } from '@/lib/workflow/engine';
import type {
  AiMessageInfo,
  ExecutionInfo,
  IdeaInfo,
  RequirementInfo,
  StudentProjectInfo,
  TaskInfo,
} from '@/lib/types';

type Phase = 'idea' | 'analysis' | 'build';

const PHASE_ORDER: Phase[] = ['idea', 'analysis', 'build'];
const PHASE_LABELS: Record<Phase, string> = { idea: '产品构想', analysis: '需求分析', build: '搭建流程' };
const PHASE_ICONS: Record<Phase, typeof Lightbulb> = { idea: Lightbulb, analysis: ClipboardList, build: PencilRuler };

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  idea: { label: '构想中', className: 'border-border/10 bg-card/10 text-foreground/70' },
  analysis: { label: '需求分析中', className: 'border-border/10 bg-card/10 text-foreground/70' },
  build: { label: '搭建中', className: 'border-warning/25 bg-warning/10 text-warning' },
  submitted: { label: '已提交', className: 'border-border/10 bg-card/10 text-foreground/70' },
  graded: { label: '已评价', className: 'border-success/25 bg-success/10 text-success' },
};

const SELF_CHECK_OPTIONS = ['已达到', '基本达到', '未达到'];

export interface WorkshopClientProps {
  project: StudentProjectInfo;
  task: TaskInfo;
  idea: IdeaInfo | null;
  requirement: RequirementInfo | null;
  initialGraph: WFGraph;
  initialExecutions: ExecutionInfo[];
  aiMessages: AiMessageInfo[];
  isTeacherView: boolean;
}

export function WorkshopClient(props: WorkshopClientProps) {
  const readOnly = props.isTeacherView || ['submitted', 'graded'].includes(props.project.status);
  return (
    <MentorConversationProvider key={props.project.id} projectId={props.project.id} initialMessages={props.aiMessages} readOnly={readOnly}>
      <WorkshopContent {...props} />
    </MentorConversationProvider>
  );
}

function WorkshopContent({
  project,
  task,
  idea,
  requirement,
  initialGraph,
  initialExecutions,
  isTeacherView,
}: WorkshopClientProps) {
  const router = useRouter();
  const serverPhase = (PHASE_ORDER as string[]).includes(project.currentPhase)
    ? (project.currentPhase as Phase)
    : 'build';
  const [phase, setPhase] = useState<Phase>(serverPhase);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [revising, setRevising] = useState(false);

  const readOnly = isTeacherView || project.status === 'submitted' || project.status === 'graded';
  const statusInfo = STATUS_LABELS[project.status] ?? STATUS_LABELS.idea;
  const reachedIndex = PHASE_ORDER.indexOf(serverPhase);

  const canVisit = (p: Phase) => isTeacherView || PHASE_ORDER.indexOf(p) <= reachedIndex;

  const startRevision = async () => {
    setRevising(true);
    try {
      const response = await fetch(`/api/projects/${project.id}/revise`, { method: 'POST' });
      if (response.ok) router.refresh();
    } finally {
      setRevising(false);
    }
  };

  return (
    <div className="flex h-[calc(100dvh-106px)] flex-col bg-background lg:h-[calc(100dvh-68px)]">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 text-foreground shadow-sm lg:px-5">
        <Link
          href={isTeacherView ? '/teacher' : '/projects'}
          className="flex items-center gap-1 text-xs text-foreground/55 transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回
        </Link>
        <div className="hidden h-6 w-px bg-card/15 sm:block" />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-foreground">
            {project.productName ?? task.title}
          </div>
          <div className="truncate text-[10px] text-muted-foreground">{task.title}</div>
        </div>
        <span className={`hidden shrink-0 rounded-full border px-2 py-0.5 text-[10px] sm:inline-flex ${statusInfo.className}`}>
          {statusInfo.label}
        </span>
        {isTeacherView && <span className="hidden shrink-0 text-[10px] text-muted-foreground md:inline">教师只读视图</span>}

        <div className="ml-auto flex items-center gap-1 rounded-xl bg-black/10 p-1">
          {PHASE_ORDER.map((p) => {
            const Icon = PHASE_ICONS[p];
            const active = phase === p;
            const enabled = canVisit(p);
            return (
              <button
                key={p}
                type="button"
                disabled={!enabled}
                aria-label={PHASE_LABELS[p]}
                aria-current={active ? 'step' : undefined}
                onClick={() => setPhase(p)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-all ${
                  active
                    ? 'bg-primary/15 font-medium text-primary shadow-none'
                    : enabled
                      ? 'text-foreground/60 hover:bg-card/10 hover:text-foreground'
                      : 'cursor-not-allowed text-foreground/20'
                }`}
                title={enabled ? PHASE_LABELS[p] : '完成前面的阶段后解锁'}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{PHASE_LABELS[p]}</span>
              </button>
            );
          })}
          {isTeacherView && (project.status === 'submitted' || project.status === 'graded') && (
            <Button
              size="sm"
              variant="outline"
              className="ml-2 h-7 border-border/20 bg-transparent text-xs text-foreground hover:bg-card/10 hover:text-foreground"
              onClick={() => setFeedbackOpen(true)}
            >
              评价作品
            </Button>
          )}
        </div>
      </div>

      {project.status === 'submitted' && (
        <div className="shrink-0 bg-warning/8 px-4 py-2 text-center text-xs text-warning">
          作品已提交，等待老师评价。在此之前任务流为只读状态。
        </div>
      )}
      {project.status === 'graded' && project.teacherFeedback && (
        <div className="shrink-0 border-b border-success/20 bg-success/5 px-4 py-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-success">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span className="font-medium">老师评价：{project.grade}</span>
            {!isTeacherView && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={revising}
                  onClick={() => void startRevision()}
                  className="h-6 border-success/30 px-2 text-[11px] text-success hover:bg-success/10"
                >
                  {revising ? '正在开启…' : '继续优化'}
                </Button>
                <a
                  href={`/workshop/${project.id}/preview`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-muted-foreground underline-offset-2 hover:underline"
                >
                  体验产品
                </a>
              </>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-secondary-foreground">{project.teacherFeedback}</p>
          {!isTeacherView && (
            <p className="mt-1 text-[10px] text-muted-foreground">
              继续优化会解锁编辑，改完可再次提交；上一轮评价会保留在学习轨迹中。
            </p>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1">
        {phase === 'idea' && (
          <IdeaPhase
            project={project}
            task={task}
            idea={idea}
            readOnly={readOnly}
            onSubmitted={() => {
              setPhase('analysis');
              router.refresh();
            }}
          />
        )}
        {phase === 'analysis' && (
          <AnalysisPhase
            project={project}
            task={task}
            idea={idea}
            requirement={requirement}
            readOnly={readOnly}
            onConfirmed={() => {
              setPhase('build');
              router.refresh();
            }}
          />
        )}
        {phase === 'build' && (
          <BuildPhase
            projectId={project.id}
            task={task}
            requirement={requirement}
            initialGraph={initialGraph}
            readOnly={readOnly}
            isTeacherView={isTeacherView}
            initialExecutions={initialExecutions}
            onSubmitClick={() => setSubmitOpen(true)}
          />
        )}
      </div>

      <SubmitDialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        task={task}
        projectId={project.id}
        onSubmitted={() => router.refresh()}
      />
      {isTeacherView && (
        <TeacherFeedbackDialog
          open={feedbackOpen}
          onOpenChange={setFeedbackOpen}
          projectId={project.id}
          initialFeedback={project.teacherFeedback ?? ''}
          initialGrade={project.grade ?? ''}
          onSaved={() => router.refresh()}
        />
      )}
    </div>
  );
}

function IdeaPhase({
  project,
  task,
  idea,
  readOnly,
  onSubmitted,
}: {
  project: StudentProjectInfo;
  task: TaskInfo;
  idea: IdeaInfo | null;
  readOnly: boolean;
  onSubmitted: () => void;
}) {
  const [motivation, setMotivation] = useState(idea?.content.motivation ?? '');
  const [productIdea, setProductIdea] = useState(idea?.content.productIdea ?? '');
  const [expectedUsers, setExpectedUsers] = useState(idea?.content.expectedUsers ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!productIdea.trim()) {
      setError('请先写下你的产品构想');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${project.id}/idea`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ motivation, productIdea, expectedUsers }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error ?? '保存失败');
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto grid max-w-7xl gap-5 p-4 md:p-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <div className="surface-panel rounded-2xl p-5">
            <h3 className="text-sm font-medium text-foreground">任务背景</h3>
            <p className="mt-2 text-xs leading-relaxed text-secondary-foreground">{task.background}</p>
            <p className="mt-2 text-xs leading-relaxed text-secondary-foreground">
              <span className="font-medium">要解决的问题：</span>
              {task.problem}
            </p>
            {task.targetUsers && (
              <p className="mt-2 text-xs leading-relaxed text-secondary-foreground">
                <span className="font-medium">面向的用户：</span>
                {task.targetUsers}
              </p>
            )}
          </div>
          {task.recommendedFeatures.length > 0 && (
            <div className="surface-panel rounded-2xl p-5">
              <h3 className="text-sm font-medium text-foreground">老师推荐的功能方向</h3>
              <ul className="mt-2 space-y-1.5">
                {task.recommendedFeatures.map((f, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-secondary-foreground">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="surface-panel rounded-2xl p-5">
            <h3 className="text-sm font-medium text-foreground">完成标准</h3>
            <p className="mt-2 text-xs leading-relaxed text-secondary-foreground">{task.completionCriteria}</p>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-1">
          <div className="surface-panel rounded-2xl p-6">
            <p className="text-[11px] tracking-wide text-primary">第一步 · 独立构想</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">你的产品构想</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              先不急着动手，把你心中的产品讲清楚。想明白「为什么做、做什么、给谁用」，后面的搭建会顺利很多。
            </p>
            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-secondary-foreground">
                  为什么想做这个产品？<span className="ml-1 font-normal text-muted-foreground">（触动你的场景或理由）</span>
                </span>
                <Textarea
                  value={motivation}
                  disabled={readOnly}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder="例如：看到同学数学练习后不知道自己处于什么水平，反馈总是「加油」两个字，我想做一个能分情况给出学习反馈的小工具…"
                  className="min-h-[80px] border-border text-sm focus-visible:ring-primary/25"
                  maxLength={600}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-secondary-foreground">
                  产品构想 <span className="text-destructive">*</span>
                </span>
                <Textarea
                  value={productIdea}
                  disabled={readOnly}
                  onChange={(e) => setProductIdea(e.target.value)}
                  placeholder="例如：一个「数学课堂学习反馈工具」：输入练习成绩和答题情况，工具判断学习状态，输出针对性的鼓励或建议…"
                  className="min-h-[100px] border-border text-sm focus-visible:ring-primary/25"
                  maxLength={800}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-secondary-foreground">
                  预期用户是谁？<span className="ml-1 font-normal text-muted-foreground">（谁会使用它、在什么场景下）</span>
                </span>
                <Textarea
                  value={expectedUsers}
                  disabled={readOnly}
                  onChange={(e) => setExpectedUsers(e.target.value)}
                  placeholder="例如：小学高年级学生，课堂上完成数学练习后立即使用…"
                  className="min-h-[70px] border-border text-sm focus-visible:ring-primary/25"
                  maxLength={400}
                />
              </label>
            </div>
            {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
            {!readOnly && (
              <Button
                onClick={() => void submit()}
                disabled={saving}
                className="mt-4 bg-primary hover:bg-primary/85"
              >
                {idea ? '更新构想，进入需求分析' : '提交构想，进入需求分析'}
              </Button>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <AiMentorPanel
              phase="idea"
              readOnly={readOnly}
              placeholder="把你写下的构想讲给导师听，或说说你的困惑…"
              quickPrompt={{
                label: '请导师解读我的构想',
                buildText: () => {
                  const parts = [
                    motivation.trim() ? `为什么想做：${motivation.trim()}` : '',
                    productIdea.trim() ? `产品构想：${productIdea.trim()}` : '',
                    expectedUsers.trim() ? `预期用户：${expectedUsers.trim()}` : '',
                  ];
                  return parts.length > 0
                    ? `这是我现在写下的构想，请帮我解读一下，肯定亮点并引导我把没想清楚的地方补上：\n${parts.join('\n')}`
                    : '我还没想好怎么写构想，请结合任务背景引导我开始。';
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function AnalysisPhase({
  project,
  task,
  idea,
  requirement,
  readOnly,
  onConfirmed,
}: {
  project: StudentProjectInfo;
  task: TaskInfo;
  idea: IdeaInfo | null;
  requirement: RequirementInfo | null;
  readOnly: boolean;
  onConfirmed: () => void;
}) {
  const [productName, setProductName] = useState(
    requirement?.content.productName ?? idea?.content.productIdea?.slice(0, 12) ?? '',
  );
  const [features, setFeatures] = useState<string[]>(
    requirement?.content.features?.length ? requirement.content.features : [''],
  );
  const [dataFields, setDataFields] = useState<string[]>(
    requirement?.content.dataFields?.length ? requirement.content.dataFields : [''],
  );
  const [feedbackRules, setFeedbackRules] = useState(requirement?.content.feedbackRules ?? '');
  const [suggestions, setSuggestions] = useState<string[]>(requirement?.aiSuggestions ?? []);
  const [drafting, setDrafting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function generateDraft() {
    setDrafting(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${project.id}/ai/draft`, { method: 'POST' });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        draft?: {
          productName: string;
          features: string[];
          dataFields: string[];
          feedbackRules: string;
          suggestions: string[];
        };
      };
      if (!response.ok || !data.draft) throw new Error(data.error ?? '生成失败，请重试');
      const d = data.draft;
      if (d.productName) setProductName(d.productName);
      if (d.features.length > 0) setFeatures(d.features);
      if (d.dataFields.length > 0) setDataFields(d.dataFields);
      if (d.feedbackRules) setFeedbackRules(d.feedbackRules);
      setSuggestions(d.suggestions);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试');
    } finally {
      setDrafting(false);
    }
  }

  async function save(confirm: boolean) {
    if (confirm) {
      if (!productName.trim() || features.filter((f) => f.trim()).length === 0 || !feedbackRules.trim()) {
        setError('确认需求前，请完整填写产品名称、功能列表与反馈规则');
        return;
      }
    }
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${project.id}/requirements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName,
          features: features.filter((f) => f.trim()),
          dataFields: dataFields.filter((f) => f.trim()),
          feedbackRules,
          aiSuggestions: suggestions,
          confirm,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error ?? '保存失败');
      if (confirm) onConfirmed();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] tracking-wide text-primary">第二步 · 需求分析</p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">需求分析</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                先和 AI 导师讨论你的构想（右侧），再把讨论结果整理成一份清晰的需求清单。
              </p>
            </div>
            {!readOnly && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void generateDraft()}
                disabled={drafting}
                className="shrink-0 border-warning/40 text-xs text-warning hover:bg-warning/5"
              >
                <Sparkles className="mr-1 h-3.5 w-3.5" />
                {drafting ? 'AI 起草中…' : '让 AI 起草需求'}
              </Button>
            )}
          </div>

          <div className="surface-panel rounded-2xl p-6">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-secondary-foreground">
                产品名称 <span className="text-destructive">*</span>
              </span>
              <Input
                value={productName}
                disabled={readOnly}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="例如：数学学习即时反馈小助手"
                className="border-border text-sm focus-visible:ring-primary/25"
                maxLength={30}
              />
            </label>

            <div className="mt-4">
              <span className="mb-1 block text-xs font-medium text-secondary-foreground">
                功能清单 <span className="text-destructive">*</span>
                <span className="ml-1 font-normal text-muted-foreground">（这个产品能做哪几件事）</span>
              </span>
              <ListField
                values={features}
                disabled={readOnly}
                onChange={setFeatures}
                placeholder="例如：判断练习成绩属于哪个水平"
                max={8}
              />
            </div>

            <div className="mt-4">
              <span className="mb-1 block text-xs font-medium text-secondary-foreground">
                需要输入的数据
                <span className="ml-1 font-normal text-muted-foreground">（产品运行时需要使用者提供什么信息）</span>
              </span>
              <ListField
                values={dataFields}
                disabled={readOnly}
                onChange={setDataFields}
                placeholder="例如：本次练习成绩（0-100）"
                max={8}
              />
            </div>

            <div className="mt-4">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-secondary-foreground">
                  反馈规则 <span className="text-destructive">*</span>
                  <span className="ml-1 font-normal text-muted-foreground">（什么情况给什么反馈）</span>
                </span>
                <Textarea
                  value={feedbackRules}
                  disabled={readOnly}
                  onChange={(e) => setFeedbackRules(e.target.value)}
                  placeholder="例如：成绩 90 分以上，反馈「太棒了，保持这个状态」；60-89 分，反馈「不错哦，再细心一点就更好了」；60 分以下，反馈「别灰心，看看错在哪里，下次一定进步」…"
                  className="min-h-[90px] border-border text-sm focus-visible:ring-primary/25"
                  maxLength={500}
                />
              </label>
            </div>

            {suggestions.length > 0 && (
              <div className="mt-4 rounded-lg border border-warning/25 bg-warning-soft/70 p-3">
                <div className="text-[10px] font-medium uppercase tracking-wide text-warning">AI 实现建议</div>
                <ul className="mt-1.5 space-y-1">
                  {suggestions.map((s, i) => (
                    <li key={i} className="text-[11px] leading-relaxed text-warning">
                      · {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

            {!readOnly && (
              <div className="mt-4 flex items-center gap-2">
                <Button variant="outline" onClick={() => void save(false)} disabled={saving} className="border-border">
                  保存草稿
                </Button>
                <Button onClick={() => void save(true)} disabled={saving} className="bg-primary hover:bg-primary/85">
                  确认需求，开始搭建
                </Button>
              </div>
            )}
          </div>

          <div className="surface-panel rounded-2xl p-5">
            <h3 className="text-sm font-medium text-foreground">评价量规（老师将按这个标准评价你的作品）</h3>
            <div className="mt-3 space-y-2">
              {task.rubric.map((r, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[9px] font-medium text-primary">
                    {i + 1}
                  </span>
                  <span className="font-medium text-secondary-foreground">{r.name}</span>
                  <span className="text-muted-foreground">{r.description}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <aside className="hidden w-96 shrink-0 border-l border-border bg-card shadow-[-10px_0_30px_rgba(17,35,53,0.025)] lg:block">
        <AiMentorPanel
          phase="analysis"
          readOnly={readOnly}
          placeholder="和导师聊聊你的构想：它要解决什么问题？为什么这样设计？"
        />
      </aside>
    </div>
  );
}

function ListField({
  values,
  disabled,
  onChange,
  placeholder,
  max,
}: {
  values: string[];
  disabled: boolean;
  onChange: (values: string[]) => void;
  placeholder: string;
  max: number;
}) {
  return (
    <div className="space-y-1.5">
      {values.map((v, i) => (
        <div key={i} className="flex items-center gap-1">
          <Input
            value={v}
            disabled={disabled}
            onChange={(e) => {
              const next = [...values];
              next[i] = e.target.value;
              onChange(next);
            }}
            placeholder={placeholder}
            className="h-8 flex-1 border-border text-sm focus-visible:ring-primary/25"
            maxLength={60}
          />
          {!disabled && values.length > 1 && (
            <button
              type="button"
              onClick={() => onChange(values.filter((_, j) => j !== i))}
              className="rounded p-1 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ))}
      {!disabled && values.length < max && (
        <button
          type="button"
          onClick={() => onChange([...values, ''])}
          className="flex items-center gap-1 text-[11px] text-primary hover:underline"
        >
          <Plus className="h-3 w-3" />
          再加一条
        </button>
      )}
    </div>
  );
}

function SubmitDialog({
  open,
  onOpenChange,
  task,
  projectId,
  onSubmitted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: TaskInfo;
  projectId: string;
  onSubmitted: () => void;
}) {
  const [checks, setChecks] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selfCheck: task.rubric.map((r) => ({ name: r.name, level: checks[r.name] ?? '未达到' })),
        }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error ?? '提交失败');
      onOpenChange(false);
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : '提交失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>提交作品</DialogTitle>
          <DialogDescription>
            提交前先对照评价量规做个自评。提交后任务流进入只读状态，等待老师评价。
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-72 space-y-3 overflow-y-auto">
          {task.rubric.map((r) => (
            <label key={r.name} className="block">
              <span className="mb-1 block text-xs font-medium text-secondary-foreground">{r.name}</span>
              <p className="mb-1 text-[10px] leading-relaxed text-muted-foreground">{r.description}</p>
              <select
                value={checks[r.name] ?? ''}
                onChange={(e) => setChecks((prev) => ({ ...prev, [r.name]: e.target.value }))}
                className="h-8 w-full rounded-md border border-border bg-card px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">请选择…</option>
                {SELF_CHECK_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="border-border">
            再改改
          </Button>
          <Button onClick={() => void submit()} disabled={saving} className="bg-primary hover:bg-primary/85">
            {saving ? '提交中…' : '确认提交'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TeacherFeedbackDialog({
  open,
  onOpenChange,
  projectId,
  initialFeedback,
  initialGrade,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  initialFeedback: string;
  initialGrade: string;
  onSaved: () => void;
}) {
  const [feedback, setFeedback] = useState(initialFeedback);
  const [grade, setGrade] = useState(initialGrade);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback, grade }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error ?? '保存失败');
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>评价作品</DialogTitle>
          <DialogDescription>结合评价量规给出反馈，评价完成后学生会在学习档案和项目里看到。</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-secondary-foreground">评价等级</span>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="h-8 w-full rounded-md border border-border bg-card px-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">请选择…</option>
              {['优秀', '良好', '合格', '需改进'].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-secondary-foreground">评价内容</span>
            <Textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="从计算思维运用、产品创意、任务流结构、反馈质量等角度给出具体反馈…"
              className="min-h-[120px] border-border text-sm"
              maxLength={2000}
            />
          </label>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <DialogFooter>
          <Button onClick={() => void submit()} disabled={saving} className="bg-primary hover:bg-primary/85">
            {saving ? '保存中…' : '提交评价'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
