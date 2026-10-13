'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import { ArrowRight, UserRound, UsersRound, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import styles from './login-form.module.css';

export function LoginForm({ passcodeError }: { passcodeError: boolean }) {
  const [mode, setMode] = useState<'student' | 'teacher'>(passcodeError ? 'teacher' : 'student');
  const [passcode, setPasscode] = useState('');
  const [studentMethod, setStudentMethod] = useState<'chaoxing' | 'number'>('chaoxing');
  const [studentNumber, setStudentNumber] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(passcodeError ? '教师口令不正确，请重新输入' : '');

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === 'student') {
      if (studentMethod === 'chaoxing') {
        window.location.href = '/api/auth/chaoxing?next=/home';
        return;
      }
      if (!studentNumber.trim() || !studentPassword) {
        setError('请输入学号和密码');
        return;
      }
      setSubmitting(true);
      setError('');
      try {
        const response = await fetch('/api/auth/student-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentNumber: studentNumber.trim(), password: studentPassword }),
        });
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        if (!response.ok) {
          setError(data?.error ?? '登录失败，请稍后重试');
          return;
        }
        window.location.href = '/home';
        return;
      } catch {
        setError('网络异常，请稍后重试');
        return;
      } finally {
        setSubmitting(false);
      }
    }
    if (!passcode.trim()) {
      setError('请输入教师口令');
      return;
    }
    window.location.href = `/api/auth/chaoxing?role=teacher&pass=${encodeURIComponent(passcode.trim())}&next=/home`;
  };

  return (
    <div className={styles.shell}>
      <header className={styles.heading}>
        <h1 className={styles.title}>从 <span>C</span> 到产品</h1>
        <p className={styles.subtitle}>C 语言教育产品开发工坊</p>
      </header>

      <figure className={styles.process} aria-label="从产品构想到程序实现">
        <div className={styles.sceneScroll} tabIndex={0} role="region" aria-label="开发过程示意图，可横向滚动查看">
          <div className={styles.sceneCanvas}>
            <div className={styles.sceneViewport}>
              <Image
                className={styles.sceneImage}
                src="/images/c-product-workbench.png"
                width={1672}
                height={941}
                priority
                sizes="(max-width: 760px) 880px, (max-width: 1800px) 100vw, 1800px"
                alt="学习反馈助手的开发过程：绘制产品原型，将成绩与 60 分目标比较，用 C 语言结构体和条件判断实现逻辑，最终生成显示 85 分和继续挑战反馈的产品界面。"
              />
            </div>
            <ol className={styles.stages} aria-label="开发阶段">
              {['构想', '逻辑', '代码', '产品'].map((stage) => <li key={stage}>{stage}</li>)}
            </ol>
          </div>
        </div>
        <figcaption className={styles.swipeHint}>左右滑动，查看从构想到产品的过程 <ArrowRight aria-hidden="true" /></figcaption>
      </figure>

      <section className={styles.login} aria-label="登录从 C 到产品">
        <form onSubmit={handleLogin} className={styles.loginForm}>
          <div className={styles.dock}>
            <div className={styles.modes} role="group" aria-label="选择登录身份">
              <Button type="button" variant="ghost" aria-pressed={mode === 'student'}
                onClick={() => { setMode('student'); setError(''); }} className={styles.mode}>
                <UserRound aria-hidden="true" />学生端
              </Button>
              <Button type="button" variant="ghost" aria-pressed={mode === 'teacher'}
                onClick={() => { setMode('teacher'); setError(''); }} className={styles.mode}>
                <UsersRound aria-hidden="true" />教师端
              </Button>
            </div>
            {mode === 'student' && studentMethod === 'number' && (
              <>
                <div className={styles.field}>
                  <Label htmlFor="student-number" className={styles.srOnly}>学号</Label>
                  <Input id="student-number" inputMode="numeric" value={studentNumber}
                    onChange={(event) => { setStudentNumber(event.target.value); setError(''); }}
                    placeholder="请输入学号" autoComplete="username"
                    aria-invalid={Boolean(error)} aria-describedby={error ? 'passcode-error' : undefined}
                    className={styles.input} />
                </div>
                <div className={styles.field}>
                  <Label htmlFor="student-password" className={styles.srOnly}>密码</Label>
                  <Input id="student-password" type="password" value={studentPassword}
                    onChange={(event) => { setStudentPassword(event.target.value); setError(''); }}
                    placeholder="请输入密码" autoComplete="current-password"
                    aria-invalid={Boolean(error)} aria-describedby={error ? 'passcode-error' : undefined}
                    className={styles.input} />
                </div>
              </>
            )}
            {mode === 'teacher' && (
              <div className={styles.field}>
                <Label htmlFor="passcode" className={styles.srOnly}>教师口令</Label>
                <Input id="passcode" type="password" value={passcode}
                  onChange={(event) => { setPasscode(event.target.value); setError(''); }}
                  placeholder="请输入教师口令" autoComplete="off"
                  aria-invalid={Boolean(error)} aria-describedby={error ? 'passcode-error' : undefined}
                  className={styles.input} />
              </div>
            )}
            <Button className={styles.submit} type="submit" disabled={submitting}>
              {mode === 'teacher'
                ? '验证并登录'
                : studentMethod === 'chaoxing'
                  ? '使用超星账号登录'
                  : '使用学号登录'}<ArrowRight aria-hidden="true" />
            </Button>
            {mode === 'student' && (
              <button
                type="button"
                onClick={() => {
                  setStudentMethod((method) => (method === 'chaoxing' ? 'number' : 'chaoxing'));
                  setError('');
                }}
                className={styles.switchMethod}
              >
                {studentMethod === 'chaoxing' ? '使用学号密码登录' : '使用超星账号登录'}
              </button>
            )}
          </div>
          {error && <p id="passcode-error" role="alert" className={styles.error}><ShieldAlert aria-hidden="true" />{error}</p>}
        </form>
      </section>
    </div>
  );
}
