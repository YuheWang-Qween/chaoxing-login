'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { SUPPORT_LEVEL_NAMES } from '@/lib/ai/mentor';
import { useMentorConversation } from './mentor-conversation';
import { Bot, Sparkles } from 'lucide-react';

interface AiMentorPanelProps {
  phase: 'idea' | 'analysis' | 'build';
  readOnly?: boolean;
  placeholder?: string;
  quickPrompt?: { label: string; buildText: () => string };
}

export function AiMentorPanel({
  phase,
  readOnly = false,
  placeholder,
  quickPrompt,
}: AiMentorPanelProps) {
  const { messages, input, setInput, helpLevel, setHelpLevel, maxAllowed, streaming, loading, error, send } = useMentorConversation();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  async function sendMessage() {
    if (readOnly) return;
    await send(phase);
    inputRef.current?.focus();
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-border bg-warning-soft px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-semibold text-foreground"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-warning-soft text-warning"><Bot className="h-3.5 w-3.5" /></span>AI 学习导师</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-[9px] text-warning">
            <Sparkles className="h-2.5 w-2.5" />启发式辅导
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {[1, 2, 3, 4, 5].map((lv) => {
            const locked = lv > maxAllowed;
            return (
              <button
                key={lv}
                type="button"
                disabled={locked || readOnly}
                onClick={() => setHelpLevel(lv)}
                className={`rounded-full border px-2 py-0.5 text-[10px] transition-colors ${
                  helpLevel === lv
                    ? 'border-warning bg-warning text-primary-foreground'
                    : locked
                      ? 'cursor-not-allowed border-border bg-muted text-muted-foreground'
                      : 'border-warning/40 bg-card text-warning hover:border-warning'
                }`}
                title={locked ? '多讨论几轮或遇到执行失败后解锁' : undefined}
              >
                {locked ? `L${lv} 未解锁` : `L${lv} ${SUPPORT_LEVEL_NAMES[lv]}`}
              </button>
            );
          })}
        </div>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <div className="rounded-xl border border-dashed border-border bg-muted/70 p-4 text-xs leading-relaxed text-muted-foreground">
            {phase === 'idea'
              ? '把你写下的构想讲给导师听：导师会先解读你的想法、肯定亮点，再用提问引导你把「为什么做、做什么、给谁用」想清楚。'
              : phase === 'analysis'
                ? '和导师聊聊你的构想吧：为什么想做这个产品？它要帮谁解决什么问题？导师会用提问帮你把想法理清楚。'
                : '搭建过程中卡住了？描述你遇到的问题，导师会根据你已搭的流程给出启发。'}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.key} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={`max-w-[92%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed ${
                m.role === 'user'
                  ? 'rounded-br-sm bg-primary text-primary-foreground'
                  : 'rounded-bl-sm border border-warning/25 bg-warning-soft text-secondary-foreground'
              }`}
            >
              {m.role === 'assistant' && m.level && !m.streaming && (
                <div className="mb-1 text-[10px] text-warning/70">导师 · {SUPPORT_LEVEL_NAMES[m.level] ?? `L${m.level}`}</div>
              )}
              <div className="whitespace-pre-wrap break-words">
                {m.content || (m.streaming ? '正在思考…' : '')}
                {m.streaming && m.content && (
                  <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-warning/60 align-middle" />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {error && <div className="px-4 pb-1 text-xs text-destructive">{error}</div>}

      {readOnly ? (
        <div className="border-t border-border px-4 py-2 text-center text-xs text-muted-foreground">
          当前状态为只读，导师对话已暂停
        </div>
      ) : (
        <div className="border-t border-border p-3">
          {quickPrompt && !readOnly && (
            <button
              type="button"
              onClick={() => void send(phase, quickPrompt.buildText())}
              disabled={loading || streaming}
              className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-warning/40 bg-warning-soft px-3 py-2 text-xs font-medium text-warning transition-colors hover:border-warning disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3" />
              {quickPrompt.label}
            </button>
          )}
          <Textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder={placeholder ?? '说说你的想法或问题…（Enter 发送，Shift+Enter 换行）'}
            className="min-h-[72px] resize-none rounded-xl border-border bg-card text-[13px] focus-visible:ring-primary/25"
            maxLength={2000}
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">{input.length}/2000</span>
            <Button
              size="sm"
              onClick={() => void sendMessage()}
              disabled={loading || streaming || !input.trim()}
              className="h-8 text-xs"
            >
              {loading ? '加载对话中…' : streaming ? '导师思考中…' : '发送'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
