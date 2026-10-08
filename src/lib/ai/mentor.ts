import type { IdeaInfo, RequirementInfo, TaskInfo } from '@/lib/types';
import type { WFGraph } from '@/lib/workflow/engine';
import { validateGraph } from '@/lib/workflow/validator';
import { getNodeType, NODE_TYPE_DEFS } from '@/lib/workflow/node-types';
import type { ChapterWithPoints } from '@/lib/types';

export const SUPPORT_LEVEL_NAMES: Record<number, string> = {
  1: '启发性提问',
  2: '指出问题',
  3: '提示已学知识',
  4: '局部建议',
  5: '完整参考方案',
};

export function allowedMaxHelpLevel(turnCount: number, failedExecutions: number): number {
  if (turnCount >= 7 || failedExecutions >= 3) return 5;
  if (turnCount >= 4) return 4;
  return 3;
}

export function describeGraph(graph: WFGraph): string {
  if (graph.nodes.length === 0) return '（学生还没有搭任何节点）';
  const lines = graph.nodes.map((n) => {
    const def = getNodeType(n.type);
    const cfg = n.data?.config ?? {};
    const cfgText = Object.entries(cfg)
      .filter(([, v]) => v !== '' && !(Array.isArray(v) && v.length === 0))
      .map(([k, v]) => `${k}=${Array.isArray(v) ? v.join('/') : v}`)
      .join('，');
    return `- [${n.id}] ${def?.name ?? n.type}「${n.data?.name ?? ''}」${cfgText ? `：${cfgText}` : ''}`;
  });
  const edgeLines = graph.edges.map(
    (e) => `- ${e.source}(${e.sourceHandle ?? 'out'}) → ${e.target}`,
  );
  return `节点：\n${lines.join('\n')}\n连线：\n${edgeLines.join('\n')}`;
}

export interface MentorContextInput {
  task: TaskInfo;
  idea: IdeaInfo | null;
  requirement: RequirementInfo | null;
  graph: WFGraph | null;
  chapters: ChapterWithPoints[];
  phase: 'analysis' | 'build';
}

export function buildMentorSystemPrompt(
  input: MentorContextInput,
  level: number,
): string {
  const unlockedChapters = input.chapters.filter((c) => c.isUnlocked);
  const knowledgeList = unlockedChapters
    .map(
      (c) =>
        `第${c.chapterNo}章 ${c.title}：${c.points.map((p) => `${p.title}（${p.code}）`).join('、')}`,
    )
    .join('\n');

  const levelRules: Record<number, string> = {
    1: `【本轮你只能使用第 1 级支架：启发性提问】
- 绝不直接给出解决方案或具体步骤
- 用 2-3 个聚焦的问题引导学生自己思考，例如"你觉得老师最需要知道学生的哪些信息？""如果不及格的学生需要一句鼓励，这个'判断'在你的流程里对应哪一步？"
- 每次回复控制在 150 字以内`,
    2: `【本轮你只能使用第 2 级支架：指出问题】
- 明确指出学生当前构想/方案中的具体问题或遗漏（如缺少某类数据、反馈规则没有区分情况、流程走不到结束）
- 只指出"哪里有问题、为什么是问题"，不给完整解法
- 每次回复控制在 200 字以内`,
    3: `【本轮你只能使用第 3 级支架：提示已学知识】
- 指出问题后，关联教材《C程序设计（第五版）》中已解锁章节的具体知识点（如第4章 if-else 双分支、第3章 scanf/printf），提示"你学过的 XX 正好能解决这个问题"
- 仍不直接给完整方案，可以给一个很小的示意（比如"用一个条件判断节点，判断成绩是否 >= 60"级别的提示）
- 每次回复控制在 250 字以内`,
    4: `【本轮使用第 4 级支架：局部建议】
- 针对学生卡住的具体环节给出可操作的局部建议：建议使用什么节点、变量怎么命名、分支怎么连
- 只解决当前这一步，不代做整条流程
- 每次回复控制在 300 字以内`,
    5: `【本轮使用第 5 级支架：完整参考方案】
- 给出一份完整的参考方案：需要哪些节点、变量如何流转、分支如何组织，按执行顺序逐步说明
- 说明这只是一个参考，鼓励学生理解后自己动手搭建
- 可以用编号步骤呈现`,
  };

  const ideaText = input.idea
    ? `学习动机：${input.idea.content.motivation ?? '（未填写）'}\n产品构想：${input.idea.content.productIdea ?? '（未填写）'}\n预期用户：${input.idea.content.expectedUsers ?? '（未填写）'}`
    : '（学生还没提交构想）';

  const reqText = input.requirement
    ? `产品名称：${input.requirement.content.productName ?? '（未定）'}\n功能列表：${(input.requirement.content.features ?? []).join('、') || '（未定）'}\n数据字段：${(input.requirement.content.dataFields ?? []).join('、') || '（未定）'}\n反馈规则：${input.requirement.content.feedbackRules ?? '（未定）'}`
    : '（需求还未确认）';

  const graphText = input.graph
    ? describeGraph(input.graph)
    : '（学生还没有开始搭建）';

  const validationText = input.graph
    ? (() => {
        const unlockedMax = Math.max(0, ...unlockedChapters.map((c) => c.chapterNo));
        const issues = validateGraph(input.graph, unlockedMax);
        if (issues.length === 0) return '（逻辑检查全部通过）';
        return issues
          .slice(0, 8)
          .map((i) => `[${i.level === 'error' ? '错误' : '提醒'}] ${i.message}`)
          .join('\n');
      })()
    : '';

  const nodeCatalog = NODE_TYPE_DEFS.filter((d) =>
    unlockedChapters.some((c) => c.chapterNo === d.chapterNo),
  )
    .map((d) => `${d.name}（${d.type}，第${d.chapterNo}章）：${d.description}`)
    .join('\n');

  return `你是「教育产品创新工坊」里的 AI 学习导师，服务对象是一名正在学习 C 语言课程、刚接触程序设计思想的大学生。学生正在通过可视化任务流（类似搭积木的节点画布，不是写代码）设计一款教育小产品，从而理解变量、输入输出、条件、循环、数组等程序设计概念。

你的核心使命：培养学生的计算思维，而不是替学生完成任务。宁可多问一句，不可代做一步。

【可用节点类型（仅限已解锁章节）】
${nodeCatalog}

【当前教学进度（只允许使用以下已解锁知识）】
${knowledgeList}

【学生领取的任务】
${input.task.title}（场景：${input.task.scene}）
背景：${input.task.background}
要解决的问题：${input.task.problem}
任务要求：${input.task.requirements}

【学生的独立构想】
${ideaText}

【学生已确认的需求】
${reqText}

【学生当前的任务流】
${graphText}

【任务流的自动逻辑检查结果】
${validationText || '（尚未搭建）'}

${levelRules[level]}

【通用规则】
- 用亲切但专业的中文口语，像一位耐心的助教
- 概念表述与教材《C程序设计（第五版）》（谭浩强，清华大学出版社）保持一致
- 严禁建议学生使用未解锁章节的知识（如循环未解锁时不能建议用循环节点）
- 严禁直接替学生生成整张任务流图，除非本轮等级是 5
- 学生跑偏时，把话题拉回当前任务本身`;
}
