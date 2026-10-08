'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ExerciseInfo } from '@/lib/types';

type Feedback = { correct: boolean; answer: string; explanation: string } | null;

export function ExerciseCard({
  exercise,
  index,
}: {
  exercise: ExerciseInfo;
  index: number;
}) {
  const [selected, setSelected] = useState<string>('');
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (!selected) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(`/api/exercises/${exercise.id}/attempt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer: selected }),
      });
      const data = (await response.json()) as {
        error?: string;
        correct?: boolean;
        answer?: string;
        explanation?: string;
      };
      if (!response.ok) {
        setError(data.error ?? '提交失败，请重试');
        return;
      }
      setFeedback({
        correct: Boolean(data.correct),
        answer: String(data.answer),
        explanation: String(data.explanation ?? ''),
      });
    } catch {
      setError('网络异常，请重试');
    } finally {
      setSubmitting(false);
    }
  }

  const options = exercise.options;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start gap-2">
        <span className="shrink-0 text-xs text-slate-400">Q{index}</span>
        <p className="text-sm leading-relaxed text-slate-800">{exercise.question}</p>
      </div>

      {!feedback ? (
        <>
          <div className="mt-3 grid gap-2">
            {options.map((option) => (
              <label
                key={option}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                  selected === option
                    ? 'border-[#3e5c82] bg-[#3e5c82]/5 text-slate-800'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name={exercise.id}
                  value={option}
                  checked={selected === option}
                  onChange={() => setSelected(option)}
                  className="accent-[#3e5c82]"
                />
                {option}
              </label>
            ))}
          </div>
          {error && <p className="mt-2 text-xs text-[#b3492f]">{error}</p>}
          <Button
            size="sm"
            disabled={!selected || submitting}
            onClick={() => void submit()}
            className="mt-3 bg-[#3e5c82] text-white hover:bg-[#35496a]"
          >
            {submitting ? '提交中…' : '提交答案'}
          </Button>
        </>
      ) : (
        <div
          className={`mt-3 rounded-lg border p-3 text-sm ${
            feedback.correct
              ? 'border-[#2e7d5b]/30 bg-[#2e7d5b]/5 text-[#2e7d5b]'
              : 'border-[#b3492f]/30 bg-[#b3492f]/5 text-[#b3492f]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-medium">
            {feedback.correct ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                回答正确
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4" />
                回答有误，正确答案是 {feedback.answer}
              </>
            )}
          </div>
          {feedback.explanation && (
            <p className={`mt-1.5 text-xs leading-relaxed ${feedback.correct ? 'text-[#1f5c42]' : 'text-[#8c3826]'}`}>
              {feedback.explanation}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
