import type { ApprovedWorkflowExample } from '@/lib/workflow/example-review';
import {
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
  boolean,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const healthCheck = pgTable('health_check', {
  id: serial().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).defaultNow(),
});

const id = () =>
  varchar({ length: 36 })
    .primaryKey()
    .default(sql`gen_random_uuid()::text`);

export const profiles = pgTable('profiles', {
  id: id(),
  role: varchar({ length: 16 }).notNull().default('student'),
  displayName: varchar('display_name', { length: 120 }),
  studentNumber: varchar('student_number', { length: 40 }),
  orgName: varchar('org_name', { length: 160 }),
  chaoxingName: varchar('chaoxing_name', { length: 120 }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
});

export const textbooks = pgTable('textbooks', {
  id: id(),
  title: varchar({ length: 200 }).notNull(),
  author: varchar({ length: 80 }).notNull(),
  publisher: varchar({ length: 120 }).notNull(),
  isbn: varchar({ length: 20 }).notNull(),
  edition: varchar({ length: 40 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
});

export const chapters = pgTable(
  'chapters',
  {
    id: id(),
    textbookId: varchar('textbook_id', { length: 36 })
      .notNull()
      .references(() => textbooks.id),
    chapterNo: integer('chapter_no').notNull(),
    title: varchar({ length: 200 }).notNull(),
    description: text('description'),
    isUnlocked: boolean('is_unlocked').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('idx_chapters_textbook').on(table.textbookId, table.sortOrder)],
);

export const knowledgePoints = pgTable(
  'knowledge_points',
  {
    id: id(),
    chapterId: varchar('chapter_id', { length: 36 })
      .notNull()
      .references(() => chapters.id),
    code: varchar({ length: 40 }).notNull().unique(),
    title: varchar({ length: 120 }).notNull(),
    concept: text('concept').notNull(),
    plainExplanation: text('plain_explanation').notNull(),
    thinkingSkill: varchar('thinking_skill', { length: 120 }).notNull(),
    eduCase: text('edu_case').notNull(),
    nodeType: varchar('node_type', { length: 40 }),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('idx_kp_chapter').on(table.chapterId, table.sortOrder)],
);

export const projectTasks = pgTable(
  'project_tasks',
  {
    approvedExample: jsonb('approved_example').$type<ApprovedWorkflowExample>(),
    id: id(),
    title: varchar({ length: 200 }).notNull(),
    scene: varchar({ length: 120 }).notNull(),
    background: text('background').notNull(),
    problem: text('problem').notNull(),
    targetUsers: varchar('target_users', { length: 200 }).notNull(),
    requirements: text('requirements').notNull(),
    recommendedFeatures: jsonb('recommended_features').$type<string[]>().notNull().default([]),
    knowledgeScope: jsonb('knowledge_scope').$type<string[]>().notNull().default([]),
    completionCriteria: text('completion_criteria').notNull(),
    rubric: jsonb('rubric').$type<Array<{ name: string; description: string }>>().notNull().default([]),
    deadline: timestamp('deadline', { withTimezone: true, mode: 'string' }),
    publisherId: varchar('publisher_id', { length: 36 }).references(() => profiles.id),
    publisherName: varchar('publisher_name', { length: 120 }),
    status: varchar({ length: 16 }).notNull().default('published'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [index('idx_tasks_status').on(table.status, table.createdAt)],
);

export const studentProjects = pgTable(
  'student_projects',
  {
    id: id(),
    taskId: varchar('task_id', { length: 36 })
      .notNull()
      .references(() => projectTasks.id),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => profiles.id),
    status: varchar({ length: 20 }).notNull().default('idea'),
    currentPhase: varchar('current_phase', { length: 20 }).notNull().default('idea'),
    productName: varchar('product_name', { length: 200 }),
    teacherFeedback: text('teacher_feedback'),
    grade: varchar({ length: 20 }),
    submittedAt: timestamp('submitted_at', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_projects_student').on(table.studentId, table.updatedAt),
    index('idx_projects_task').on(table.taskId),
  ],
);

export const projectIdeas = pgTable(
  'project_ideas',
  {
    id: id(),
    projectId: varchar('project_id', { length: 36 })
      .notNull()
      .references(() => studentProjects.id),
    version: integer().notNull().default(1),
    content: jsonb('content').$type<Record<string, string>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [index('idx_ideas_project').on(table.projectId, table.version)],
);

export const requirementVersions = pgTable(
  'requirement_versions',
  {
    id: id(),
    projectId: varchar('project_id', { length: 36 })
      .notNull()
      .references(() => studentProjects.id),
    version: integer().notNull().default(1),
    content: jsonb('content').$type<Record<string, unknown>>().notNull(),
    aiSuggestions: jsonb('ai_suggestions').$type<string[]>().notNull().default([]),
    confirmed: boolean('confirmed').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [index('idx_req_project').on(table.projectId, table.version)],
);

export const workflowGraphs = pgTable(
  'workflow_graphs',
  {
    id: id(),
    projectId: varchar('project_id', { length: 36 })
      .notNull()
      .references(() => studentProjects.id),
    version: integer().notNull().default(1),
    graph: jsonb('graph').$type<Record<string, unknown>>().notNull(),
    isCurrent: boolean('is_current').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [index('idx_graph_project').on(table.projectId, table.version)],
);

export const workflowExecutions = pgTable(
  'workflow_executions',
  {
    id: id(),
    projectId: varchar('project_id', { length: 36 })
      .notNull()
      .references(() => studentProjects.id),
    inputs: jsonb('inputs').$type<Record<string, string>>().notNull().default({}),
    result: jsonb('result').$type<Record<string, unknown>>().notNull(),
    status: varchar({ length: 16 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [index('idx_exec_project').on(table.projectId, table.createdAt)],
);

export const aiMessages = pgTable(
  'ai_messages',
  {
    id: id(),
    projectId: varchar('project_id', { length: 36 })
      .notNull()
      .references(() => studentProjects.id),
    role: varchar({ length: 16 }).notNull(),
    phase: varchar({ length: 20 }).notNull().default('analysis'),
    level: integer(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [index('idx_ai_project').on(table.projectId, table.createdAt)],
);

export const learningEvents = pgTable(
  'learning_events',
  {
    id: id(),
    projectId: varchar('project_id', { length: 36 })
      .notNull()
      .references(() => studentProjects.id),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => profiles.id),
    eventType: varchar('event_type', { length: 40 }).notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [index('idx_events_student').on(table.studentId, table.createdAt)],
);

export const exercises = pgTable(
  'exercises',
  {
    id: id(),
    chapterId: varchar('chapter_id', { length: 36 })
      .notNull()
      .references(() => chapters.id),
    knowledgeCode: varchar('knowledge_code', { length: 40 }).notNull(),
    type: varchar({ length: 20 }).notNull().default('concept'),
    question: text('question').notNull(),
    options: jsonb('options').$type<string[]>().notNull().default([]),
    answer: varchar({ length: 200 }).notNull(),
    explanation: text('explanation').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('idx_exercises_chapter').on(table.chapterId, table.sortOrder)],
);

export const exerciseAttempts = pgTable(
  'exercise_attempts',
  {
    id: id(),
    exerciseId: varchar('exercise_id', { length: 36 })
      .notNull()
      .references(() => exercises.id),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => profiles.id),
    answer: varchar({ length: 200 }).notNull(),
    isCorrect: boolean('is_correct').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [index('idx_attempts_student').on(table.studentId, table.createdAt)],
);
