'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ProjectStatusBadge } from '@/components/status-badge';
import type { StudentProjectInfo } from '@/lib/types';

const GRADES = ['优秀', '良好', '合格', '需改进'] as const;

export function StudentProjectReviewList({ projects }: { projects: StudentProjectInfo[] }) {
  const router = useRouter();
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [grade, setGrade] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submit(projectId: string) {
    setError('');
    if (!feedback.trim() || !grade) {
      setError('请填写评价内容并选择等级');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback, grade }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? '提交失败');
        return;
      }
      setReviewing(null);
      setFeedback('');
      setGrade('');
      router.refresh();
    } catch {
      setError('网络异常，请重试');
    } finally {
      setSubmitting(false);
    }
  }

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
        还没有学生创建项目。发布任务后，等学生加入即可看到他们的创作进展。
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {projects.map((p) => (
        <div key={p.id} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{p.productName ?? '未命名产品'}</span>
                <ProjectStatusBadge status={p.status} />
                {p.status === 'graded' && (
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] text-success">
                    {p.grade}
                  </span>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span>
                  {p.studentName ?? '学生'} · 任务：{p.taskTitle}
                </span>
                {p.studentRole === 'teacher' ? (
                  <span className="rounded border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[10px] text-warning">
                    教师体验
                  </span>
                ) : null}
              </p>
              {p.teacherFeedback && (
                <p className="mt-2 rounded-lg bg-muted p-2 text-xs leading-relaxed text-secondary-foreground">
                  已有评价：{p.teacherFeedback}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs">
              <Link
                href={`/workshop/${p.id}/preview`}
                className="text-primary hover:underline"
              >
                体验产品 →
              </Link>
              <Link
                href={`/workshop/${p.id}`}
                className="text-muted-foreground hover:underline"
              >
                查看工坊 →
              </Link>
            </div>
          </div>

          {['submitted'].includes(p.status) && (
            <div className="mt-3 border-t border-border pt-3">
              {reviewing === p.id ? (
                <div className="space-y-2">
                  <Textarea
                    rows={3}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="从需求分解、算法表达、知识运用、工具实现、创新表达等方面给出评价…"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {GRADES.map((g) => (
                      <button
                        key={g}
                        onClick={() => setGrade(g)}
                        className={`rounded-full px-3 py-1 text-xs transition-colors ${
                          grade === g
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-secondary-foreground hover:bg-muted'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                    <div className="ml-auto flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setReviewing(null)}>
                        取消
                      </Button>
                      <Button
                        size="sm"
                        className="bg-primary text-primary-foreground hover:bg-primary/85"
                        disabled={submitting}
                        onClick={() => void submit(p.id)}
                      >
                        {submitting ? '提交中…' : '提交评价'}
                      </Button>
                    </div>
                  </div>
                  {error && <p className="text-xs text-destructive">{error}</p>}
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setReviewing(p.id);
                    setFeedback(p.teacherFeedback ?? '');
                    setGrade(p.grade ?? '');
                    setError('');
                  }}
                >
                  {p.teacherFeedback ? '重新评价' : '评价作品'}
                </Button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
