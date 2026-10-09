import type { TaskInfo } from '../types';
import type { WFEdge, WFNode } from './engine';
import { WORKFLOW_EXAMPLES, type WorkflowExample } from './examples';

function node(id: string, type: string, name: string, x: number, y: number, config: WFNode['data']['config'] = {}): WFNode {
  return { id, type, position: { x, y }, data: { name, config } };
}
function edge(source: string, target: string, sourceHandle = 'out'): WFEdge {
  return { id: `${source}-${sourceHandle}-${target}`, source, target, sourceHandle };
}

export const PROJECT_EXAMPLES: WorkflowExample[] = [
  {
    id: 'learning-feedback', title: '单词听写反馈', structure: '输入表现 → 判断目标 → 学习建议',
    description: '一次听写共 10 个单词，自定练习目标为答对 8 个。先检查输入范围，再根据表现给出具体反馈。',
    graph: {
      nodes: [
        node('start', 'start', '开始', 0, 110),
        node('correct', 'input', '输入答对个数', 190, 110, { label: '10 个单词，答对几个？', varName: 'correct', varType: 'number', defaultValue: '8' }),
        node('lower', 'condition', '个数不小于 0？', 380, 110, { left: 'correct', operator: '>=', right: '0' }),
        node('upper', 'condition', '个数不超过 10？', 580, 30, { left: 'correct', operator: '<=', right: '10' }),
        node('goal', 'condition', '达到 8 个了吗？', 780, 30, { left: 'correct', operator: '>=', right: '8' }),
        node('done', 'output', '达标反馈', 980, 0, { template: '答对 {correct} 个，达到本轮目标，试着用这些单词造句吧。' }),
        node('retry', 'output', '巩固建议', 980, 130, { template: '答对 {correct} 个，先复习写错的单词，再试一次。' }),
        node('invalid', 'output', '提醒检查输入', 780, 260, { template: '请填写 0 到 10 之间的答对个数。' }),
        node('end', 'end', '结束', 1180, 130),
      ],
      edges: [edge('start', 'correct'), edge('correct', 'lower'), edge('lower', 'upper', 'true'), edge('lower', 'invalid', 'false'), edge('upper', 'goal', 'true'), edge('upper', 'invalid', 'false'), edge('goal', 'done', 'true'), edge('goal', 'retry', 'false'), edge('done', 'end'), edge('retry', 'end'), edge('invalid', 'end')],
    },
    notes: {
      correct: 'correct 是本次表现数据。此处先约定输入整数；还可以在自己的流程中增加整数检查。',
      lower: '先排除负数，避免把错误输入当作学习表现。',
      upper: '超过总题数也不合理；两个范围检查都通过，才进入学习反馈。',
      goal: '8 是这次示例的练习目标。迁移到数学项目时，应使用自己需求中确定的标准。',
      done: '反馈不仅给结论，还提出下一步可以做什么。',
      retry: '指出下一步的学习动作，不用负面标签评价学生。',
    },
    transfer: ['把听写答对个数换成数学练习成绩或正确题数，同时调整有效范围。', '先做两种反馈，再按需求增加档位；测试恰好达标和差一点达标。'],
    cases: [
      { label: '7：未达目标', inputs: { correct: '7' }, outputs: ['答对 7 个，先复习写错的单词，再试一次。'] },
      { label: '8：刚好达标', inputs: { correct: '8' }, outputs: ['答对 8 个，达到本轮目标，试着用这些单词造句吧。'] },
      { label: '10：全部答对', inputs: { correct: '10' }, outputs: ['答对 10 个，达到本轮目标，试着用这些单词造句吧。'] },
      { label: '0：尚未答对', inputs: { correct: '0' }, outputs: ['答对 0 个，先复习写错的单词，再试一次。'] },
      { label: '−1：输入有误', inputs: { correct: '-1' }, outputs: ['请填写 0 到 10 之间的答对个数。'] },
      { label: '11：超过总数', inputs: { correct: '11' }, outputs: ['请填写 0 到 10 之间的答对个数。'] },
    ],
  },
  {
    id: 'loan-reminder', title: '实验器材归还提醒', structure: '剩余天数 → 区间判断 → 到期提醒',
    description: '和图书借阅一样，器材借用也有归还期限。示例约定：负数表示超期，0 到 3 天提醒归还，超过 3 天正常使用。',
    graph: {
      nodes: [
        node('start', 'start', '开始', 0, 100),
        node('days', 'input', '输入剩余天数', 190, 100, { label: '距离器材归还还有几天？', varName: 'days', varType: 'number', defaultValue: '3' }),
        node('overdue', 'condition', '已经超期了吗？', 380, 100, { left: 'days', operator: '<', right: '0' }),
        node('soon', 'condition', '剩余不超过 3 天？', 580, 210, { left: 'days', operator: '<=', right: '3' }),
        node('late', 'output', '超期提醒', 790, 0, { template: '器材已超期，请尽快归还并联系管理员。' }),
        node('remind', 'output', '到期提醒', 790, 135, { template: '剩余 {days} 天，请安排归还；0 天表示今天到期。' }),
        node('normal', 'output', '正常使用', 790, 275, { template: '剩余 {days} 天，可继续使用，请按期归还。' }),
        node('end', 'end', '结束', 1000, 135),
      ],
      edges: [edge('start', 'days'), edge('days', 'overdue'), edge('overdue', 'late', 'true'), edge('overdue', 'soon', 'false'), edge('soon', 'remind', 'true'), edge('soon', 'normal', 'false'), edge('late', 'end'), edge('remind', 'end'), edge('normal', 'end')],
    },
    notes: {
      days: '输入的是已经算好的剩余天数，负数有实际含义，不应直接视为错误。',
      overdue: '先判断 days < 0，把超期情况单独处理。0 不属于超期。',
      soon: '到这里已经知道 days >= 0，再判断 <= 3，得到 0 到 3 天这个区间。',
      remind: '说明 0 天的含义，避免使用者把今天到期误解为已经超期。',
    },
    transfer: ['把器材换成图书，沿用“剩余天数 → 区间 → 提醒”的数据关系。', '自行决定提前几天提醒，并用 −1、0、提醒阈值、阈值加 1 验证所有边界。'],
    cases: [
      { label: '−1：已超期', inputs: { days: '-1' }, outputs: ['器材已超期，请尽快归还并联系管理员。'] },
      { label: '0：今天到期', inputs: { days: '0' }, outputs: ['剩余 0 天，请安排归还；0 天表示今天到期。'] },
      { label: '3：提醒边界', inputs: { days: '3' }, outputs: ['剩余 3 天，请安排归还；0 天表示今天到期。'] },
      { label: '4：正常使用', inputs: { days: '4' }, outputs: ['剩余 4 天，可继续使用，请按期归还。'] },
    ],
  },
  {
    id: 'measurement-calculation', title: '体测数据换算与计算', structure: '校验输入 → 单位换算 → 分步计算',
    description: '先搭出体测项目的计算部分：把厘米换成米，再把“体重 ÷ 身高 ÷ 身高”拆成两个运算节点。示例只演示计算，不做健康分档。',
    graph: {
      nodes: [
        node('start', 'start', '开始', 0, 100),
        node('height', 'input', '输入身高', 190, 100, { label: '身高（厘米）', varName: 'heightCm', varType: 'number', defaultValue: '160' }),
        node('weight', 'input', '输入体重', 380, 100, { label: '体重（千克）', varName: 'weightKg', varType: 'number', defaultValue: '48' }),
        node('heightValid', 'condition', '身高大于 0？', 570, 100, { left: 'heightCm', operator: '>', right: '0' }),
        node('weightValid', 'condition', '体重大于 0？', 760, 0, { left: 'weightKg', operator: '>', right: '0' }),
        node('meters', 'arithmetic', '厘米换成米', 950, 0, { left: 'heightCm', operator: '/', right: '100', resultVar: 'heightM' }),
        node('ratio', 'arithmetic', '体重除以身高', 950, 130, { left: 'weightKg', operator: '/', right: 'heightM', resultVar: 'ratio' }),
        node('bmi', 'arithmetic', '再除以身高', 760, 130, { left: 'ratio', operator: '/', right: 'heightM', resultVar: 'bmi' }),
        node('message', 'output', '显示计算结果', 760, 270, { template: '换算身高：{heightM} 米；BMI 计算值：{bmi}。' }),
        node('invalid', 'output', '检查测量数据', 570, 270, { template: '身高和体重都应大于 0，请检查测量数据。' }),
        node('end', 'end', '结束', 1140, 270),
      ],
      edges: [edge('start', 'height'), edge('height', 'weight'), edge('weight', 'heightValid'), edge('heightValid', 'weightValid', 'true'), edge('heightValid', 'invalid', 'false'), edge('weightValid', 'meters', 'true'), edge('weightValid', 'invalid', 'false'), edge('meters', 'ratio'), edge('ratio', 'bmi'), edge('bmi', 'message'), edge('message', 'end'), edge('invalid', 'end')],
    },
    notes: {
      heightValid: '身高为 0 会让后续除法失败，计算之前就要检查。',
      weightValid: '本例只做正数检查；可以继续考虑输入单位写错、数值明显不合理的情况。',
      meters: 'heightCm / 100 得到 heightM，后续公式统一使用米。',
      ratio: '一个运算节点做一次运算，中间结果 ratio 留给下一节点使用。',
      bmi: 'ratio 再除以 heightM，才完成公式中的第二次除法。',
      message: '这里仅输出计算值。健康分档应另行确定适用标准，再接入判断节点。',
    },
    transfer: ['先验证单位和运算顺序，再添加分档判断，不要把厘米直接代入公式。', '学生健康分档应依据教师确认的适龄标准；先把所需条件和区间写入需求，再实现判断。'],
    cases: [
      { label: '160 cm / 48 kg', inputs: { height: '160', weight: '48' }, outputs: ['换算身高：1.6 米；BMI 计算值：18.75。'] },
      { label: '150 cm / 45 kg', inputs: { height: '150', weight: '45' }, outputs: ['换算身高：1.5 米；BMI 计算值：20。'] },
      { label: '身高为 0', inputs: { height: '0', weight: '48' }, outputs: ['身高和体重都应大于 0，请检查测量数据。'] },
      { label: '体重为负数', inputs: { height: '160', weight: '-1' }, outputs: ['身高和体重都应大于 0，请检查测量数据。'] },
    ],
  },
  {
    id: 'code-verification', title: '社团活动口令核对', structure: '预设值 → 输入值 → 相等比较',
    description: '社团老师预设一个数字口令，学生输入后得到“匹配”或“不匹配”的提示。用这个小场景学习如何核对两个值。',
    graph: {
      nodes: [
        node('start', 'start', '开始', 0, 100),
        node('preset', 'variable', '设置活动口令', 190, 100, { varName: 'expectedCode', value: '2468' }),
        node('code', 'input', '输入本次口令', 380, 100, { label: '活动数字口令', varName: 'enteredCode', varType: 'number', defaultValue: '2468' }),
        node('match', 'condition', '两个口令相同吗？', 570, 100, { left: 'enteredCode', operator: '==', right: 'expectedCode' }),
        node('pass', 'output', '匹配提示', 780, 20, { template: '口令匹配，请向活动老师签到。' }),
        node('fail', 'output', '不匹配提示', 780, 190, { template: '口令不匹配，请联系活动老师核实。' }),
        node('end', 'end', '结束', 990, 100),
      ],
      edges: [edge('start', 'preset'), edge('preset', 'code'), edge('code', 'match'), edge('match', 'pass', 'true'), edge('match', 'fail', 'false'), edge('pass', 'end'), edge('fail', 'end')],
    },
    notes: {
      preset: '预设值与本次输入分别保存；不能让输入节点覆盖 expectedCode。',
      code: '本例按数值比较，因此 02468 和 2468 会被视为相同；它不是保留前导零的文本口令。',
      match: '右侧填 expectedCode，读取预设变量；不要再次填写 enteredCode，否则永远与自己相等。',
      pass: '匹配后也保留向老师签到的动作。',
      fail: '给出明确的后续处理方式；两个分支都连接结束。',
    },
    transfer: ['迁移到接送项目时，分别保存预设暗号和本次输入，再比较这两个变量。', '验证匹配与不匹配两条路径，并在自己的产品中设计教师核实环节。'],
    cases: [
      { label: '2468：匹配', inputs: { code: '2468' }, outputs: ['口令匹配，请向活动老师签到。'] },
      { label: '2469：不匹配', inputs: { code: '2469' }, outputs: ['口令不匹配，请联系活动老师核实。'] },
      { label: '02468：同一数值', inputs: { code: '02468' }, outputs: ['口令匹配，请向活动老师签到。'] },
    ],
  },
];

