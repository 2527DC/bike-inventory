'use client';

import { useState } from 'react';
import { ArrowLeft, Check, X, RotateCcw, Zap } from 'lucide-react';
import Link from 'next/link';
import { apiTry } from '@/lib/api-client';
import type { Quiz } from '@/types';

type QuizQuestionClient = {
  id: string;
  quiz_id: string;
  question: string;
  options: string[];
  explanation: string | null;
  sort_order: number;
};

type QuizAttemptResult = {
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  xpEarned: number;
  results: Array<{
    id: string;
    selected: number;
    correct: boolean;
    correct_index: number;
    explanation: string | null;
  }>;
};

export function QuizPlayer({ quiz, questions }: { quiz: Quiz; questions: QuizQuestionClient[] }) {
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [attemptResult, setAttemptResult] = useState<QuizAttemptResult | null>(null);

  const question = questions[current];
  const total = questions.length;

  function selectOption(index: number) {
    if (submitting || attemptResult) return;
    setSelectedOption(index);
  }

  async function nextQuestion() {
    if (selectedOption === null || submitting) return;
    const newAnswers = [...answers, selectedOption];
    setSubmitError(null);

    if (current + 1 >= questions.length) {
      setSubmitting(true);
      const { data, error } = await apiTry<QuizAttemptResult>(
        `/api/staff-lms/learning/quizzes/${quiz.id}/attempts`,
        {
          method: 'POST',
          json: { answers: newAnswers },
        }
      );
      setSubmitting(false);
      if (error || !data) {
        setSubmitError(error || 'Failed to submit quiz attempt. Please try again.');
        return;
      }
      setAnswers(newAnswers);
      setSelectedOption(null);
      setAttemptResult(data);
    } else {
      setAnswers(newAnswers);
      setSelectedOption(null);
      setCurrent(current + 1);
    }
  }

  function retry() {
    setCurrent(0);
    setAnswers([]);
    setSelectedOption(null);
    setSubmitError(null);
    setAttemptResult(null);
  }

  if (questions.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">This quiz has no questions yet.</p>
        <Link href="/staff-lms/quizzes" className="text-blue-600 text-sm mt-2 inline-block">Back to Quizzes</Link>
      </div>
    );
  }

  // Results Screen (server-graded)
  if (attemptResult) {
    const { score, percentage, passed, xpEarned, results } = attemptResult;
    return (
      <div className="space-y-6 pb-4">
        <Link href="/staff-lms/quizzes" className="inline-flex items-center gap-1 text-sm text-gray-500">
          <ArrowLeft size={16} /> Back
        </Link>

        <div className={`rounded-2xl p-8 text-center ${passed ? 'bg-green-50' : 'bg-orange-50'}`}>
          <div className="text-5xl mb-3">{passed ? '🎉' : '💪'}</div>
          <p className={`text-5xl font-bold ${passed ? 'text-green-600' : 'text-orange-500'}`}>{percentage}%</p>
          <p className="text-lg font-medium text-gray-700 mt-1">{score}/{total} correct</p>
          <p className={`text-sm mt-2 ${passed ? 'text-green-600' : 'text-orange-500'}`}>
            {passed ? 'You passed!' : `Need ${quiz.passing_score}% to pass`}
          </p>
          {xpEarned > 0 && (
            <p className="flex items-center justify-center gap-1 text-blue-600 font-bold mt-3">
              <Zap size={16} /> +{xpEarned} XP earned!
            </p>
          )}
        </div>

        {/* Answer Summary */}
        <div className="space-y-2">
          {questions.map((q, i) => {
            const row = results?.[i];
            const correct = row?.correct ?? false;
            return (
              <div key={q.id} className={`flex items-start gap-3 p-3 rounded-xl ${correct ? 'bg-green-50' : 'bg-red-50'}`}>
                {correct ? (
                  <Check size={18} className="text-green-600 mt-0.5 flex-shrink-0" />
                ) : (
                  <X size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                )}
                <div>
                  <p className="text-sm text-gray-800">{q.question}</p>
                  {!correct && row && (
                    <p className="text-xs text-green-600 mt-1">Correct: {q.options[row.correct_index]}</p>
                  )}
                  {(row?.explanation || q.explanation) && (
                    <p className="text-xs text-slate-600 mt-1">{row?.explanation || q.explanation}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3">
          <button onClick={retry} className="flex-1 py-3 bg-gray-100 rounded-xl font-medium text-sm text-gray-700 flex items-center justify-center gap-2">
            <RotateCcw size={16} /> Retry
          </button>
          <Link href="/staff-lms/quizzes" className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-medium text-sm text-center">
            All Quizzes
          </Link>
        </div>
      </div>
    );
  }

  // Question Screen
  return (
    <div className="space-y-5">
      {/* Progress */}
      <div className="flex items-center gap-3">
        <Link href="/staff-lms/quizzes" className="text-gray-400"><ArrowLeft size={20} /></Link>
        <div className="flex-1">
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-blue-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${((current + 1) / total) * 100}%` }}
            />
          </div>
        </div>
        <span className="text-sm text-gray-500 font-medium">{current + 1}/{total}</span>
      </div>

      {submitError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {submitError}
        </div>
      )}

      {/* Question */}
      <div className="bg-white rounded-2xl p-5 shadow-sm">
        <h2 className="font-bold text-gray-900">{question.question}</h2>
      </div>

      {/* Options */}
      <div className="space-y-2">
        {question.options.map((option: string, i: number) => {
          const isSelected = selectedOption === i;
          return (
            <button
              key={i}
              onClick={() => selectOption(i)}
              disabled={submitting}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all text-sm ${
                isSelected ? 'bg-[#edf4ff] border-[#185ad8]' : 'bg-white border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  isSelected ? 'bg-[#185ad8] text-white' : 'bg-gray-100 text-gray-600'
                }`}>
                  {String.fromCharCode(65 + i)}
                </div>
                <span className="text-gray-800">{option}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Next / Submit Button */}
      {selectedOption !== null && (
        <button
          onClick={nextQuestion}
          disabled={submitting}
          className="w-full py-4 bg-[#185ad8] hover:bg-[#1047b3] text-white rounded-2xl font-bold text-sm disabled:opacity-50"
        >
          {submitting ? 'Submitting...' : current + 1 >= total ? 'Submit & See Results' : 'Next Question'}
        </button>
      )}
    </div>
  );
}
