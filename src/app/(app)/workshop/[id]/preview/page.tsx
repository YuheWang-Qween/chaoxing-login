import { notFound, redirect } from 'next/navigation';
import { getServerSession } from '@/lib/session';
import { getCurrentGraph, getStudentProject } from '@/lib/data';
import { validateGraph } from '@/lib/workflow/validator';
import type { WFGraph } from '@/lib/workflow/engine';
import { ProductRunner, type ProductInputField } from '@/components/workshop/product-runner';

export const metadata = { title: '产品体验' };

export default async function ProductPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession();
  if (!session) redirect('/');
  const project = await getStudentProject(id);
  if (!project) notFound();

  const isTeacher = session.profile.role === 'teacher';
  if (!isTeacher && project.studentId !== session.userId) {
    redirect('/projects');
  }

  const current = await getCurrentGraph(id);
  const graph = (current?.graph ?? { nodes: [], edges: [] }) as unknown as WFGraph;
  const errors = validateGraph(graph).filter((issue) => issue.level === 'error');
  const fields: ProductInputField[] = graph.nodes
    .filter((node) => node.type === 'input')
    .map((node) => {
      const config = node.data.config as Record<string, unknown>;
      return {
        nodeId: node.id,
        label: String(config.label ?? node.data.name ?? '请输入'),
        varType: config.varType === 'text' ? ('text' as const) : ('number' as const),
        defaultValue: String(config.defaultValue ?? ''),
      };
    });

  const productName = project.productName || project.taskTitle;

  return (
    <div className="app-page max-w-lg">
      <p className="page-kicker">产品体验</p>
      <h1 className="page-title mt-2">{productName}</h1>
      <p className="page-lede">
        {isTeacher
          ? '来自学生的产品，试跑不会计入学生的运行历史。'
          : '这就是你搭建的任务流运行起来的样子——输入信息，看看产品的反馈。'}
      </p>

      {errors.length > 0 ? (
        <div className="surface-panel mt-8 rounded-2xl p-5">
          <p className="text-sm font-medium text-warning">任务流还有问题，暂时不能运行</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{errors[0].message}</p>
        </div>
      ) : graph.nodes.length === 0 ? (
        <div className="surface-panel mt-8 rounded-2xl p-5">
          <p className="text-sm text-muted-foreground">这个项目还没有搭建任务流。</p>
        </div>
      ) : (
        <div className="surface-panel mt-8 rounded-2xl p-5">
          <ProductRunner projectId={id} fields={fields} />
        </div>
      )}
    </div>
  );
}
