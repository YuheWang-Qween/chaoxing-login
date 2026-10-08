export interface SeedChapter {
  chapterNo: number;
  title: string;
  description: string;
  isUnlocked: boolean;
}

export interface SeedKnowledgePoint {
  code: string;
  chapterNo: number;
  title: string;
  concept: string;
  plainExplanation: string;
  thinkingSkill: string;
  eduCase: string;
  nodeType: string | null;
}

export interface SeedExercise {
  chapterNo: number;
  knowledgeCode: string;
  type: 'concept' | 'reading';
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export const TEXTBOOK = {
  title: 'C程序设计（第五版）',
  author: '谭浩强',
  publisher: '清华大学出版社',
  isbn: '978-7-302-48144-7',
  edition: '第5版',
};

export const SEED_CHAPTERS: SeedChapter[] = [
  {
    chapterNo: 1,
    title: '程序设计和C语言',
    description: '认识程序、程序设计语言的基本概念，了解C语言的用途与基本结构。',
    isUnlocked: true,
  },
  {
    chapterNo: 2,
    title: '算法——程序的灵魂',
    description: '理解算法的概念与特性，学会用流程图描述解决问题的步骤。',
    isUnlocked: true,
  },
  {
    chapterNo: 3,
    title: '最简单的C程序设计——顺序程序设计',
    description: '掌握变量、数据类型、输入输出与运算符，能设计顺序执行的程序逻辑。',
    isUnlocked: true,
  },
  {
    chapterNo: 4,
    title: '选择结构程序设计',
    description: '掌握 if 与 switch 选择结构，让程序根据条件走不同的路径。',
    isUnlocked: true,
  },
  {
    chapterNo: 5,
    title: '循环结构程序设计',
    description: '掌握 while 与 for 循环结构，让程序重复执行特定步骤。',
    isUnlocked: false,
  },
  {
    chapterNo: 6,
    title: '数组',
    description: '掌握数组的定义与使用，能对一批同类数据进行统一处理。',
    isUnlocked: false,
  },
];

export const SEED_KNOWLEDGE_POINTS: SeedKnowledgePoint[] = [
  {
    code: 'ch1-program',
    chapterNo: 1,
    title: '程序与程序设计语言',
    concept: '程序是一组让计算机完成特定任务的指令序列；程序设计语言是人与计算机交流的工具。',
    plainExplanation: '就像菜谱告诉厨师按什么顺序做菜一样，程序告诉计算机按什么顺序处理数据。教育产品里的每一次自动反馈，背后都是一段程序在按步骤工作。',
    thinkingSkill: '抽象：把现实需求转化为可执行步骤',
    eduCase: '课堂自动点名工具：按学号顺序逐一显示学生名单，本质就是一段顺序执行的程序。',
    nodeType: null,
  },
  {
    code: 'ch2-algorithm',
    chapterNo: 2,
    title: '算法的概念与特性',
    concept: '算法是解决一类问题的明确、有限的操作步骤，具有有穷性、确定性、可行性、输入和输出五个特性。',
    plainExplanation: '算法就是「先做什么、再做什么」的完整计划。它必须在有限步内结束（有穷性），每一步都要明确无歧义（确定性）。你搭的教育产品任务流，就是一个算法。',
    thinkingSkill: '问题分解：把大目标拆成有序的小步骤',
    eduCase: '设计「课堂答题反馈工具」时，先列出步骤：读成绩→判断达标→给出反馈，这一步就是设计算法。',
    nodeType: null,
  },
  {
    code: 'ch2-flowchart',
    chapterNo: 2,
    title: '算法的流程图表示',
    concept: '流程图用开始/结束框、处理框、判断框、流程线等图形符号直观表示算法。',
    plainExplanation: '本平台的任务流画布就是一张可执行的流程图：开始/结束节点对应起止框，各功能节点对应处理框，条件判断节点对应判断框。',
    thinkingSkill: '抽象建模：用图形语言表达逻辑',
    eduCase: '画出自习提醒工具的流程图：开始→读学习时长→判断是否满30分钟→输出提醒。',
    nodeType: null,
  },
  {
    code: 'ch3-variable',
    chapterNo: 3,
    title: '变量与数据类型',
    concept: '变量是内存中带名字的存储单元；数据类型（如 int 整型、char 字符型）决定了数据的形式与占用的空间。',
    plainExplanation: '变量就像贴了标签的盒子：标签是变量名（如 score），盒子里装的是值（如 85）。数字类型装成绩，文字类型装评语。',
    thinkingSkill: '抽象建模：识别需要记住的信息',
    eduCase: '成绩反馈工具中，「本次成绩」「达标线」都是需要用变量记住的信息。',
    nodeType: 'variable',
  },
  {
    code: 'ch3-io',
    chapterNo: 3,
    title: '数据的输入输出',
    concept: '程序通过输入函数（scanf）获取外部数据，通过输出函数（printf）展示结果。',
    plainExplanation: '输入输出是产品和用户的对话窗口：用户把成绩「告诉」产品（输入），产品把反馈「告诉」用户（输出）。',
    thinkingSkill: '交互设计：确定产品需要哪些输入、给出哪些输出',
    eduCase: '数学学习反馈助手：输入本次练习成绩，输出对应的反馈语。',
    nodeType: 'input',
  },
  {
    code: 'ch3-operator',
    chapterNo: 3,
    title: '运算符与表达式',
    concept: '算术运算符（+ - * / %）完成数值计算，关系运算符（> < >= <= == !=）比较大小，逻辑运算符（&& || !）组合条件。',
    plainExplanation: '运算是产品的「思考」过程：算平均分用算术运算，判断是否达标用比较运算，同时满足多个条件用逻辑运算。',
    thinkingSkill: '逻辑推理：把业务规则写成可运算的式子',
    eduCase: '练习统计工具：正确率 = 答对题数 ÷ 总题数 × 100，再用正确率 ≥ 60 判断是否通过。',
    nodeType: 'arithmetic',
  },
  {
    code: 'ch4-if',
    chapterNo: 4,
    title: 'if 选择结构',
    concept: 'if-else 结构根据条件的真假，从两条路径中选择一条执行。',
    plainExplanation: '选择结构让产品「会看情况办事」：成绩达标走一条路，不达标走另一条路，分别给出不同反馈。',
    thinkingSkill: '算法设计：用分支覆盖不同情况',
    eduCase: '课堂反馈工具：如果成绩 ≥ 60，输出「学习达标」；否则输出「建议继续练习」。',
    nodeType: 'condition',
  },
  {
    code: 'ch4-switch',
    chapterNo: 4,
    title: 'switch 多分支选择',
    concept: 'switch 结构根据表达式的值，从多个 case 中匹配执行对应分支。',
    plainExplanation: '当一个变量有多种可能取值（如成绩等级：优秀/良好/及格），switch 比层层嵌套的 if 更清晰。',
    thinkingSkill: '分类思维：按取值枚举所有情况',
    eduCase: '等级评定工具：根据练习等级输出不同的学习建议。',
    nodeType: 'switch',
  },
  {
    code: 'ch5-while',
    chapterNo: 5,
    title: 'while 循环结构',
    concept: 'while 结构在条件成立时重复执行循环体，条件不成立时退出。',
    plainExplanation: '循环让产品处理「重复的事」：只要还有学生未交作业，就继续逐个检查提醒。',
    thinkingSkill: '算法设计：发现重复模式并设计退出条件',
    eduCase: '背单词打卡工具：只要剩余单词数 > 0，就继续逐个显示单词。',
    nodeType: 'while_loop',
  },
  {
    code: 'ch5-for',
    chapterNo: 5,
    title: 'for 循环结构',
    concept: 'for 结构把「初始化、判断条件、更新」写在一处，适合已知次数的重复。',
    plainExplanation: '当你明确知道要重复几次（如逐个统计全班 40 人），用计数循环最合适。',
    thinkingSkill: '算法设计：用计数器控制重复次数',
    eduCase: '课堂计分工具：从第 1 题循环到第 10 题，累加每题得分。',
    nodeType: 'for_loop',
  },
  {
    code: 'ch6-array',
    chapterNo: 6,
    title: '数组',
    concept: '数组是一批同类型数据的有序集合，用统一的变量名加下标访问每个元素。',
    plainExplanation: '一个变量只能记一个人的成绩，数组能记住全班的成绩，还能整体求和、求平均。',
    thinkingSkill: '抽象建模：把一批同类信息组织成整体',
    eduCase: '班级成绩分析工具：输入全班成绩，自动计算平均分和最高分。',
    nodeType: 'array',
  },
];

export const SEED_EXERCISES: SeedExercise[] = [
  {
    chapterNo: 2,
    knowledgeCode: 'ch2-algorithm',
    type: 'concept',
    question: '「一个算法必须在执行有限步骤后终止」，这体现的是算法的哪个特性？',
    options: ['有穷性', '确定性', '可行性', '输出'],
    answer: '有穷性',
    explanation: '有穷性指算法必须在有限步骤内结束。如果任务流里有一个永远退不出的循环，就违反了有穷性。',
  },
  {
    chapterNo: 2,
    knowledgeCode: 'ch2-algorithm',
    type: 'concept',
    question: '在流程图中，菱形（菱形框）符号通常表示什么？',
    options: ['条件判断', '处理步骤', '程序开始', '输入输出'],
    answer: '条件判断',
    explanation: '菱形框表示判断，它有多个出口；对应任务流画布里的「条件判断」节点，分出真/假两条线。',
  },
  {
    chapterNo: 3,
    knowledgeCode: 'ch3-variable',
    type: 'concept',
    question: '以下哪个是合法的C语言变量名？',
    options: ['score_1', '1score', 'my-score', 'float'],
    answer: 'score_1',
    explanation: '变量名只能由字母、数字、下划线组成，且不能以数字开头，不能用关键字。1score 以数字开头，my-score 含减号，float 是关键字。',
  },
  {
    chapterNo: 3,
    knowledgeCode: 'ch3-variable',
    type: 'concept',
    question: '要存储一名学生的姓名，应选用哪种数据类型的变量？',
    options: ['字符型（文字）', '整型（数字）', '都可以，无区别', '双精度浮点型'],
    answer: '字符型（文字）',
    explanation: '姓名是文字信息，用字符型；成绩等数值才用整型或浮点型。给变量选对类型，是建模的第一步。',
  },
  {
    chapterNo: 3,
    knowledgeCode: 'ch3-operator',
    type: 'reading',
    question: '设 a = 7，b = 2，则表达式 a / b（整数除法）的结果是？',
    options: ['3', '3.5', '4', '2'],
    answer: '3',
    explanation: '两个整数相除结果仍取整数部分（向零取整），7/2=3。若要得到 3.5，需要让至少一个操作数是小数。',
  },
  {
    chapterNo: 3,
    knowledgeCode: 'ch3-operator',
    type: 'reading',
    question: '表达式「age >= 6 && age <= 12」表示什么？',
    options: ['年龄在 6 到 12 之间（含）', '年龄等于 6 或 12', '年龄大于 12', '年龄小于 6'],
    answer: '年龄在 6 到 12 之间（含）',
    explanation: '&& 表示两个条件都要成立。任务流里可以用「比较运算 + 逻辑运算」两个节点组合表达它。',
  },
  {
    chapterNo: 4,
    knowledgeCode: 'ch4-if',
    type: 'reading',
    question: '成绩 score = 59，执行「如果 score >= 60 输出『达标』，否则输出『继续练习』」，会输出什么？',
    options: ['继续练习', '达标', '两个都输出', '什么都不输出'],
    answer: '继续练习',
    explanation: '59 >= 60 为假，走 else 分支。选择结构永远只走其中一条路径，这正是产品「按情况反馈」的原理。',
  },
  {
    chapterNo: 4,
    knowledgeCode: 'ch4-if',
    type: 'concept',
    question: '设计「三档成绩反馈」（优秀/合格/待提高）时，嵌套多个 if 和使用多分支 switch 相比，下列说法正确的是？',
    options: ['按取值分多种情况时 switch 更清晰', 'switch 完全不能实现三档反馈', '嵌套 if 一定更简单', '两者都不能用，必须用循环'],
    answer: '按取值分多种情况时 switch 更清晰',
    explanation: '当一个变量有多种明确取值时，switch 的结构更直观，不容易遗漏情况；复杂的范围判断则常用 if。',
  },
  {
    chapterNo: 5,
    knowledgeCode: 'ch5-for',
    type: 'reading',
    question: '「计数循环：i 从 1 数到 5（含），步长 1」，循环体一共执行几次？',
    options: ['5 次', '4 次', '6 次', '1 次'],
    answer: '5 次',
    explanation: 'i 依次取 1、2、3、4、5，每个值执行一次循环体，共 5 次。设计循环时先想清楚「重复几次」。',
  },
  {
    chapterNo: 5,
    knowledgeCode: 'ch5-while',
    type: 'concept',
    question: '设计 while 循环时，最需要警惕的问题是什么？',
    options: ['循环条件永远为真，导致死循环', '变量名太长', '输出内容太多', '没有开始节点'],
    answer: '循环条件永远为真，导致死循环',
    explanation: '如果循环体内不改变参与判断的变量，条件永远成立，程序停不下来。循环体里必须有让条件趋向不成立的动作。',
  },
  {
    chapterNo: 6,
    knowledgeCode: 'ch6-array',
    type: 'concept',
    question: '要存储全班 40 名学生的成绩，最合适的做法是？',
    options: ['定义一个有 40 个元素的数组', '定义 40 个独立变量', '用一个字符型变量', '没法存储'],
    answer: '定义一个有 40 个元素的数组',
    explanation: '数组用统一的名字管理一批同类数据，配合循环可以逐个处理，比 40 个变量清晰得多。',
  },
  {
    chapterNo: 6,
    knowledgeCode: 'ch6-array',
    type: 'reading',
    question: '「数组数据处理」节点把全班成绩求平均，对应了哪种计算思维？',
    options: ['批量数据的抽象与归纳', '随机猜测', '分支决策', '人工逐一判断'],
    answer: '批量数据的抽象与归纳',
    explanation: '把一批数据当作整体求统计量，是从具体数据中抽象出规律性信息的典型过程。',
  },
];

export const SAMPLE_TASK = {
  title: '设计一款小学数学学习反馈工具',
  scene: '小学数学课堂',
  background:
    '小学数学老师希望在课堂练习后，根据每位学生的答题表现给予适当的学习反馈。全班学生水平不一：有的学生练习全对，有的学生经常出错，老师希望每个学生都能得到适合自己的反馈语，而不是千篇一律的「很好」或「加油」。',
  problem:
    '老师一个人面对全班几十名学生，很难在课堂上针对每个人的练习表现快速给出个性化的反馈。如何设计一个自动化的学习反馈工具，帮助老师即时、恰当地反馈每位学生的学习情况？',
  targetUsers: '小学数学教师与小学生',
  requirements:
    '围绕上述教育问题，自主构想一种课堂学习反馈工具。先独立完成产品构想，再通过与AI导师的多轮讨论完善需求分析，最后用可视化任务流搭建产品原型：能够输入学生的练习信息，自动判断学习情况，并输出有针对性的反馈。',
  recommendedFeatures: [
    '输入学生本次练习的成绩或正确题数',
    '设置判断标准（如达标分数线）',
    '根据不同情况输出不同的反馈语',
    '（扩展）累计多次练习后给出阶段建议',
  ],
  knowledgeScope: ['ch3-variable', 'ch3-io', 'ch3-operator', 'ch4-if'],
  completionCriteria:
    '① 提交了独立完成的初始构想；② 完成需求分析并确认；③ 任务流通过逻辑检查并成功执行；④ 生成的产品预览能真实展示反馈效果；⑤ 提交项目并说明设计思路。',
  rubric: [
    { name: '问题理解', description: '能准确理解教育问题，构想的产品切合课堂真实需求' },
    { name: '逻辑设计', description: '任务流结构完整、判断条件合理、反馈内容有区分度' },
    { name: '知识运用', description: '正确运用变量、输入输出、运算与选择结构等已学知识' },
    { name: '迭代改进', description: '能根据AI提示和执行结果发现问题并主动改进' },
    { name: '自主程度', description: '独立思考为主，AI辅助为辅，原始构想与最终成果对比清晰' },
  ],
  publisherName: '教学示范',
};

export const EXTRA_TASKS = [
  {
    title: '设计一款班级图书角借阅到期提醒工具',
    scene: '班级图书角',
    background:
      '班级图书角有几十本课外书，由图书管理员同学负责登记借阅。学校规定每本书最长借阅四周，超期未还的书会越积越多，其他同学想借也借不到。管理员每次都要翻登记本逐个核对，既慢又容易漏。',
    problem:
      '靠人工翻登记本核对借阅期限费时费力。如何设计一个借阅到期提醒工具：输入某本书的剩余借阅天数，自动判断紧急程度并给出不同的提醒内容？',
    targetUsers: '班级图书管理员与借阅读书的同学',
    requirements:
      '围绕图书角的真实管理难题，自主构想一款借阅到期提醒工具。先独立完成产品构想，再与AI导师多轮讨论完善需求，最后用可视化任务流搭建原型：输入剩余天数后，按不同天数区间输出不同的提醒语。',
    recommendedFeatures: [
      '输入某本书的剩余借阅天数',
      '按天数区间分为「正常借阅」「即将到期」「已超期」等不同情况',
      '每种情况输出对应的提醒语（超期时可提醒尽快归还）',
      '（扩展）对已超期的书额外提示需要履行的手续',
    ],
    knowledgeScope: ['ch3-variable', 'ch3-io', 'ch4-if', 'ch4-switch'],
    completionCriteria:
      '① 提交独立完成的初始构想；② 完成需求分析并确认；③ 任务流通过逻辑检查并成功执行；④ 输入不同天数的预览结果有明显区分；⑤ 提交项目并说明判断标准的设计理由。',
    rubric: [
      { name: '问题理解', description: '能抓住图书角管理的真实痛点，提醒规则切合实际' },
      { name: '逻辑设计', description: '天数区间划分合理不重叠，多分支结构运用正确' },
      { name: '知识运用', description: '正确运用变量、输入输出与选择结构（含多分支）' },
      { name: '迭代改进', description: '能根据AI提示和执行结果发现问题并主动改进' },
      { name: '自主程度', description: '独立思考为主，AI辅助为辅，原始构想与最终成果对比清晰' },
    ],
    publisherName: '教学示范',
  },
  {
    title: '设计一款体质健康测评小助手',
    scene: '学校体质健康测试',
    background:
      '学校每学期都要进行体质健康测试。体育老师发现，很多学生拿到身高、体重数据后并不清楚自己的身体发育状况，家长也常常只盯着「胖瘦」凭感觉判断，缺少一个科学的参考。',
    problem:
      '如何设计一个体质健康测评小助手：输入学生的身高和体重，自动计算身体质量指数（BMI = 体重 ÷ 身高 ÷ 身高，身高按米计），并根据结果分档输出健康建议？',
    targetUsers: '中小学生与体育老师',
    requirements:
      '围绕体质健康测评需求，自主构想一款测评小助手。先独立完成产品构想，再与AI导师多轮讨论完善需求，最后用可视化任务流搭建原型：输入身高体重，完成计算并按区间输出分档建议。',
    recommendedFeatures: [
      '输入身高（厘米）与体重（千克）',
      '自动换算身高单位并计算 BMI（保留运算过程清晰可读）',
      '按 BMI 区间判断发育状况（如偏瘦 / 正常 / 偏胖）',
      '针对不同档位输出对应的运动或饮食建议',
    ],
    knowledgeScope: ['ch3-variable', 'ch3-io', 'ch3-operator', 'ch4-if'],
    completionCriteria:
      '① 提交独立完成的初始构想；② 完成需求分析并确认；③ 任务流通过逻辑检查并成功执行；④ 用不同身高体重组合验证，输出分档正确；⑤ 提交项目并说明区间划分依据。',
    rubric: [
      { name: '问题理解', description: '理解 BMI 的计算意义，建议内容科学友善不过度评判' },
      { name: '逻辑设计', description: '计算步骤清晰，区间判断边界合理、不重叠不遗漏' },
      { name: '知识运用', description: '正确运用变量、算术运算与选择结构完成计算和分档' },
      { name: '迭代改进', description: '能根据AI提示和执行结果发现问题并主动改进' },
      { name: '自主程度', description: '独立思考为主，AI辅助为辅，原始构想与最终成果对比清晰' },
    ],
    publisherName: '教学示范',
  },
  {
    title: '设计一款课后服务放学接送核验工具',
    scene: '课后服务放学接送',
    background:
      '参加课后服务的低年级学生放学时，校门口人流密集。班主任要求家长凭「班级接娃暗号」接走孩子，防止陌生人冒领。但口算核对几十个家庭的暗号既慢又容易出错，还容易造成门口拥堵。',
    problem:
      '如何设计一个放学接送核验工具：输入家长提供的接娃暗号，与班主任预设的班级暗号比对，自动输出核验结果和对应提示？',
    targetUsers: '课后服务值班教师与低年级学生家长',
    requirements:
      '围绕放学接送的安全核验需求，自主构想一款接送核验工具。先独立完成产品构想，再与AI导师多轮讨论完善需求，最后用可视化任务流搭建原型：输入暗号后自动比对并输出核验结果。',
    recommendedFeatures: [
      '班主任预设班级接娃暗号（数字）',
      '输入家长本次提供的暗号',
      '比对两个数字：一致则提示「核验通过，请接走孩子」',
      '不一致则提示「暗号错误，请联系班主任核实」',
      '（扩展）连续输错时输出更醒目的安全提醒',
    ],
    knowledgeScope: ['ch3-variable', 'ch3-io', 'ch3-operator', 'ch4-if'],
    completionCriteria:
      '① 提交独立完成的初始构想；② 完成需求分析并确认；③ 任务流通过逻辑检查并成功执行；④ 正确与错误暗号两种情况的输出均验证通过；⑤ 提交项目并说明安全设计考虑。',
    rubric: [
      { name: '问题理解', description: '理解接送安全核验的场景需求，提示语安全得体' },
      { name: '逻辑设计', description: '比对逻辑准确，两种核验结果分支完整' },
      { name: '知识运用', description: '正确运用变量、输入输出、比较运算与选择结构' },
      { name: '迭代改进', description: '能根据AI提示和执行结果发现问题并主动改进' },
      { name: '自主程度', description: '独立思考为主，AI辅助为辅，原始构想与最终成果对比清晰' },
    ],
    publisherName: '教学示范',
  },
];
