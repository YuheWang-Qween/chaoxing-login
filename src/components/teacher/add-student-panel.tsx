'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { UserRoundPlus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CreatedStudent {
  name: string;
  studentNumber: string;
  password: string;
}

interface SkippedStudent {
  name: string;
  studentNumber: string;
  reason: string;
}

function parseEntries(text: string): Array<{ name: string; studentNumber: string }> {
  const entries: Array<{ name: string; studentNumber: string }> = [];
  for (const line of text.split('\n')) {
    const tokens = line.trim().split(/[,\s，、]+/).filter(Boolean);
    if (tokens.length < 2) continue;
    const [first, second] = tokens;
    // 学号通常纯数字：兼容「学号 姓名」顺序写法。
    if (/^\d+$/.test(first) && !/^\d+$/.test(second)) {
      entries.push({ name: second, studentNumber: first });
    } else {
      entries.push({ name: first, studentNumber: second });
    }
  }
  return entries;
}

export function AddStudentPanel() {
  const router = useRouter();
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ created: CreatedStudent[]; skipped: SkippedStudent[] } | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const entries = parseEntries(draft);
    if (entries.length === 0) {
      setError('请按「姓名 学号」格式每行填写一条，例如：李思远 20253101');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch('/api/teacher/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries }),
      });
      const data = (await response.json().catch(() => null)) as
        | { created?: CreatedStudent[]; skipped?: SkippedStudent[]; error?: string }
        | null;
      if (!response.ok) {
        setError(data?.error ?? '添加失败，请稍后重试');
        return;
      }
      setResult({ created: data?.created ?? [], skipped: data?.skipped ?? [] });
      router.refresh();
    } catch {
      setError('网络异常，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="添加学生" className="surface-panel mt-8 rounded-2xl p-5">
      <div className="flex items-center gap-2">
        <UserRoundPlus className="h-4 w-4 text-primary" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-foreground">添加学生</h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        每行一条「姓名 学号」（支持逗号分隔），提交后生成登录账号，初始密码统一为 Cx@2026test，学生可在登录页用学号密码登录。
      </p>
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={4}
          placeholder={'李思远 20253101\n王梓萌 20253102'}
          className="w-full rounded-xl border border-border bg-background/60 p-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-primary/60"
        />
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm" disabled={submitting}>
            <RefreshCw className={submitting ? 'h-4 w-4 animate-spin' : 'hidden'} aria-hidden="true" />
            {submitting ? '正在添加…' : '生成账号'}
          </Button>
        </div>
      </form>
      {result && (
        <div className="mt-4 space-y-2 text-xs">
          {result.created.length > 0 && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-3">
              <p className="font-medium text-foreground">已创建 {result.created.length} 个账号</p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                {result.created.map((s) => (
                  <li key={s.studentNumber}>
                    {s.name}（{s.studentNumber}）— 登录学号 {s.studentNumber}，初始密码 {s.password}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.skipped.length > 0 && (
            <div className="rounded-xl border border-border bg-muted/40 p-3">
              <p className="font-medium text-foreground">未处理 {result.skipped.length} 条</p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                {result.skipped.map((s) => (
                  <li key={`${s.studentNumber}-${s.reason}`}>
                    {s.name}（{s.studentNumber}）— {s.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
