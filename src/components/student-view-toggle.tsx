'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Eye, Undo2 } from 'lucide-react';
import { STUDENT_VIEW_COOKIE } from '@/lib/student-view';

export function StudentViewToggle({ mode }: { mode: 'enter' | 'exit' }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const toggle = () => {
    setLoading(true);
    if (mode === 'enter') {
      document.cookie = `${STUDENT_VIEW_COOKIE}=1; path=/; max-age=${60 * 60 * 12}`;
      router.push('/home');
    } else {
      document.cookie = `${STUDENT_VIEW_COOKIE}=; path=/; max-age=0`;
      router.push('/teacher');
    }
    router.refresh();
    setTimeout(() => setLoading(false), 500);
  };

  if (mode === 'enter') {
    return (
      <Button onClick={toggle} disabled={loading}>
        <Eye className="mr-1 h-4 w-4" />
        {loading ? '正在切换…' : '进入学生视角'}
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggle}
      disabled={loading}
      className="border-[#b07c2a]/40 bg-white text-[#8a5f1e] hover:bg-[#b07c2a]/10"
    >
      <Undo2 className="mr-1 h-3.5 w-3.5" />
      退出学生视角
    </Button>
  );
}
