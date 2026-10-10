import { parseWorkflowExample, type ApprovedWorkflowExample } from './workflow/example-review';
import { getSupabaseAdminClient } from '@/lib/supabase-client';
import type { WFGraph } from '@/lib/workflow/engine';
import type {
  AiMessageInfo,
  ExecutionInfo,
  IdeaInfo,
  ProjectStatus,
  RequirementInfo,
  StudentArchiveEvent,
  StudentProjectInfo,
  StudentRosterEntry,
  TaskInfo,
} from '@/lib/types';

const db = () => getSupabaseAdminClient();

function readApprovedExample(raw: unknown): ApprovedWorkflowExample | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  if (value.source !== 'ai' || typeof value.reviewedBy !== 'string' || typeof value.reviewedAt !== 'string') return null;
  try { return { example: parseWorkflowExample(value.example), source: 'ai', reviewedBy: value.reviewedBy, reviewedAt: value.reviewedAt }; }
  catch { return null; }
}

function toTaskInfo(row: Record<string, unknown>): TaskInfo {
  return {
    approvedExample: readApprovedExample(row.approved_example),
    id: String(row.id),
    title: String(row.title),
    scene: String(row.scene),
    background: String(row.background),
    problem: String(row.problem),
    targetUsers: String(row.target_users ?? ''),
    requirements: String(row.requirements ?? ''),
    recommendedFeatures: (row.recommended_features as string[]) ?? [],
    knowledgeScope: (row.knowledge_scope as string[]) ?? [],
    completionCriteria: String(row.completion_criteria ?? ''),
    rubric: (row.rubric as Array<{ name: string; description: string }>) ?? [],
    deadline: (row.deadline as string) ?? null,
    publisherName: (row.publisher_name as string) ?? null,
    status: String(row.status),
    createdAt: String(row.created_at),
  };
}

function toProjectInfo(row: Record<string, unknown>): StudentProjectInfo {
  return {
    id: String(row.id),
    taskId: String(row.task_id),
    studentId: String(row.student_id),
    status: (row.status as ProjectStatus) ?? 'idea',
    currentPhase: String(row.current_phase ?? 'idea'),
    productName: (row.product_name as string) ?? null,
    teacherFeedback: (row.teacher_feedback as string) ?? null,
    grade: (row.grade as string) ?? null,
    submittedAt: (row.submitted_at as string) ?? null,
    updatedAt: String(row.updated_at),
    taskTitle: String(row.task_title ?? ''),
    taskScene: String(row.task_scene ?? ''),
    studentName: (row.student_name as string) ?? null,
    studentRole: (row.student_role as string) ?? null,
  };
}

export async function listPublishedTasks(): Promise<TaskInfo[]> {
  const { data } = await db()
    .from('project_tasks')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false });
  return (data ?? []).map((row) => toTaskInfo(row as Record<string, unknown>));
}

export async function getTask(taskId: string): Promise<TaskInfo | null> {
  const { data } = await db().from('project_tasks').select('*').eq('id', taskId).maybeSingle();
  return data ? toTaskInfo(data as Record<string, unknown>) : null;
}

export async function listStudentProjects(studentId: string): Promise<StudentProjectInfo[]> {
  const { data } = await db()
    .from('student_projects')
    .select('*, project_tasks(title, scene)')
    .eq('student_id', studentId)
    .order('updated_at', { ascending: false });
  return (data ?? []).map((row) => {
    const r = row as Record<string, unknown>;
    const task = (r.project_tasks ?? {}) as Record<string, unknown>;
    return toProjectInfo({ ...r, task_title: task.title ?? '', task_scene: task.scene ?? '' });
  });
}

export async function listAllProjects(): Promise<StudentProjectInfo[]> {
  const { data } = await db()
    .from('student_projects')
    .select('*, project_tasks(title, scene), profiles(display_name, student_number, role)')
    .order('updated_at', { ascending: false });
  return (data ?? []).map((row) => {
    const r = row as Record<string, unknown>;
    const task = (r.project_tasks ?? {}) as Record<string, unknown>;
    const profile = (r.profiles ?? {}) as Record<string, unknown>;
    return toProjectInfo({
      ...r,
      task_title: task.title ?? '',
      task_scene: task.scene ?? '',
      student_name: profile.display_name ?? profile.student_number ?? '',
      student_role: profile.role ?? '',
    });
  });
}

export async function getStudentProject(projectId: string): Promise<StudentProjectInfo | null> {
  const { data } = await db()
    .from('student_projects')
    .select('*, project_tasks(title, scene)')
    .eq('id', projectId)
    .maybeSingle();
  if (!data) return null;
  const r = data as Record<string, unknown>;
  const task = (r.project_tasks ?? {}) as Record<string, unknown>;
  return toProjectInfo({ ...r, task_title: task.title ?? '', task_scene: task.scene ?? '' });
}

