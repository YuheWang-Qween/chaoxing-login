import { NextRequest, NextResponse } from 'next/server';
import { Config, HeaderUtils, LLMClient } from 'coze-coding-dev-sdk';
import { getAppSession, unauthorized, forbiddenTeacherOnly } from '@/lib/session';
import { normalizeExampleTask } from '@/lib/workflow/example-review';
import { generateTaskExample } from '@/lib/ai/task-example';
import { signExampleDraft } from '@/lib/ai/example-receipt';

export const maxDuration = 180;
export async function POST(request: NextRequest) {
  const session = await getAppSession(request);
  if (!session) return unauthorized();
  if (session.profile.role !== 'teacher') return forbiddenTeacherOnly();
  const body: unknown = await request.json().catch(() => null);
  let task;
  try { task = normalizeExampleTask(body); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : '任务内容无效' }, { status: 400 }); }
  const feedbackValue = (body as Record<string, unknown>).feedback;
  const feedback = typeof feedbackValue === 'string' ? feedbackValue.trim().slice(0, 2000) : '';
  try {
    const client = new LLMClient(new Config({ timeout: 60000, retryTimes: 0 }), HeaderUtils.extractForwardHeaders(request.headers));
    const example = await generateTaskExample(task, feedback, async (prompt) => {
      const response = await client.invoke([{ role: 'user', content: prompt }], { model: 'doubao-seed-2-0-pro-260215', temperature: 0.3 });
      return response.content;
    });
    return NextResponse.json({ example, receipt: signExampleDraft(task, example, session.userId) });
  } catch {
    return NextResponse.json({ error: 'AI 示例生成或校验失败，请稍后重试，也可补充更具体的任务要求或修改意见。' }, { status: 502 });
  }
}
