import type { WFEdge, WFGraph, WFNode } from './engine';

export interface ExampleCase {
  label: string;
  inputs: Record<string, string>;
  outputs: string[];
}

export interface WorkflowExample {
  id: string;
  title: string;
  structure: string;
  description: string;
  graph: WFGraph;
  notes: Record<string, string>;
  transfer: string[];
  cases: ExampleCase[];
}

function node(id: string, type: string, name: string, x: number, y: number, config: WFNode['data']['config'] = {}): WFNode {
  return { id, type, position: { x, y }, data: { name, config } };
}

function edge(source: string, target: string, sourceHandle = 'out'): WFEdge {
  return { id: `${source}-${sourceHandle}-${target}`, source, target, sourceHandle };
}

export const WORKFLOW_EXAMPLES: WorkflowExample[] = [
  {
    id: 'check-in', title: '阅读打卡', structure: '输入 → 输出',
    description: '输入今天阅读的页数，把这条信息放进一条打卡反馈里。先用最少的节点跑通一次。',
    graph: {
      nodes: [
        node('start', 'start', '开始', 0, 60),
        node('pages', 'input', '输入阅读页数', 210, 60, { label: '今天读了多少页？', varName: 'pages', varType: 'number', defaultValue: '12' }),
        node('message', 'output', '显示打卡记录', 420, 60, { template: '今天读了 {pages} 页，已记录。' }),
        node('end', 'end', '结束', 630, 60),
      ],
      edges: [edge('start', 'pages'), edge('pages', 'message'), edge('message', 'end')],
    },
    notes: {
      start: '先放一个「开始」，从它右侧的连接点连到输入节点左侧。',
      pages: '把输入保存在 pages 中。变量名是后面引用这条信息的名字，不是展示给使用者的提示语。',
      message: '在输出内容里写 {pages}，运行时会替换成实际页数。花括号和变量名都要对应。',
      end: '输出后也要接到「结束」，一次交互才完整。',
    },
    transfer: ['你的产品最先需要收集哪一条信息？', '先把这条信息原样输出，确认变量传递成功，再增加判断。'],
    cases: [
      { label: '读了 12 页', inputs: { pages: '12' }, outputs: ['今天读了 12 页，已记录。'] },
      { label: '今天还没读', inputs: { pages: '0' }, outputs: ['今天读了 0 页，已记录。'] },
    ],
  },
  {
    id: 'focus-break', title: '专注休息提醒', structure: '条件判断 · 两种反馈',
    description: '这是练习用的自定规则：专注满 25 分钟就提醒休息，否则提示继续。观察临界值走哪条分支。',
    graph: {
      nodes: [
        node('start', 'start', '开始', 0, 100),
        node('minutes', 'input', '输入专注时长', 190, 100, { label: '已专注多少分钟？', varName: 'minutes', varType: 'number', defaultValue: '25' }),
        node('check', 'condition', '满 25 分钟了吗？', 380, 100, { left: 'minutes', operator: '>=', right: '25' }),
        node('rest', 'output', '提醒休息', 590, 20, { template: '已专注 {minutes} 分钟，休息一下吧。' }),
        node('continue', 'output', '提示继续', 590, 190, { template: '已专注 {minutes} 分钟，继续完成这一轮。' }),
        node('end', 'end', '结束', 800, 100),
      ],
      edges: [edge('start', 'minutes'), edge('minutes', 'check'), edge('check', 'rest', 'true'), edge('check', 'continue', 'false'), edge('rest', 'end'), edge('continue', 'end')],
    },
    notes: {
      minutes: '时长要选 number。后续判断填写变量名 minutes，才能读到输入的值。',
      check: '判断内容填 minutes，比较方式选 >=，比较对象填 25。「真」连休息，「假」连继续；两个出口都要接。',
      rest: '25 也满足 >= 25，所以正好 25 分钟会显示这条反馈。',
      continue: '未满 25 分钟走这个分支。它和休息分支都可以连到同一个结束节点。',
    },
    transfer: ['把 minutes 换成你产品需要判断的数据，阈值由你的需求决定。', '至少试一次小于、等于、大于阈值的输入，检查反馈是否符合你的规则。'],
    cases: [
      { label: '24：未满', inputs: { minutes: '24' }, outputs: ['已专注 24 分钟，继续完成这一轮。'] },
      { label: '25：刚好', inputs: { minutes: '25' }, outputs: ['已专注 25 分钟，休息一下吧。'] },
      { label: '26：超过', inputs: { minutes: '26' }, outputs: ['已专注 26 分钟，休息一下吧。'] },
    ],
  },
  {
    id: 'practice-time', title: '练习用时估算', structure: '输入 → 运算 → 输出',
    description: '输入题数和预计每题用时，用一次乘法算出预计总用时。学习如何保存并引用中间结果。',
    graph: {
      nodes: [
        node('start', 'start', '开始', 0, 20),
        node('count', 'input', '输入题数', 190, 20, { label: '准备练习几道题？', varName: 'count', varType: 'number', defaultValue: '6' }),
        node('perQuestion', 'input', '输入每题用时', 380, 20, { label: '预计每题几分钟？', varName: 'perQuestion', varType: 'number', defaultValue: '3' }),
        node('total', 'arithmetic', '计算总用时', 380, 170, { left: 'count', operator: '*', right: 'perQuestion', resultVar: 'total' }),
        node('message', 'output', '显示预计用时', 570, 170, { template: '这次练习预计需要 {total} 分钟。' }),
        node('end', 'end', '结束', 760, 170),
      ],
      edges: [edge('start', 'count'), edge('count', 'perQuestion'), edge('perQuestion', 'total'), edge('total', 'message'), edge('message', 'end')],
    },
    notes: {
      count: '题数保存为 count，每题用时保存为 perQuestion。两条输入需要不同的变量名。',
      perQuestion: '两条输入都放在运算前，否则运算时可能还没有拿到数据。',
      total: '左操作数填 count，运算符选 *，右操作数填 perQuestion，结果变量填 total。操作数可引用变量。',
      message: '输出引用的是运算结果 {total}，而不是其中某一条输入。',
    },
    transfer: ['先把你的计算公式写成一句话，再拆成一次一次的运算。', '多步计算时，为中间结果取清楚的变量名，让下一个运算节点引用它。'],
    cases: [
      { label: '6 题 × 3 分钟', inputs: { count: '6', perQuestion: '3' }, outputs: ['这次练习预计需要 18 分钟。'] },
      { label: '4 题 × 2.5 分钟', inputs: { count: '4', perQuestion: '2.5' }, outputs: ['这次练习预计需要 10 分钟。'] },
      { label: '0 题', inputs: { count: '0', perQuestion: '3' }, outputs: ['这次练习预计需要 0 分钟。'] },
    ],
  },
  {
    id: 'reading-progress', title: '阅读进度反馈', structure: '连续判断 · 三种反馈',
    description: '以自定的 10 页、20 页为分界，把阅读量分成三个区间。先判断较高目标，再处理剩下的情况。',
    graph: {
      nodes: [
        node('start', 'start', '开始', 0, 100),
        node('pages', 'input', '输入阅读页数', 190, 100, { label: '今天读了多少页？', varName: 'pages', varType: 'number', defaultValue: '15' }),
        node('high', 'condition', '达到 20 页了吗？', 380, 100, { left: 'pages', operator: '>=', right: '20' }),
        node('middle', 'condition', '达到 10 页了吗？', 580, 210, { left: 'pages', operator: '>=', right: '10' }),
        node('done', 'output', '完成目标', 790, 0, { template: '已读 {pages} 页，完成今天的阅读目标。' }),
        node('steady', 'output', '进展顺利', 790, 135, { template: '已读 {pages} 页，进展顺利。' }),
        node('begin', 'output', '继续起步', 790, 275, { template: '已读 {pages} 页，先完成一个小目标。' }),
        node('end', 'end', '结束', 1000, 135),
      ],
      edges: [edge('start', 'pages'), edge('pages', 'high'), edge('high', 'done', 'true'), edge('high', 'middle', 'false'), edge('middle', 'steady', 'true'), edge('middle', 'begin', 'false'), edge('done', 'end'), edge('steady', 'end'), edge('begin', 'end')],
    },
    notes: {
      high: '先看 pages >= 20。假分支连到第二个判断，而不是直接结束。',
      middle: '能走到这里，已经说明 pages < 20。再判断 >= 10，就得到 10 ≤ pages < 20 的区间。',
      done: '20 及以上只进入这一支，不会继续走后面的判断。',
      steady: '10 属于这一支，19 也属于这一支，20 不属于。',
      begin: '两个判断都为假，才进入不足 10 页的分支。三个输出最终都接结束。',
    },
    transfer: ['先列出你产品的全部区间，明确每个边界属于哪一档。', '沿着上一判断的假分支继续判断，可把三个或更多区间逐步区分开。'],
    cases: [
      { label: '9 页', inputs: { pages: '9' }, outputs: ['已读 9 页，先完成一个小目标。'] },
      { label: '10 页', inputs: { pages: '10' }, outputs: ['已读 10 页，进展顺利。'] },
      { label: '19 页', inputs: { pages: '19' }, outputs: ['已读 19 页，进展顺利。'] },
      { label: '20 页', inputs: { pages: '20' }, outputs: ['已读 20 页，完成今天的阅读目标。'] },
      { label: '21 页', inputs: { pages: '21' }, outputs: ['已读 21 页，完成今天的阅读目标。'] },
    ],
  },
];
