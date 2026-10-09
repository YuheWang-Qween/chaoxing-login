import { Badge } from '@/components/ui/badge';
import type { ProjectStatus } from '@/lib/types';

const STATUS_META: Record<ProjectStatus, { label: string; className: string }> = {
  idea: { label: '构想中', className: 'border-muted-foreground/30 bg-muted text-muted-foreground' },
  analysis: { label: '需求分析', className: 'border-warning/30 bg-warning/10 text-warning' },
  build: { label: '搭建调试', className: 'border-primary/30 bg-primary/10 text-primary' },
  submitted: { label: '已提交', className: 'border-primary/30 bg-primary/10 text-primary' },
  graded: { label: '已评价', className: 'border-success/30 bg-success/10 text-success' },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.idea;
  return (
    <Badge variant="outline" className={meta.className}>
      {meta.label}
    </Badge>
  );
}

export const PHASE_STEPS = [
  { key: 'idea', label: '独立构想' },
  { key: 'analysis', label: 'AI 需求分析' },
  { key: 'build', label: '搭建与调试' },
  { key: 'submit', label: '提交与评价' },
];