type ExampleTask = Pick<TaskInfo, 'title' | 'scene' | 'requirements' | 'problem' | 'recommendedFeatures' | 'approvedExample'>;
export interface ProjectExampleMatch {
  example: WorkflowExample;
  reason: string;
  kind: 'reviewed' | 'related' | 'foundation';
}

const PROJECT_RULES = [
  { id: 'learning-feedback', pattern: /数学|听写|答题|练习成绩|正确题数/, reason: '都需要读取学习表现、判断是否达到目标，再给出下一步学习建议。' },
  { id: 'loan-reminder', pattern: /借阅|图书角|器材归还|借用|超期/, reason: '都围绕剩余天数划分区间，重点看超期、今天到期与提前提醒的边界。' },
  { id: 'measurement-calculation', pattern: /体质|体测|身高|体重|\bBMI\b/i, reason: '直接对应身高体重输入、单位换算与分步计算；先跑通计算，再扩展分档。' },
  { id: 'code-verification', pattern: /接送|核验|口令|暗号/, reason: '都需要保存预设值，将本次输入与它比较，并为两种结果设计提示。' },
];

/** Prefer the task's subject over incidental words in its detailed requirements. No database IDs required. */
export function getProjectExample(task: ExampleTask): ProjectExampleMatch {
  if (task.approvedExample) return { example: task.approvedExample.example, kind: 'reviewed', reason: '此示例由 AI 根据本项目生成，经教师审核后发布。请结合节点说明和试运行理解，再迁移到自己的产品。' };
  const subject = `${task.title} ${task.scene}`;
  const details = `${task.problem} ${task.requirements} ${task.recommendedFeatures.join(' ')}`;
  const rule = PROJECT_RULES.find((item) => item.pattern.test(subject)) ?? PROJECT_RULES.find((item) => item.pattern.test(details));
  if (rule) {
    const example = PROJECT_EXAMPLES.find((item) => item.id === rule.id)!;
    return { example, reason: rule.reason, kind: 'related' };
  }
  const text = `${subject} ${details}`;
  const id = /区间|分档|多分支|多个等级/.test(text) ? 'reading-progress'
    : /计算|换算|乘法|总计|平均|用时/.test(text) ? 'practice-time'
    : /判断|阈值|达标|提醒|比较/.test(text) ? 'focus-break' : 'check-in';
  return { example: WORKFLOW_EXAMPLES.find((item) => item.id === id)!, kind: 'foundation',
    reason: '根据任务描述匹配的基础结构示例。对照本项目的输入、处理规则和输出，替换示例中的数据与提示语。' };
}
