import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { loadProjectContext, requireStudentOwner } from '@/lib/api-helpers';
import { getChaptersWithPoints, getLatestIdea, listAiMessages } from '@/lib/data';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ctx, error } = await loadProjectContext(request, id);
  if (error || !ctx) return error ?? NextResponse.json({ error: '加载失败' }, { status: 500 });

  const denied = requireStudentOwner(ctx);
  if (denied) return denied;

  const [idea, history, chapters] = await Promise.all([
    getLatestIdea(id),
    listAiMessages(id),
    getChaptersWithPoints(),
  ]);
  if (!idea) {
    return NextResponse.json({ error: '请先提交构想，再生成需求草稿' }, { status: 400 });
  }

  const analysisChat = history
    .filter((m) => m.phase === 'analysis')
    .slice(-20)
    .map((m) => `${m.role === 'assistant' ? '导师' : '学生'}：${m.content}`)
    .join('\n');

  const unlockedList = chapters
    .filter((c) => c.isUnlocked)
    .map((c) => `第${c.chapterNo}章 ${c.title}：${c.points.map((p) => p.title).join('、')}`)
    .join('\n');

  const prompt = `基于以下信息，为学生起草一份教育小产品的需求清单。要求功能必须能用已解锁的编程知识（输入输出、变量、运算、条件判断）实现，不使用未解锁的知识。

【任务】${ctx.task.title}：${ctx.task.problem}
【学生构想】${idea.content.productIdea ?? ''}
【导师与学生的讨论】
${analysisChat || '（还没有讨论记录）'}

【已解锁知识】
${unlockedList}

请严格输出如下 JSON（不要输出任何其他文字、不要用 markdown 代码块包裹）：
{
  "productName": "产品名称（6-12字，具体有画面感）",
  "features": ["功能1", "功能2", "功能3", "功能4"],
  "dataFields": ["需要输入的数据字段1", "数据字段2"],
  "feedbackRules": "针对不同情况的反馈规则描述，2-4句",
  "suggestions": ["给学生的1-2条实现建议"]
}`;

  try {
    const client = new LLMClient(new Config(), HeaderUtils.extractForwardHeaders(request.headers));
    const response = await client.invoke([{ role: 'user', content: prompt }], {
      model: 'doubao-seed-2-0-pro-260215',
      temperature: 0.4,
    });

    const raw = response.content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start === -1 || end === -1) {
      return NextResponse.json({ error: 'AI 返回格式异常，请重试' }, { status: 502 });
    }
    const parsed = JSON.parse(raw.slice(start, end + 1)) as {
      productName?: string;
      features?: unknown;
      dataFields?: unknown;
      feedbackRules?: string;
      suggestions?: unknown;
    };
    const draft = {
      productName: String(parsed.productName ?? '').slice(0, 100),
      features: Array.isArray(parsed.features)
        ? parsed.features.map((f) => String(f).slice(0, 80)).filter(Boolean).slice(0, 8)
        : [],
      dataFields: Array.isArray(parsed.dataFields)
        ? parsed.dataFields.map((f) => String(f).slice(0, 60)).filter(Boolean).slice(0, 8)
        : [],
      feedbackRules: String(parsed.feedbackRules ?? '').slice(0, 400),
      suggestions: Array.isArray(parsed.suggestions)
        ? parsed.suggestions.map((s) => String(s).slice(0, 120)).filter(Boolean).slice(0, 3)
        : [],
    };
    return NextResponse.json({ ok: true, draft });
  } catch (err) {
    console.error('AI draft failed:', err);
    return NextResponse.json({ error: 'AI 生成草稿失败，请稍后重试' }, { status: 502 });
  }
}
