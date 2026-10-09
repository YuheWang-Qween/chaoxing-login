'use client';

import { useState } from 'react';
import { BookOpen, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ExampleDetail } from '@/components/workshop/workflow-examples';
import type { ExampleDraft } from '@/lib/workflow/example-review';

export function TaskExampleReview({ draft, generating, reviewed, hasRun, feedback, disabled, onGenerate, onFeedback, onReviewed, onRun }: {
  draft: ExampleDraft | null; generating: boolean; reviewed: boolean; hasRun: boolean; feedback: string; disabled: boolean;
  onGenerate: () => void; onFeedback: (value: string) => void; onReviewed: (value: boolean) => void; onRun: () => void;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  return (
    <section className="space-y-4 rounded-xl border border-border bg-muted p-4" aria-label="配套示例审核">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" />AI 配套示例 · 教师审核</h3>
        <p className="mt-2 text-xs leading-6 text-muted-foreground">填写项目后，AI 会生成一个相关的小示例，包含流程、节点说明和测试数据。查看并试运行，审核通过后随项目发布。</p>
      </div>
      <Textarea aria-label="示例修改意见" value={feedback} maxLength={2000} disabled={disabled || generating}
        onChange={(event) => onFeedback(event.target.value)} placeholder="可选：给 AI 的要求或修改意见，例如缩减到一个判断、换成更贴近校园的场景" rows={2} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" disabled={disabled || generating} onClick={onGenerate}>
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {generating ? '正在生成并检查…' : draft ? '重新生成示例' : '生成配套示例'}
        </Button>
        {draft && <Button type="button" variant="outline" disabled={disabled || generating} onClick={() => setPreviewOpen(true)}><BookOpen className="h-4 w-4" />查看与试运行</Button>}
      </div>
      {draft && <div className="space-y-3 rounded-lg border border-border bg-card p-4">
        <p className="text-sm font-semibold text-foreground">{draft.example.title}</p>
        <p className="text-xs leading-6 text-secondary-foreground">{draft.example.description}</p>
        <p className="text-xs text-success">流程检查及 {draft.example.cases.length} 组测试通过 · {draft.example.graph.nodes.length} 个节点</p>
        <label className={`flex items-start gap-2 text-sm leading-6 ${!hasRun ? 'text-muted-foreground' : 'text-secondary-foreground'}`}>
          <input type="checkbox" className="mt-1.5 accent-[#3e5c82]" checked={reviewed} disabled={!hasRun || disabled || generating}
            onChange={(event) => onReviewed(event.target.checked)} />
          我已查看并试运行，确认示例与项目相关、难度合适、反馈正确，同意发布。
        </label>
        {!hasRun && <p className="text-xs text-muted-foreground">请先打开示例，至少成功运行一次，再确认审核。</p>}
        {reviewed && <p className="flex items-center gap-1.5 text-xs text-success"><CheckCircle2 className="h-4 w-4" />审核通过，发布时将保存这份示例。</p>}
      </div>}
      <p className="text-xs leading-5 text-muted-foreground">修改项目内容或重新生成后，需要重新审核。生成失败时可重试，项目不会提前发布。</p>
      {draft && <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="flex max-h-[92svh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl">
          <DialogHeader className="border-b px-5 py-4 text-left">
            <DialogTitle>审核配套示例</DialogTitle>
            <DialogDescription className="pr-6 text-xs leading-6">检查场景关联、节点配置、反馈内容，并修改输入试运行。关闭后确认审核。</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 overflow-y-auto bg-muted"><ExampleDetail key={draft.receipt} example={draft.example} onRunSuccess={onRun} /></div>
          <div className="flex justify-end border-t px-5 py-3"><Button type="button" variant="outline" onClick={() => setPreviewOpen(false)}>返回审核</Button></div>
        </DialogContent>
      </Dialog>}
    </section>
  );
}
