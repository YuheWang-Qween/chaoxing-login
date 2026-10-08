export type Role = 'student' | 'teacher';

export type ProjectStatus = 'idea' | 'analysis' | 'build' | 'submitted' | 'graded';

export interface ChapterInfo {
  id: string;
  chapterNo: number;
  title: string;
  description: string | null;
  isUnlocked: boolean;
}

export interface KnowledgePointInfo {
  id: string;
  chapterId: string;
  code: string;
  title: string;
  concept: string;
  plainExplanation: string;
  thinkingSkill: string;
  eduCase: string;
  nodeType: string | null;
}

export interface ChapterWithPoints extends ChapterInfo {
  points: KnowledgePointInfo[];
}

export interface TaskInfo {
  id: string;
  title: string;
  scene: string;
  background: string;
  problem: string;
  targetUsers: string;
  requirements: string;
  recommendedFeatures: string[];
  knowledgeScope: string[];
  completionCriteria: string;
  rubric: Array<{ name: string; description: string }>;
  deadline: string | null;
  publisherName: string | null;
  status: string;
  createdAt: string;
}

export interface StudentProjectInfo {
  id: string;
  taskId: string;
  studentId: string;
  status: ProjectStatus;
  currentPhase: string;
  productName: string | null;
  teacherFeedback: string | null;
  grade: string | null;
  submittedAt: string | null;
  updatedAt: string;
  taskTitle: string;
  taskScene: string;
  studentName?: string | null;
  studentRole?: string | null;
}

export interface IdeaInfo {
  version: number;
  content: {
    motivation?: string;
    productIdea?: string;
    expectedUsers?: string;
    [key: string]: string | undefined;
  };
  createdAt: string;
}

export interface RequirementInfo {
  version: number;
  content: {
    productName?: string;
    features?: string[];
    dataFields?: string[];
    feedbackRules?: string;
    [key: string]: unknown;
  };
  aiSuggestions: string[];
  confirmed: boolean;
  createdAt: string;
}

export interface AiMessageInfo {
  id: string;
  role: 'user' | 'assistant';
  phase: string;
  level: number | null;
  content: string;
  createdAt: string;
}

export interface ExecutionInfo {
  id: string;
  inputs: Record<string, string>;
  result: {
    status?: string;
    outputs?: Array<{ nodeId: string; text: string }>;
    trace?: Array<{ nodeId: string; nodeName: string; detail: string; branch?: string }>;
    finalVars?: Record<string, string | number | boolean>;
    error?: { nodeId: string; nodeName: string; message: string };
    steps?: number;
  };
  status: string;
  createdAt: string;
}

export interface ExerciseInfo {
  id: string;
  chapterId: string;
  knowledgeCode: string;
  type: string;
  question: string;
  options: string[];
  sortOrder: number;
}

export interface AttemptInfo {
  id: string;
  exerciseId: string;
  answer: string;
  isCorrect: boolean;
  createdAt: string;
}

export interface StudentArchiveEvent {
  id: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: string;
  projectName?: string;
}
