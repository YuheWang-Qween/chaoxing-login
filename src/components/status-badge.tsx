import { Badge } from '@/components/ui/badge';
import type { ProjectStatus } from '@/lib/types';

const STATUS_META: Record<ProjectStatus, { label: string; className: string }> = {
  idea: { label: '构想中', className: 'border-muted-foreground/30 bg-muted text-muted-foreground' },
  analysis: { label: '需求分析', className: 'border-[#b07c2a]/30 bg-[#b07c2a]/10 text-[#8a6120]' },
  build: { label: '搭建调试', className: 'border-primary/30 bg-primary/10 text-primary' },
  submitted: { label: '已提交', className: 'border-[#3e5c82]/30 bg-[#3e5c82]/10 text-[#3e5c82]' },
  graded: { label: '已评价', className: 'border-[#2e7d5b]/30 bg-[#2e7d5b]/10 text-[#2e7d5b]' },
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