export async function getLatestIdea(projectId: string): Promise<IdeaInfo | null> {
  const { data } = await db()
    .from('project_ideas')
    .select('version, content, created_at')
    .eq('project_id', projectId)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const r = data as Record<string, unknown>;
  return {
    version: Number(r.version),
    content: (r.content as IdeaInfo['content']) ?? {},
    createdAt: String(r.created_at),
  };
}

export async function getLatestRequirement(projectId: string): Promise<RequirementInfo | null> {
  const { data } = await db()
    .from('requirement_versions')
    .select('version, content, ai_suggestions, confirmed, created_at')
    .eq('project_id', projectId)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const r = data as Record<string, unknown>;
  return {
    version: Number(r.version),
    content: (r.content as RequirementInfo['content']) ?? {},
    aiSuggestions: (r.ai_suggestions as string[]) ?? [],
    confirmed: Boolean(r.confirmed),
    createdAt: String(r.created_at),
  };
}

export async function getCurrentGraph(
  projectId: string,
): Promise<{ version: number; graph: WFGraph } | null> {
  const { data } = await db()
    .from('workflow_graphs')
    .select('version, graph')
    .eq('project_id', projectId)
    .eq('is_current', true)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const r = data as Record<string, unknown>;
  const graph = r.graph as WFGraph | undefined;
  return {
    version: Number(r.version),
    graph: { nodes: graph?.nodes ?? [], edges: graph?.edges ?? [] },
  };
}

export async function listExecutions(projectId: string, limit = 8): Promise<ExecutionInfo[]> {
  const { data } = await db()
    .from('workflow_executions')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      inputs: (r.inputs as Record<string, string>) ?? {},
      result: (r.result as ExecutionInfo['result']) ?? {},
      status: String(r.status),
      createdAt: String(r.created_at),
    };
  });
}

export async function countFailedExecutions(projectId: string): Promise<number> {
  const { count } = await db()
    .from('workflow_executions')
    .select('id', { count: 'exact', head: true })
    .eq('project_id', projectId)
    .eq('status', 'error');
  return count ?? 0;
}

export async function countSuccessExecutions(projectId: string): Promise<number> {
  const { count } = await db()
    .from('workflow_executions')
    .select('id', { count: 'exact', head: true })
    .eq('project_id', projectId)
    .eq('status', 'success');
  return count ?? 0;
}

export async function listAiMessages(projectId: string): Promise<AiMessageInfo[]> {
  const messages: AiMessageInfo[] = [];
  const pageSize = 200;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await db()
      .from('ai_messages')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error('导师对话记录加载失败，请刷新重试');
    for (const row of data ?? []) {
      const r = row as Record<string, unknown>;
      messages.push({
        id: String(r.id),
        role: r.role === 'assistant' ? 'assistant' : 'user',
        phase: String(r.phase ?? 'analysis'),
        level: (r.level as number) ?? null,
        content: String(r.content),
        createdAt: String(r.created_at),
      });
    }
    if (!data || data.length < pageSize) break;
  }
  return messages;
}

export async function listLearningEvents(
  studentId: string,
  limit = 30,
): Promise<StudentArchiveEvent[]> {
  const { data } = await db()
    .from('learning_events')
    .select('id, event_type, payload, created_at, student_projects(product_name)')
    .eq('student_id', studentId)
    .not('event_type', 'like', 'exercise_%')
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []).map((row) => {
    const r = row as Record<string, unknown>;
    const join = (r.student_projects ?? null) as Record<string, unknown> | null;
    return {
      id: String(r.id),
      eventType: String(r.event_type),
      payload: (r.payload as Record<string, unknown>) ?? {},
      createdAt: String(r.created_at),
      projectName: join?.product_name ? String(join.product_name) : undefined,
    };
  });
}

export async function logLearningEvent(
  projectId: string,
  studentId: string,
  eventType: string,
  payload: Record<string, unknown> = {},
): Promise<void> {
  const { error } = await db().from('learning_events').insert({
    project_id: projectId,
    student_id: studentId,
    event_type: eventType,
    payload,
  });
  if (error) console.error('logLearningEvent failed:', error.message);
}

export async function listStudentRoster(): Promise<StudentRosterEntry[]> {
  const { data } = await db()
    .from('profiles')
    .select('id, display_name, student_number, created_at')
    .eq('role', 'student')
    .order('display_name', { ascending: true });
  return (data ?? []).map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      displayName: r.display_name ? String(r.display_name) : '未命名学生',
      studentNumber: r.student_number ? String(r.student_number) : undefined,
      joinedAt: String(r.created_at),
    };
  });
}
