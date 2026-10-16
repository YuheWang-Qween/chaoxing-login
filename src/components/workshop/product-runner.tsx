'use client';

import { useState, type FormEvent } from 'react';
import { Play, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface ProductInputField {
  nodeId: string;
  label: string;
  varType: 'number' | 'text';
  defaultValue: string;
}

interface ExecPayload {
  status: 'success' | 'error';
  outputs?: Array<{ text: string }>;
  error?: { nodeName?: string; message: string };
}

export function ProductRunner({ projectId, fields }: { projectId: string; fields: ProductInputField[] }) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.nodeId, f.defaultValue])),
  );
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecPayload | null>(null);
  const [requestError, setRequestError] = useState('');

  const run = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRunning(true);
    setRequestError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputs: values }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setRequestError(
          payload && typeof payload.error === 'string' ? payload.error : '运行失败，请稍后重试',
        );
        return;
      }
      setResult((payload?.result as ExecPayload | undefined) ?? null);
    } catch {
      setRequestError('网络异常，请稍后重试');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={run} className="space-y-4">
        {fields.length === 0 ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            这个产品不需要输入信息，直接运行就能看到结果。
          </p>
        ) : (
          fields.map((field) => (
            <div key={field.nodeId} className="space-y-1.5">
              <Label htmlFor={`pf-${field.nodeId}`} className="text-sm text-secondary-foreground">
                {field.label}
              </Label>
              <Input
                id={`pf-${field.nodeId}`}
                type={field.varType === 'text' ? 'text' : 'number'}
                inputMode={field.varType === 'text' ? 'text' : 'decimal'}
                value={values[field.nodeId] ?? ''}
                onChange={(event) =>
                  setValues((prev) => ({ ...prev, [field.nodeId]: event.target.value }))
                }
                className="h-11 bg-background"
              />
            </div>
          ))
        )}
        <Button type="submit" disabled={running} className="h-11 w-full bg-success text-sm hover:bg-success/85">
          <Play className="mr-1.5 h-4 w-4" />
          {running ? '运行中…' : '运行产品'}
        </Button>
      </form>

      {requestError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {requestError}
        </div>
      )}

      {result && (
        <div className="space-y-2.5" aria-live="polite">
          {result.status === 'success' ? (
            result.outputs && result.outputs.length > 0 ? (
              result.outputs.map((output, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm leading-relaxed text-foreground"
                >
                  {output.text}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">产品运行完成，但流程里没有输出内容。</p>
            )
          ) : (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3">
              <p className="flex items-center gap-1.5 text-sm font-medium text-destructive">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                产品运行出错了
              </p>
              <p className="mt-1 text-xs leading-relaxed text-destructive/90">
                「{result.error?.nodeName || '节点'}」：{result.error?.message}
              </p>
              <p className="mt-1.5 text-[11px] text-warning">
                回到工坊对照「执行轨迹」排查，也可以问问 AI 导师。
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
