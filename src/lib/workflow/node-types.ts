export interface NodeHandleDef {
  id: string;
  label: string;
}

export interface NodeConfigField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'template' | 'cases';
  options?: string[];
  placeholder?: string;
  required?: boolean;
  help?: string;
}

export interface NodeTypeDef {
  type: string;
  name: string;
  category: 'basic' | 'data' | 'compute' | 'select' | 'loop' | 'extend';
  description: string;
  knowledgeHint: string;
  handles: NodeHandleDef[];
  configFields: NodeConfigField[];
  defaultConfig: Record<string, string | string[]>;
}

export const NODE_CATEGORY_NAMES: Record<NodeTypeDef['category'], string> = {
  basic: '基础流程',
  data: '数据与交互',
  compute: '运算',
  select: '选择结构',
  loop: '循环结构',
  extend: '后续扩展',
};

export const NODE_TYPE_DEFS: NodeTypeDef[] = [
  {
    type: 'start',
    name: '开始',
    category: 'basic',
    description: '任务流的起点，每个产品流程从这里开始执行。',
    knowledgeHint: '算法需要有明确的起点，任务流会从这个节点开始执行。',
    handles: [{ id: 'out', label: '下一步' }],
    configFields: [],
    defaultConfig: {},
  },
  {
    type: 'end',
    name: '结束',
    category: 'basic',
    description: '任务流的终点，表示产品的一次完整交互到此结束。',
    knowledgeHint: '算法应当在有限步骤内结束，这个节点表示一次完整流程执行完毕。',
    handles: [],
    configFields: [],
    defaultConfig: {},
  },
  {
    type: 'input',
    name: '信息输入',
    category: 'data',
    description: '向产品输入一条信息，例如学生的成绩或答题次数。',
    knowledgeHint: '对应程序中的信息输入与变量接收。',
    handles: [{ id: 'out', label: '下一步' }],
    configFields: [
      { key: 'label', label: '输入提示语', type: 'text', placeholder: '请输入本次练习成绩', required: true },
      { key: 'varName', label: '变量名', type: 'text', placeholder: 'score', required: true, help: '给这条信息起一个变量名，后面的节点用它来引用' },
      { key: 'varType', label: '数据类型', type: 'select', options: ['number', 'text'], required: true },
      { key: 'defaultValue', label: '默认值（测试用）', type: 'text', placeholder: '85' },
    ],
    defaultConfig: { varType: 'number' },
  },
  {
    type: 'output',
    name: '结果输出',
    category: 'data',
    description: '向使用者展示一条结果，支持用 {变量名} 嵌入变量的值。',
    knowledgeHint: '对应程序中的结果输出，可以把变量值嵌入反馈文本。',
    handles: [{ id: 'out', label: '下一步' }],
    configFields: [
      { key: 'template', label: '输出内容', type: 'template', placeholder: '学习达标，继续保持！本次成绩：{score}', required: true, help: '用 {变量名} 引用前面节点设置的变量' },
    ],
    defaultConfig: {},
  },
  {
    type: 'variable',
    name: '变量设置',
    category: 'data',
    description: '设置或修改一个变量的值，值可以直接填写，也可以引用已有变量。',
    knowledgeHint: '对应变量赋值，用一个名称保存或更新数据。',
    handles: [{ id: 'out', label: '下一步' }],
    configFields: [
      { key: 'varName', label: '变量名', type: 'text', placeholder: 'passLine', required: true },
      { key: 'value', label: '值', type: 'text', placeholder: '60', required: true, help: '可以填数字、文字，或已有变量名' },
    ],
    defaultConfig: {},
  },
  {
    type: 'arithmetic',
    name: '算术运算',
    category: 'compute',
    description: '对两个数做加减乘除或取余运算，结果存入变量。',
    knowledgeHint: '对应加、减、乘、除和取余等算术表达式。',
    handles: [{ id: 'out', label: '下一步' }],
    configFields: [
      { key: 'left', label: '左操作数', type: 'text', placeholder: 'score', required: true },
      { key: 'operator', label: '运算符', type: 'select', options: ['+', '-', '*', '/', '%'], required: true },
      { key: 'right', label: '右操作数', type: 'text', placeholder: '60', required: true },
      { key: 'resultVar', label: '结果存入变量', type: 'text', placeholder: 'result', required: true },
    ],
    defaultConfig: { operator: '+' },
  },
  {
    type: 'compare',
    name: '比较运算',
    category: 'compute',
    description: '比较两个值的大小或是否相等，得到「真/假」结果。',
    knowledgeHint: '对应大小与相等关系的比较，结果为真或假。',
    handles: [{ id: 'out', label: '下一步' }],
    configFields: [
      { key: 'left', label: '左操作数', type: 'text', placeholder: 'score', required: true },
      { key: 'operator', label: '比较方式', type: 'select', options: ['>', '<', '>=', '<=', '==', '!='], required: true },
      { key: 'right', label: '右操作数', type: 'text', placeholder: '60', required: true },
      { key: 'resultVar', label: '结果存入变量', type: 'text', placeholder: 'isPass', required: true },
    ],
    defaultConfig: { operator: '>=' },
  },
  {
    type: 'logic',
    name: '逻辑运算',
    category: 'compute',
    description: '对多个「真/假」条件做与、或、非组合判断。',
    knowledgeHint: '对应逻辑与、逻辑或和逻辑非，用来组合多个判断结果。',
    handles: [{ id: 'out', label: '下一步' }],
    configFields: [
      { key: 'left', label: '条件一', type: 'text', placeholder: 'isPass', required: true },
      { key: 'operator', label: '逻辑关系', type: 'select', options: ['and', 'or', 'not'], required: true },
      { key: 'right', label: '条件二（not 时留空）', type: 'text', placeholder: 'isGood' },
      { key: 'resultVar', label: '结果存入变量', type: 'text', placeholder: 'canPraise', required: true },
    ],
    defaultConfig: { operator: 'and' },
  },
  {
    type: 'condition',
    name: '条件判断',
    category: 'select',
    description: '根据条件真假走向不同分支，是教育产品实现「不同情况不同反馈」的关键。',
    knowledgeHint: '对应 if-else 双分支结构，让不同情况走向不同处理。',
    handles: [
      { id: 'true', label: '真' },
      { id: 'false', label: '假' },
    ],
    configFields: [
      { key: 'left', label: '判断内容', type: 'text', placeholder: 'score', required: true },
      { key: 'operator', label: '比较方式', type: 'select', options: ['>', '<', '>=', '<=', '==', '!='], required: true },
      { key: 'right', label: '比较对象', type: 'text', placeholder: '60', required: true },
    ],
    defaultConfig: { operator: '>=' },
  },
  {
    type: 'switch',
    name: '多分支选择',
    category: 'select',
    description: '根据变量取值匹配不同情况，每种情况走不同分支。',
    knowledgeHint: '对应 switch 多分支结构，根据不同取值选择处理路径。',
    handles: [],
    configFields: [
      { key: 'varName', label: '判断变量', type: 'text', placeholder: 'grade', required: true },
      { key: 'cases', label: '分支情况', type: 'cases', placeholder: '优秀 / 良好 / 需努力', required: true, help: '每个情况生成一个出口，值与变量的值匹配时走该出口' },
    ],
    defaultConfig: { cases: ['优秀', '良好', '需努力'] },
  },
  {
    type: 'while_loop',
    name: '条件循环',
    category: 'loop',
    description: '当条件成立时重复执行循环体，条件不成立时退出。',
    knowledgeHint: '对应 while 循环，只要条件成立就重复执行循环体。',
    handles: [
      { id: 'loop', label: '循环体' },
      { id: 'exit', label: '退出循环' },
    ],
    configFields: [
      { key: 'left', label: '判断内容', type: 'text', placeholder: 'count', required: true },
      { key: 'operator', label: '继续条件', type: 'select', options: ['>', '<', '>=', '<=', '==', '!='], required: true },
      { key: 'right', label: '比较对象', type: 'text', placeholder: '0', required: true },
    ],
    defaultConfig: { operator: '>' },
  },
  {
    type: 'for_loop',
    name: '计数循环',
    category: 'loop',
    description: '让变量从起点数到终点，每轮加一个步长，重复执行循环体。',
    knowledgeHint: '对应 for 计数循环，按起点、终点和步长重复处理。',
    handles: [
      { id: 'loop', label: '循环体' },
      { id: 'exit', label: '退出循环' },
    ],
    configFields: [
      { key: 'varName', label: '计数变量', type: 'text', placeholder: 'i', required: true },
      { key: 'from', label: '起点', type: 'text', placeholder: '1', required: true },
      { key: 'to', label: '终点（含）', type: 'text', placeholder: '10', required: true },
      { key: 'step', label: '步长', type: 'text', placeholder: '1' },
    ],
    defaultConfig: { step: '1' },
  },
  {
    type: 'array',
    name: '数组数据处理',
    category: 'extend',
    description: '把一组同类数据（如全班成绩）作为整体，求总和、平均、最高、最低或数量。',
    knowledgeHint: '对应一组同类数据的批量统计处理。',
    handles: [{ id: 'out', label: '下一步' }],
    configFields: [
      { key: 'sourceVar', label: '数据来源变量', type: 'text', placeholder: 'scores', required: true, help: '输入一串用逗号分隔的数字存入变量即可使用' },
      { key: 'operation', label: '统计方式', type: 'select', options: ['求和', '平均', '最大', '最小', '计数'], required: true },
      { key: 'resultVar', label: '结果存入变量', type: 'text', placeholder: 'avgScore', required: true },
    ],
    defaultConfig: { operation: '平均' },
  },
];

export const NODE_TYPE_MAP: Record<string, NodeTypeDef> = Object.fromEntries(
  NODE_TYPE_DEFS.map((d) => [d.type, d]),
);

export function getNodeType(type: string): NodeTypeDef | undefined {
  return NODE_TYPE_MAP[type];
}
