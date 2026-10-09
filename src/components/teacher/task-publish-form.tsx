'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { TaskExampleReview } from './task-example-review';
import { normalizeExampleTask, parseWorkflowExample, type ExampleDraft } from '@/lib/workflow/example-review';

const DEFAULT_RUBRIC = [
  { name: '需求理解与分解', description: '能否把真实问题拆解为清晰的输入、处理、输出环节' },
  { name: '算法与流程表达', description: '流程图逻辑是否完整、分支循环使用是否正确' },
  { name: '知识运用', description: '能否正确运用输入、变量、判断、循环等程序设计思想完成功能' },
  { name: '工具实现', description: '任务流搭建与运行结果是否达成任务要求' },
  { name: '创新与表达', description: '产品构思是否有想法，展示陈述是否清楚' },
];

export function TaskPublishForm({ publishedCount }: { publishedCount: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [exampleDraft, setExampleDraft] = useState<ExampleDraft | null>(null);
  const [generating, setGenerating] = useState(false);
  const [exampleReviewed, setExampleReviewed] = useState(false);
  const [exampleHasRun, setExampleHasRun] = useState(false);
  const [exampleFeedback, setExampleFeedback] = useState('');
  const generationVersion = useRef(0);
  function invalidateExample() {
    generationVersion.current++;
    setExampleDraft(null);
    setExampleReviewed(false);
    setExampleHasRun(false);
  }
  const [form, setForm] = useState({
    title: '',
    scene: '',
    background: '',
    problem: '',
    targetUsers: '',
    requirements: '',
    recommendedFeatures: '',
    completionCriteria: '',
    deadline: '',
  });
  const [rubric, setRubric] = useState(DEFAULT_RUBRIC.map((r) => ({ ...r })));

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    invalidateExample();
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };
  function taskPayload() {
    return { ...form, recommendedFeatures: form.recommendedFeatures.split(/[；;\n]/).map((s) => s.trim()).filter(Boolean) };
  }
  async function generateExample() {
    setError('');
    let task;
    try { task = normalizeExampleTask(taskPayload()); }
    catch (error) { setError(error instanceof Error ? error.message : '请先填写项目内容'); return; }
    invalidateExample();
    const version = generationVersion.current;
    setGenerating(true);
    try {
      const response = await fetch('/api/tasks/example', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...task, feedback: exampleFeedback }) });
      const data = await response.json() as { error?: string; example?: unknown; receipt?: string };
      if (version !== generationVersion.current) return;
      if (!response.ok || !data.receipt) throw new Error(data.error ?? '示例生成失败，请重试');
      setExampleDraft({ example: parseWorkflowExample(data.example), receipt: data.receipt });
    } catch (error) {
      if (version === generationVersion.current) setError(error instanceof Error ? error.message : '生成失败，请重试');
    } finally { setGenerating(false); }
  }

  async function submit() {
    setError('');
    if (!form.title || !form.scene || !form.background || !form.problem || !form.requirements || !form.completionCriteria) {
      setError('请完整填写带 * 的必填项');
      return;
    }
    if (!exampleDraft || !exampleReviewed || !exampleHasRun) { setError('请先生成、试运行并审核配套示例'); return; }
    setSubmitting(true);
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...taskPayload(),
          example: exampleDraft.example,
          exampleReceipt: exampleDraft.receipt,
          exampleReviewed,
          rubric,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? '发布失败');
        return;
      }
      invalidateExample();
      setExampleFeedback('');
      setRubric(DEFAULT_RUBRIC.map((r) => ({ ...r })));
      setOpen(false);
      setForm({
        title: '',
        scene: '',
        background: '',
        problem: '',
        targetUsers: '',
        requirements: '',
        recommendedFeatures: '',
        completionCriteria: '',
        deadline: '',
      });
      router.refresh();
    } catch {
      setError('网络异常，请重试');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <p className="text-sm text-secondary-foreground">当前已发布 {publishedCount} 个任务</p>
          <p className="text-xs text-muted-foreground">
            发布后任务会出现在学生的项目广场，学生加入即可开始「构想 → 分析 → 搭建 → 提交」完整流程。
          </p>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/85" onClick={() => setOpen(true)}>
            发布新任务
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <fieldset disabled={submitting} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>任务标题 *</Label>
            <Input value={form.title} onChange={set('title')} placeholder="如：班级图书角借阅登记小工具" />
          </div>
          <div className="space-y-1.5">
            <Label>应用场景 *</Label>
            <Input value={form.scene} onChange={set('scene')} placeholder="如：校园 / 课堂 / 社区" />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>任务背景 *</Label>
          <Textarea
            rows={2}
            value={form.background}
            onChange={set('background')}
            placeholder="描述这个任务来自什么真实情境，为什么要做"
          />
        </div>

        <div className="space-y-1.5">
          <Label>要解决的问题 *</Label>
          <Textarea rows={2} value={form.problem} onChange={set('problem')} placeholder="学生要解决的核心问题是什么" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>目标用户</Label>
            <Input value={form.targetUsers} onChange={set('targetUsers')} placeholder="如：小学三年级学生" />
          </div>
          <div className="space-y-1.5">
            <Label>截止时间</Label>
            <Input type="datetime-local" value={form.deadline} onChange={set('deadline')} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>任务要求 *</Label>
          <Textarea rows={3} value={form.requirements} onChange={set('requirements')} placeholder="逐条列出学生需要实现的功能要求" />
        </div>

        <div className="space-y-1.5">
          <Label>推荐功能（分号分隔，可选）</Label>
          <Textarea
            rows={2}
            value={form.recommendedFeatures}
            onChange={set('recommendedFeatures')}
            placeholder="如：录入成绩；统计平均分；输出评语"
          />
        </div>

        <div className="space-y-1.5">
          <Label>完成标准 *</Label>
          <Textarea rows={2} value={form.completionCriteria} onChange={set('completionCriteria')} placeholder="怎样才算完成这个任务" />
        </div>

        <div>
          <Label>评价量规</Label>
          <div className="mt-2 space-y-2">
            {rubric.map((item, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr]">
                <Input
                  value={item.name}
                  onChange={(e) =>
                    { invalidateExample(); setRubric((r) => r.map((it, j) => (j === i ? { ...it, name: e.target.value } : it))); }
                  }
                />
                <Input
                  value={item.description}
                  onChange={(e) =>
                    { invalidateExample(); setRubric((r) => r.map((it, j) => (j === i ? { ...it, description: e.target.value } : it))); }
                  }
                />
              </div>
            ))}
          </div>
        </div>

        <TaskExampleReview draft={exampleDraft} generating={generating} reviewed={exampleReviewed} hasRun={exampleHasRun}
          feedback={exampleFeedback} disabled={submitting} onGenerate={() => void generateExample()}
          onFeedback={setExampleFeedback} onReviewed={setExampleReviewed} onRun={() => setExampleHasRun(true)} />

        {error && <p className="text-xs text-destructive">{error}</p>}

        <div className="flex gap-2">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/85" disabled={submitting || generating || !exampleReviewed} onClick={() => void submit()}>
            {submitting ? '发布中…' : '审核通过并发布项目'}
          </Button>
          <Button variant="outline" onClick={() => setOpen(false)}>
            取消
          </Button>
        </div>
        </fieldset>
      </CardContent>
    </Card>
  );
}
