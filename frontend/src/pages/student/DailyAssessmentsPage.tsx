import {
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  History,
  ListChecks,
  Play,
  Timer,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AssessmentAttemptRecord,
  AssessmentDashboardSummary,
  PublicAssessmentQuestion,
} from '../../../../shared/types';
import { api, formatShortDate } from '../../lib/api';

interface ActiveQuizSession {
  dayNumber: number;
  title: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationSeconds: number;
  questions: PublicAssessmentQuestion[];
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function DailyAssessmentsPage() {
  const [dashboard, setDashboard] = useState<AssessmentDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<ActiveQuizSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [latestResult, setLatestResult] = useState<AssessmentAttemptRecord | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'completed' | 'pending'>('all');

  const autoSubmitTriggeredRef = useRef(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getAssessmentDashboard();
      setDashboard(res.dashboard);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const submitCurrentQuiz = useCallback(
    async (timedOut: boolean) => {
      if (!activeQuiz || submitting) return;
      setSubmitting(true);
      setError(null);
      try {
        const spent = Math.max(1, activeQuiz.durationSeconds - secondsRemaining);
        const answerList = activeQuiz.questions.map((q) => ({
          questionId: q.id,
          selectedIndex: answers[q.id] ?? -1,
        }));
        const res = await api.submitAssessment(activeQuiz.dayNumber, {
          answers: answerList,
          timeSpentSeconds: timedOut ? activeQuiz.durationSeconds : spent,
          timedOut,
        });
        setLatestResult(res.attempt);
        setActiveQuiz(null);
        await loadDashboard();
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSubmitting(false);
      }
    },
    [activeQuiz, answers, loadDashboard, secondsRemaining, submitting]
  );

  useEffect(() => {
    if (!activeQuiz) return;
    autoSubmitTriggeredRef.current = false;

    const timer = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!autoSubmitTriggeredRef.current) {
            autoSubmitTriggeredRef.current = true;
            void submitCurrentQuiz(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeQuiz, submitCurrentQuiz]);

  async function startAssessment(dayNumber: number) {
    setError(null);
    setLatestResult(null);
    try {
      const { day } = await api.getAssessmentDay(dayNumber);
      setActiveQuiz(day);
      setAnswers({});
      setSecondsRemaining(day.durationSeconds);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (activeQuiz) {
    const answeredCount = Object.keys(answers).length;
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-4 z-20 shadow-sm">
          <div>
            <p className="text-xs font-semibold text-[#5B3DF5] uppercase tracking-wider">
              Day {String(activeQuiz.dayNumber).padStart(2, '0')} · {activeQuiz.difficulty}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#14122B]">
              {activeQuiz.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Answered {answeredCount} of {activeQuiz.questions.length} questions
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-sm font-bold tabular-nums border ${
                secondsRemaining <= 30
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-indigo-50 border-indigo-200 text-[#5B3DF5]'
              }`}
            >
              <Timer className="w-4 h-4" aria-hidden="true" />
              <span>{formatTimer(secondsRemaining)}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveQuiz(null)}
              className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-[#14122B] border border-slate-200 rounded-xl cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {activeQuiz.questions.map((q, idx) => (
            <div
              key={q.id}
              className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#5B3DF5]">
                  Question {idx + 1} · {q.category}
                </span>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {q.points} pts
                </span>
              </div>

              <h3 className="text-base font-semibold text-[#14122B] leading-snug">{q.prompt}</h3>

              {q.codeSnippet && (
                <pre className="p-4 rounded-xl bg-[#14122B] text-indigo-100 text-xs font-mono overflow-x-auto leading-relaxed">
                  <code>{q.codeSnippet}</code>
                </pre>
              )}

              <div className="grid grid-cols-1 gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-center gap-3 cursor-pointer ${
                        selected
                          ? 'bg-indigo-50 border-[#5B3DF5] text-[#14122B] font-semibold'
                          : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:border-indigo-300'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#5B3DF5] text-white'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitCurrentQuiz(false)}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
          >
            {submitting ? 'Evaluating Answers...' : 'Submit Assessment'}
          </button>
        </div>
      </div>
    );
  }

  const filteredDays = (dashboard?.days ?? []).filter((d) => {
    if (filterMode === 'completed') return d.completed;
    if (filterMode === 'pending') return !d.completed;
    return true;
  });

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700">
          {error}
        </div>
      )}

      {latestResult && (
        <div className="bg-white border-2 border-[#5B3DF5]/30 rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold text-[#5B3DF5] uppercase">
                Day {String(latestResult.dayNumber).padStart(2, '0')} Evaluation Result
                {latestResult.timedOut ? ' (Auto-Submitted on Timeout)' : ''}
              </p>
              <h2 className="font-display text-xl font-bold text-[#14122B]">
                {latestResult.dayTitle}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-slate-500">Score Earned</p>
                <p className="font-display text-2xl font-bold text-[#5B3DF5] tabular-nums">
                  {latestResult.score} / {latestResult.maxScore} ({latestResult.percentage}%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLatestResult(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Close Review
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {latestResult.evaluations.map((ev, i) => (
              <div
                key={ev.questionId}
                className={`p-4 rounded-xl border ${
                  ev.isCorrect
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-rose-50/50 border-rose-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {ev.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                    )}
                    <p className="text-sm font-semibold text-[#14122B]">
                      {i + 1}. {ev.prompt}
                    </p>
                  </div>
                  <span className="text-xs font-semibold tabular-nums shrink-0">
                    {ev.pointsEarned}/{ev.pointsPossible} pts
                  </span>
                </div>
                <div className="mt-2 ml-6.5 text-xs space-y-1 text-slate-700">
                  <p>
                    Your answer:{' '}
                    <span className="font-semibold">
                      {ev.selectedIndex >= 0 ? ev.options[ev.selectedIndex] : 'Unanswered'}
                    </span>
                    {!ev.isCorrect && (
                      <>
                        {' · '}Correct answer:{' '}
                        <span className="font-semibold text-emerald-700">
                          {ev.options[ev.correctIndex]}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-slate-600">
                    <strong>Explanation:</strong> {ev.explanation}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assessment Progress Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#EDE9FE] border border-indigo-200/70 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/80 text-[#5B3DF5] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-indigo-950/70">Completed</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums">
              {loading || !dashboard ? '—' : `${dashboard.completedCount} / ${dashboard.totalDays}`}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FEF3C7] border border-amber-200/70 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/80 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-950/70">Pending Sessions</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums">
              {loading || !dashboard ? '—' : dashboard.pendingCount}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#DCFCE7] border border-emerald-200/70 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/80 text-emerald-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-950/70">Cumulative Score</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums">
              {loading || !dashboard
                ? '—'
                : `${dashboard.cumulativeScore} / ${dashboard.cumulativeMaxScore}`}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#E0F2FE] border border-sky-200/70 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/80 text-sky-600 flex items-center justify-center shrink-0">
            <ListChecks className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-sky-950/70">Progress</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums">
              {loading || !dashboard ? '—' : `${dashboard.progressPercentage}%`}
            </p>
          </div>
        </div>
      </div>

      {/* Overall Progress Bar */}
      {dashboard && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
            <span>16-Day WAPT &amp; Full-Stack Mastery Progress</span>
            <span className="tabular-nums text-[#5B3DF5]">
              Accuracy: {dashboard.overallPercentage}% · Completion: {dashboard.progressPercentage}%
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#5B3DF5] transition-all duration-300"
              style={{ width: `${dashboard.progressPercentage}%` }}
            />
          </div>
        </div>
      )}

      {/* 16 Daily Assessments Grid */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
          <div>
            <h2 className="font-display text-xl font-bold text-[#14122B]">
              16 Daily Assessments (Security &amp; Coding)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete timed MCQ modules with server-side evaluation and full answer explanations.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
            {(['all', 'pending', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterMode(tab)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize cursor-pointer ${
                  filterMode === tab
                    ? 'bg-white text-[#14122B] shadow-sm'
                    : 'text-slate-600 hover:text-[#14122B]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading 16 daily assessment modules...
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDays.map((day) => (
              <div
                key={day.dayNumber}
                className="p-5 rounded-xl border border-slate-200/80 bg-[#FAF9FE] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B3DF5]">
                      <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Day {String(day.dayNumber).padStart(2, '0')} · {day.difficulty}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-md ${
                        day.completed
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {day.completed ? `Score: ${day.latestScore}/${day.latestMaxScore}` : 'Pending'}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-[#14122B]">{day.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{day.topic}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-200/70">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {day.questionCount} MCQs · {Math.round(day.durationSeconds / 60)} min ·{' '}
                    {day.totalPoints} pts
                  </span>
                  <button
                    type="button"
                    onClick={() => void startAssessment(day.dayNumber)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-lg transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{day.completed ? 'Retake Quiz' : 'Start Quiz'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assessment Attempt History */}
      {dashboard && dashboard.history.length > 0 && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
          <div className="flex items-center gap-2 pb-4 border-b border-slate-200/80">
            <History className="w-4 h-4 text-[#5B3DF5]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#14122B]">
              My Assessment History
            </h2>
          </div>
          <div className="mt-4 divide-y divide-slate-200/70">
            {dashboard.history.slice(0, 12).map((attempt) => (
              <div
                key={attempt.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#14122B]">
                    Day {String(attempt.dayNumber).padStart(2, '0')}: {attempt.dayTitle}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Submitted {formatShortDate(attempt.submittedAt)} · Time spent{' '}
                    {formatTimer(attempt.timeSpentSeconds)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-[#5B3DF5] tabular-nums">
                    {attempt.score} / {attempt.maxScore} ({attempt.percentage}%)
                  </span>
                  <button
                    type="button"
                    onClick={() => setLatestResult(attempt)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#5B3DF5] bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer"
                  >
                    <span>Review Answers</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
