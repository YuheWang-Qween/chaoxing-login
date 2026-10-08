'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ArrowRight,
  Blocks,
  GraduationCap,
  KeyRound,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  Workflow,
} from 'lucide-react';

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
    <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(20,40,64,0.14)] md:grid-cols-[1.05fr_0.95fr]">
      <section className="login-blueprint relative hidden min-h-[650px] flex-col overflow-hidden p-10 text-white md:flex lg:p-12">
        <div className="relative z-10 flex items-center gap-3">
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#16324f]">
            <Workflow className="h-5 w-5" />
            <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#16324f] bg-[#f0a24a]" />
          </span>
          <div>
            <p className="text-sm font-semibold">教育产品创新工坊</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/45">Learning Product Studio</p>
          </div>
        </div>

        <div className="relative z-10 my-auto">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#f0b769]">From idea to working product</p>
          <h1 className="mt-4 max-w-md text-[38px] font-semibold leading-[1.25] tracking-[-0.035em]">把真实问题<br />设计成可运行的产品</h1>
          <p className="mt-5 max-w-md text-sm leading-7 text-white/62">不从章节出发，不照着答案复刻。先理解场景和用户，再把自己的想法变成清晰、可验证的产品流程。</p>

          <div className="mt-9 grid gap-3">
            {[
              { icon: Lightbulb, text: '独立定义产品构想' },
              { icon: Sparkles, text: '用 AI 对话澄清需求' },
              { icon: Blocks, text: '可视化搭建并运行流程' },
            ].map((item, index) => {
              const Icon = item.icon;
              return (
                <div key={item.text} className="flex items-center gap-3">
                  <span className="font-mono text-[10px] text-white/30">0{index + 1}</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06]"><Icon className="h-3.5 w-3.5 text-[#f0b769]" /></span>
                  <span className="text-xs text-white/72">{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 font-mono text-[9px] uppercase tracking-[0.18em] text-white/30">Studio system · Chaoxing account</p>
        <div className="absolute -bottom-12 -right-9 h-64 w-64 rounded-full border border-white/[0.06]" />
        <div className="absolute -bottom-24 -right-2 h-64 w-64 rounded-full border border-white/[0.04]" />
      </section>

      <section className="flex min-h-[590px] flex-col justify-center px-6 py-10 sm:px-10 lg:px-14">
        <div className="mb-9 flex items-center gap-3 md:hidden">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#16324f] text-white"><Workflow className="h-4.5 w-4.5" /></span>
          <div><p className="text-sm font-semibold text-slate-900">教育产品创新工坊</p><p className="text-[10px] text-slate-400">Learning Product Studio</p></div>
        </div>

        <div>
          <p className="page-kicker">Welcome back</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">选择你的身份开始创作</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">使用超星账号进入，无需单独注册。</p>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => { setMode('student'); setError(''); }}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${mode === 'student' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <GraduationCap className="h-4 w-4" />学生端
          </button>
          <button
            type="button"
            onClick={() => { setMode('teacher'); setError(''); }}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${mode === 'teacher' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Lightbulb className="h-4 w-4" />教师端
          </button>
        </div>

        <div className="mt-7 min-h-[210px]">
          {mode === 'student' ? (
            <div>
              <div className="rounded-2xl border border-slate-200 bg-[#f8fafc] p-4">
                <p className="text-sm font-medium text-slate-800">学生创作空间</p>
                <p className="mt-1.5 text-xs leading-5 text-slate-500">领取真实场景任务，从产品构想到流程运行，完整保留你的创作过程。</p>
              </div>
              <Button className="mt-5 h-11 w-full" onClick={studentLogin}>
                使用超星账号登录 <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div>
              <p className="mb-4 text-xs leading-5 text-slate-500">教师需先验证口令，再通过超星账号进入任务发布与作品评价工作台。</p>
              <div className="space-y-2">
                <Label htmlFor="passcode" className="text-xs font-medium text-slate-700">教师口令</Label>
                <Input
                  id="passcode"
                  type="password"
                  value={passcode}
                  onChange={(event) => { setPasscode(event.target.value); setError(''); }}
                  onKeyDown={(event) => { if (event.key === 'Enter') teacherLogin(); }}
                  placeholder="请输入教师口令"
                  className="h-11"
                />
              </div>
              {error ? <div className="mt-3 flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{error}</div> : null}
              <Button className="mt-4 h-11 w-full" onClick={teacherLogin}><KeyRound className="h-4 w-4" />验证并登录</Button>
            </div>
          )}
        </div>

        <p className="mt-7 text-center text-[10px] leading-4 text-slate-400">登录即表示你同意在教学活动范围内保存项目创作数据。</p>
      </section>
    </div>
  );
}
