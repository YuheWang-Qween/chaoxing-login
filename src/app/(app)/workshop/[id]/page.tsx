import { notFound, redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import {
  getChaptersWithPoints,
  getCurrentGraph,
  getLatestIdea,
  getLatestRequirement,
  getStudentProject,
  getTask,
  listAiMessages,
  listExecutions,
  unlockedChapterMax,
} from '@/lib/data';
import { WorkshopClient } from '@/components/workshop/workshop-client';

export const metadata = { title: '创作工坊' };

export default async function WorkshopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = (await getServerSession())!;
  const project = await getStudentProject(id);
  if (!project) notFound();

  const isTeacher = session.profile.role === 'teacher';
  if (!isTeacher && project.studentId !== session.userId) {
    redirect('/projects');
  }

  const [task, idea, requirement, graph, executions, aiMessages, chapters] = await Promise.all([
    getTask(project.taskId),
    getLatestIdea(id),
    getLatestRequirement(id),
    getCurrentGraph(id),
    listExecutions(id, 6),
    listAiMessages(id),
    getChaptersWithPoints(),
  ]);
  if (!task) notFound();

  return (
    <WorkshopClient
      project={project}
      task={task}
      idea={idea}
      requirement={requirement}
      initialGraph={graph?.graph ?? { nodes: [], edges: [] }}
      initialExecutions={executions}
      aiMessages={aiMessages}
      chapters={chapters}
      unlockedMax={unlockedChapterMax(chapters)}
      isTeacherView={isTeacher}
    />
  );
}
