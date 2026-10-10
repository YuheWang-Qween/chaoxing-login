import Link from 'next/link';

const ITEMS = [
  { key: 'projects', href: '/teacher', label: '学生项目' },
  { key: 'publish', href: '/teacher/publish', label: '发布任务' },
] as const;

export function TeacherNavTabs({ active }: { active: 'projects' | 'publish' }) {
  return (
    <nav aria-label="教师管理" className="mt-6 inline-flex items-center gap-1 rounded-xl bg-muted/70 p-1">
      {ITEMS.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={item.key === active ? 'page' : undefined}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            item.key === active
              ? 'bg-card text-primary shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
