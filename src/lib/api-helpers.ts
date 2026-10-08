import type { NextRequest } from 'next/server';
import { getAppSession, unauthorized, type AppSession } from '@/lib/session';
import { getStudentProject, getTask } from '@/lib/data';
import type { StudentProjectInfo, TaskInfo } from '@/lib/types';

export interface ProjectContext {
  session: AppSession;
  project: StudentProjectInfo;
  task: TaskInfo;
}

export async function loadProjectContext(
  request: NextRequest,
  projectId: string,
): Promise<{ ctx?: ProjectContext; error?: Response }> {
  const session = await getAppSession(request);
  if (!session) return { error: unauthorized() };

  const project = await getStudentProject(projectId);
  if (!project) return { error: Response.json({ error: '项目不存在' }, { status: 404 }) };

  if (session.profile.role !== 'teacher' && project.studentId !== session.userId) {
    return { error: Response.json({ error: '无权访问该项目' }, { status: 403 }) };
  }

  const task = await getTask(project.taskId);
  if (!task) return { error: Response.json({ error: '任务数据异常' }, { status: 404 }) };

  return { ctx: { session, project, task } };
}

export function requireStudentOwner(ctx: ProjectContext): Response | null {
  if (ctx.session.profile.role === 'teacher') {
    return Response.json({ error: '该操作仅限学生本人' }, { status: 403 });
  }
  if (ctx.project.studentId !== ctx.session.userId) {
    return Response.json({ error: '无权操作该项目' }, { status: 403 });
  }
  return null;
}
