'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Rocket } from 'lucide-react';

export function JoinTaskButton({ taskId }: { taskId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const join = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId }),
      });
      const data = (await res.json()) as { projectId?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? '创建项目失败');
        return;
      }
      router.push(`/workshop/${data.projectId}`);
    } catch {
      setError('网络异常，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <Button size="lg" className="w-full" onClick={join} disabled={loading}>
        <Rocket className="mr-1 h-4 w-4" />
        {loading ? '正在创建项目…' : '领取任务，开始构想'}
      </Button>
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
