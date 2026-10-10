'use client';

import { useState } from 'react';

const TABS = [
  { key: 'tasks', label: '已发布任务' },
  { key: 'works', label: '学生作品' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export function TeacherBoardSwitch({
  initialTab = 'tasks',
  tasks,
  works,
}: {
  initialTab?: TabKey;
  tasks: React.ReactNode;
  works: React.ReactNode;
}) {
  const [tab, setTab] = useState<TabKey>(initialTab);

  return (
    <div>
      <div className="inline-flex items-center gap-1 rounded-xl bg-muted/70 p-1">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            aria-pressed={tab === item.key}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === item.key
                ? 'bg-card text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6">{tab === 'tasks' ? tasks : works}</div>
    </div>
  );
}
