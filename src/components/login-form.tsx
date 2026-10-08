'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GraduationCap, KeyRound, Lightbulb, ShieldAlert, Workflow } from 'lucide-react';

export function LoginForm({ passcodeError }: { passcodeError: boolean }) {
  const [mode, setMode] = useState<'student' | 'teacher'>('student');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(passcodeError ? '教师口令不正确，请重新输入' : '');

  const studentLogin = () => {
    window.location.href = '/api/auth/chaoxing?next=/home';
  };

  const teacherLogin = () => {
    if (!passcode.trim()) {
      setError('请输入教师口令');
      return;
    }
    window.location.href = `/api/auth/chaoxing?role=teacher&pass=${encodeURIComponent(passcode.trim())}&next=/home`;
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
          <Workflow className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">教育产品创新工坊</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          像搭积木一样设计教育产品，
          <br />
          在真实任务中掌握 C 语言程序设计思想
        </p>
      </div>

      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode('student');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              mode === 'student' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            学生端
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('teacher');
              setError('');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              mode === 'teacher' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
            }`}
          >
            <Lightbulb className="h-4 w-4" />
            教师端
          </button>
        </div>

        {mode === 'student' ? (
          <div>
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
              使用超星账号一键登录，开始你的项目式学习之旅。系统将根据你的课程进度自动解锁对应的编程知识节点。
            </p>
            <Button className="w-full" size="lg" onClick={studentLogin}>
              超星账号登录
            </Button>
          </div>
        ) : (
          <div>
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
              教师需要输入口令验证身份后，通过超星账号登录教师工作台：发布项目任务、管理章节解锁进度、查看与评价学生作品。
            </p>
            <div className="space-y-2">
              <Label htmlFor="passcode">教师口令</Label>
              <Input
                id="passcode"
                type="password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') teacherLogin();
                }}
                placeholder="请输入教师口令"
              />
            </div>
            {error ? (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            ) : null}
            <Button className="mt-4 w-full" size="lg" onClick={teacherLogin}>
              <KeyRound className="mr-1 h-4 w-4" />
              验证并登录
            </Button>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        教学内容依据 谭浩强《C 程序设计（第五版）》 · 清华大学出版社
      </p>
    </div>
  );
}
