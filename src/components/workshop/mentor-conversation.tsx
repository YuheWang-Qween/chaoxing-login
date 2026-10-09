'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { allowedMaxHelpLevel } from '@/lib/ai/mentor';
import type { AiMessageInfo } from '@/lib/types';

type DisplayMessage = {
  key: string;
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  level?: number | null;
  streaming?: boolean;
};

interface Conversation {
  messages: DisplayMessage[];
  input: string;
  setInput: (value: string) => void;
  helpLevel: number;
  setHelpLevel: (value: number) => void;
  maxAllowed: number;
  streaming: boolean;
  loading: boolean;
  error: string;
  send: (phase: 'idea' | 'analysis' | 'build', overrideText?: string) => Promise<void>;
}

const MentorContext = createContext<Conversation | null>(null);
const fromSaved = (message: AiMessageInfo): DisplayMessage => ({ ...message, key: message.id });

export function MentorConversationProvider({ projectId, initialMessages, readOnly, children }: {
  projectId: string;
  initialMessages: AiMessageInfo[];
  readOnly: boolean;
  children: ReactNode;
}) {
  const [messages, setMessages] = useState<DisplayMessage[]>(() => initialMessages.map(fromSaved));
  const [input, setInput] = useState('');
  const [helpLevel, setHelpLevel] = useState(1);
  const [maxAllowed, setMaxAllowed] = useState(() => allowedMaxHelpLevel(initialMessages.filter((m) => m.role === 'assistant').length, 0));
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sending = useRef(false);
  const revision = useRef(0);

  // Re-entering a cached route must still read the latest saved project conversation.
  useEffect(() => {
    const controller = new AbortController();
    const requestedRevision = revision.current;
    async function load() {
      try {
        const response = await fetch(`/api/projects/${projectId}/ai`, { cache: 'no-store', signal: controller.signal });
        const data = await response.json() as { messages?: AiMessageInfo[]; maxAllowedLevel?: number; error?: string };
        if (!response.ok || !Array.isArray(data.messages)) throw new Error(data.error ?? '对话记录加载失败，请刷新重试');
        if (controller.signal.aborted || revision.current !== requestedRevision) return;
        const saved = data.messages;
        setMessages((current) => {
          const ids = new Set(saved.map((message) => message.id));
          return [...saved.map(fromSaved), ...current.filter((message) => !message.id || !ids.has(message.id))];
        });
        if (typeof data.maxAllowedLevel === 'number') setMaxAllowed(data.maxAllowedLevel);
      } catch (err) {
        if (!controller.signal.aborted && revision.current === requestedRevision) {
          setError(err instanceof Error ? err.message : '对话记录加载失败，请刷新重试');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [projectId]);

  async function send(phase: 'idea' | 'analysis' | 'build', overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || sending.current || loading || readOnly) return;
    sending.current = true;
    revision.current++;
    const userKey = crypto.randomUUID();
    const assistantKey = crypto.randomUUID();
    const update = (key: string, change: Partial<DisplayMessage>) => setMessages((current) => current.map((message) => message.key === key ? { ...message, ...change } : message));
    setError('');
    if (!overrideText) setInput('');
    setStreaming(true);
    setMessages((current) => [...current, { key: userKey, role: 'user', content: text }, { key: assistantKey, role: 'assistant', content: '', streaming: true }]);
    let full = '';
    let completed = false;
    let streamError = false;
    try {
      const response = await fetch(`/api/projects/${projectId}/ai`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, phase, helpLevel }),
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error ?? '消息发送失败，请重试');
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const part of parts) {
          if (!part.trim().startsWith('data:')) continue;
          const event = JSON.parse(part.trim().slice(5).trim()) as {
            type: string; text?: string; content?: string; message?: string;
            level?: number; maxAllowedLevel?: number; userMessageId?: string; assistantMessageId?: string;
          };
          if (event.type === 'start') {
            update(userKey, { id: event.userMessageId });
            update(assistantKey, { level: event.level });
          } else if (event.type === 'delta') {
            full += event.text ?? '';
            update(assistantKey, { content: full });
          } else if (event.type === 'error') {
            streamError = true;
            setError(event.message ?? '回复中断，请稍后继续');
          } else if (event.type === 'done') {
            completed = true;
            full = event.content ?? full;
            update(assistantKey, { id: event.assistantMessageId, content: full, level: event.level });
            const allowed = event.maxAllowedLevel;
            if (typeof allowed === 'number') {
              setMaxAllowed((current) => Math.max(current, allowed));
              setHelpLevel((current) => Math.min(current, allowed));
            }
          }
        }
        if (done) break;
      }
      if (!completed && !streamError) setError('连接中断，当前回复已保留在页面中；重新进入项目可读取已保存的记录。');
    } catch (err) {
      setError(err instanceof Error ? err.message : '连接异常，请稍后重试');
    } finally {
      setMessages((current) => current.flatMap((message) => message.key !== assistantKey ? [message] : message.content ? [{ ...message, streaming: false }] : []));
      sending.current = false;
      setStreaming(false);
    }
  }

  return <MentorContext.Provider value={{ messages, input, setInput, helpLevel, setHelpLevel, maxAllowed, streaming, loading, error, send }}>{children}</MentorContext.Provider>;
}

export function useMentorConversation() {
  const conversation = useContext(MentorContext);
  if (!conversation) throw new Error('导师对话必须位于项目内');
  return conversation;
}
