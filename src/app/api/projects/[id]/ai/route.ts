import { NextRequest } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import { loadProjectContext, requireStudentOwner } from '@/lib/api-helpers';
import {
  countFailedExecutions,
  getChaptersWithPoints,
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
  const phase = body.phase === 'build' ? 'build' : 'analysis';
  const requestedLevel = Number(body.helpLevel ?? 1);

  if (!message) return Response.json({ error: '请输入内容' }, { status: 400 });
  if (message.length > 2000) {
    return Response.json({ error: '内容过长，请精简后再发送' }, { status: 400 });
  }

  const [idea, requirement, graph, chapters, history, failedExecutions] = await Promise.all([
    getLatestIdea(id),
    getLatestRequirement(id),
    getCurrentGraph(id),
    getChaptersWithPoints(),
    listAiMessages(id),
    countFailedExecutions(id),
  ]);

  const phaseMessages = history.filter((m) => m.phase === phase);
  const turnCount = phaseMessages.filter((m) => m.role === 'assistant').length;
  const maxAllowed = allowedMaxHelpLevel(turnCount, failedExecutions);
  const level = Math.min(Math.max(1, Math.floor(requestedLevel)), maxAllowed);

  const db = getSupabaseAdminClient();
  await db.from('ai_messages').insert({
    project_id: id,
    role: 'user',
    phase,
    content: message,
  });

  const systemPrompt = buildMentorSystemPrompt(
    {
      task: ctx.task,
      idea,
      requirement,
      graph: graph ? (graph.graph as unknown as WFGraph) : null,
      chapters,
      phase,
    },
    level,
  );

  const llmMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...phaseMessages.slice(-16).map((m) => ({
      role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
      content: m.content,
    })),
    { role: 'user' as const, content: message },
  ];

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };

      let full = '';
      try {
        send({ type: 'start', level, levelName: SUPPORT_LEVEL_NAMES[level] });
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

        if (full.trim()) {
          await db.from('ai_messages').insert({
            project_id: id,
            role: 'assistant',
            phase,
            level,
            content: full,
          });
          await logLearningEvent(id, ctx.project.studentId, 'ai_request', { phase, level });
        }
        send({ type: 'done', level, maxAllowedLevel: maxAllowed, content: full });
      } catch (err) {
        console.error('AI mentor stream failed:', err);
        send({
          type: 'error',
          message: 'AI 导师暂时无法响应，请稍后再试。也可以先把想法记下来，回头继续讨论。',
        });
        send({ type: 'done', level, maxAllowedLevel: maxAllowed, content: full });
      } finally {
        controller.close();
      }
    },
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
