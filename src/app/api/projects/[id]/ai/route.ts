import { NextRequest } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { loadProjectContext, requireStudentOwner } from '@/lib/api-helpers';
import {
  countFailedExecutions,
  getCurrentGraph,
  getLatestIdea,
  getLatestRequirement,
  listAiMessages,
  logLearningEvent,
} from '@/lib/data';
import {
  allowedMaxHelpLevel,
  buildMentorSystemPrompt,
  SUPPORT_LEVEL_NAMES,
} from '@/lib/ai/mentor';
import type { WFGraph } from '@/lib/workflow/engine';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? Response.json({ error: '加载失败' }, { status: 500 });
  try {
    const [messages, failedExecutions] = await Promise.all([listAiMessages(id), countFailedExecutions(id)]);
    return Response.json({
      messages,
      maxAllowedLevel: allowedMaxHelpLevel(messages.filter((m) => m.role === 'assistant').length, failedExecutions),
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: '导师对话记录加载失败，请刷新重试' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? Response.json({ error: '加载失败' }, { status: 500 });

  const denied = requireStudentOwner(ctx);
  if (denied) return denied;

  const body = (await request.json().catch(() => ({}))) as {
    message?: string;
    phase?: string;
    helpLevel?: number;
  };
  const message = String(body.message ?? '').trim();
  const phase = body.phase === 'build' ? 'build' : body.phase === 'idea' ? 'idea' : 'analysis';
  const requestedLevel = Number(body.helpLevel ?? 1);

  if (!message) return Response.json({ error: '请输入内容' }, { status: 400 });
  if (message.length > 2000) {
    return Response.json({ error: '内容过长，请精简后再发送' }, { status: 400 });
  }

  const [idea, requirement, graph, history, failedExecutions] = await Promise.all([
    getLatestIdea(id),
    getLatestRequirement(id),
    getCurrentGraph(id),
    listAiMessages(id),
    countFailedExecutions(id),
  ]);

  const turnCount = history.filter((m) => m.role === 'assistant').length;
  const maxAllowed = allowedMaxHelpLevel(turnCount, failedExecutions);
  const level = Math.min(Math.max(1, Math.floor(requestedLevel)), maxAllowed);

  const db = getSupabaseAdminClient();
  const { data: userMessage, error: userSaveError } = await db.from('ai_messages').insert({
    project_id: id,
    role: 'user',
    phase,
    content: message,
  }).select('id').single();
  if (userSaveError || !userMessage) {
    return Response.json({ error: '消息未保存，请稍后重新发送' }, { status: 500 });
  }

  const systemPrompt = buildMentorSystemPrompt(
    {
      task: ctx.task,
      idea,
      requirement,
      graph: graph ? (graph.graph as unknown as WFGraph) : null,
      phase,
    },
    level,
  );

  const llmMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...history.map((m) => ({
      role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
      content: m.content,
    })),
    { role: 'user' as const, content: message },
  ];

  const encoder = new TextEncoder();
  let disconnected = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: Record<string, unknown>) => {
        if (disconnected) return;
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`)); }
        catch { disconnected = true; }
      };

      let full = '';
      let generationFailed = false;
      try {
        send({ type: 'start', userMessageId: userMessage.id, level, levelName: SUPPORT_LEVEL_NAMES[level] });
        const client = new LLMClient(
          new Config(),
          HeaderUtils.extractForwardHeaders(request.headers),
        );
        const chunks = client.stream(llmMessages, {
          model: 'doubao-seed-2-0-pro-260215',
          temperature: 0.7,
        });
        for await (const chunk of chunks) {
          const text = chunk.content?.toString() ?? '';
          if (text) {
            full += text;
            send({ type: 'delta', text });
          }
        }

      } catch (err) {
        generationFailed = true;
        console.error('AI mentor stream failed:', err);
      }

      // Persist even if the browser leaves while the model is still replying.
      try {
        let assistantMessageId: string | undefined;
        if (full.trim()) {
          if (generationFailed) full += '\n\n（本次回复中断，可以继续追问。）';
          const { data: assistantMessage, error: assistantSaveError } = await db.from('ai_messages').insert({
            project_id: id,
            role: 'assistant',
            phase,
            level,
            content: full,
          }).select('id').single();
          if (assistantSaveError || !assistantMessage) throw new Error('Assistant message save failed');
          assistantMessageId = String(assistantMessage.id);
          try { await logLearningEvent(id, ctx.project.studentId, 'ai_request', { phase, level }); }
          catch (err) { console.error('AI learning event failed:', err); }
        }
        if (generationFailed || !full.trim()) {
          send({ type: 'error', message: '导师回复中断，已保留发送的消息和收到的回复，可以继续追问。' });
        }
        send({ type: 'done', assistantMessageId, level, maxAllowedLevel: allowedMaxHelpLevel(turnCount + (assistantMessageId ? 1 : 0), failedExecutions), content: full });
      } catch (err) {
        console.error('AI mentor persistence failed:', err);
        send({
          type: 'error',
          message: '本次导师回复未能保存，请先复制回复内容，稍后重试。',
        });
      } finally {
        if (!disconnected) controller.close();
      }
    },
    cancel() { disconnected = true; },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
