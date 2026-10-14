'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { UserRoundPlus, ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface SubmitResult {
  created?: Array<{ name: string; studentNumber: string }>;
  skipped?: Array<{ name: string; studentNumber: string; reason: string }>;
  failed?: Array<{ name: string; studentNumber: string; reason: string }>;
  invalid?: Array<{ line: string; reason: string }>;
  error?: string;
}

function describeFailures(items: Array<{ name?: string; studentNumber?: string; line?: string; reason: string }>): string {
  return items
    .map((item) => `${item.name ?? item.line ?? '记录'}：${item.reason}`)
    .join('；');
}

export function AddStudentsForm() {
  const router = useRouter();
  const [roster, setRoster] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = roster.trim();
    if (!text) {
      setResult({ tone: 'error', text: '请先输入学生名单，每行一条「姓名 学号」' });
      return;
    }
    setPending(true);
    setResult(null);
    try {
      const response = await fetch('/api/teacher/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roster: text }),
      });
      const payload: SubmitResult | null = await response.json().catch(() => null);
      if (!response.ok) {
        const details = payload?.invalid?.length ? `（${describeFailures(payload.invalid)}）` : '';
        setResult({ tone: 'error', text: `${payload?.error ?? '提交失败，请稍后重试'}${details}` });
        return;
      }
      const createdCount = payload?.created?.length ?? 0;
      const skippedCount = payload?.skipped?.length ?? 0;
      const parts = [`成功创建 ${createdCount} 个学生账号`];
      if (skippedCount) parts.push(`跳过 ${skippedCount} 个已存在账号`);
      if (payload?.failed?.length) parts.push(`失败：${describeFailures(payload.failed)}`);
      setResult({ tone: payload?.failed?.length ? 'error' : 'ok', text: parts.join('；') });
      if (createdCount > 0) {
        setRoster('');
        router.refresh();
      }
    } catch {
      setResult({ tone: 'error', text: '网络异常，请稍后重试' });
    } finally {
      setPending(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center gap-2">
            <UserRoundPlus className="size-4 text-muted-foreground" aria-hidden="true" />
            <Label htmlFor="roster" className="text-sm font-medium">添加学生</Label>
          </div>
          <Textarea
            id="roster"
            value={roster}
            onChange={(event) => { setRoster(event.target.value); setResult(null); }}
            placeholder={'每行一条「姓名 学号」，支持逗号分隔：\n李思远 20253101\n王梓萌 20253102'}
            rows={4}
            className="min-h-24 resize-y font-mono text-sm"
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            提交后生成登录账号，初始密码统一为 Cx@2026test，学生可在登录页用学号密码登录。
          </p>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? '正在创建…' : '生成学生账号'}
          </Button>
          {result && (
            <p role="status" className={`flex items-start gap-1.5 text-xs leading-relaxed ${result.tone === 'error' ? 'text-destructive' : 'text-emerald-700'}`}>
              {result.tone === 'error' && <ShieldAlert className="mt-0.5 size-3.5 flex-shrink-0" aria-hidden="true" />}
              <span>{result.text}</span>
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
