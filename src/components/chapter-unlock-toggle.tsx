'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Switch } from '@/components/ui/switch';

export function ChapterUnlockToggle({
  chapterId,
  initialUnlocked,
}: {
  chapterId: string;
  initialUnlocked: boolean;
}) {
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function toggle(next: boolean) {
    setSaving(true);
    try {
      const response = await fetch('/api/teacher/chapters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId, unlocked: next }),
      });
      if (response.ok) {
        setUnlocked(next);
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs text-slate-600">
      <span>{unlocked ? '已解锁' : '未解锁'}</span>
      <Switch checked={unlocked} disabled={saving} onCheckedChange={(v) => void toggle(v)} />
    </label>
  );
}
