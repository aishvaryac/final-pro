import { CheckCircle2, Clock, Search, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { PublicTrackedComplaint } from '../../../shared/types';
import { api, formatMonthDay, formatShortDate } from '../lib/api';
import { StatusIndicator } from './StatusBadge';

interface TrackComplaintCardProps {
  initialCode?: string;
}

const SAMPLE_CODES = ['SPK2026001', 'SPK2026002', 'SPK2026003'];

export function TrackComplaintCard({ initialCode = 'SPK2026001' }: TrackComplaintCardProps) {
  const [query, setQuery] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackedComplaint | null>({
    complaintCode: 'SPK2026001',
    title: 'Wi-Fi Issue',
    category: 'Wi-Fi & IT',
    location: 'CSE Department',
    status: 'Resolved',
    remarks: 'Issue fixed. Thank you!',
    timeline: {
      submittedAt: '2026-12-05T09:00:00.000Z',
      inProgressAt: '2026-12-06T09:30:00.000Z',
      resolvedAt: '2026-12-06T16:45:00.000Z',
    },
    createdAt: '2026-12-05T09:00:00.000Z',
    hasPhoto: false,
  });

  async function lookupCode(codeToFind: string) {
    const trimmed = codeToFind.trim();
    if (!trimmed) {
      setError('Please enter a complaint ID such as SPK2026001.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api.trackComplaint(trimmed);
      setResult(data.complaint);
    } catch (err) {
      setResult(null);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void lookupCode(query);
  }

  const stepIndex = result
    ? result.status === 'Resolved'
      ? 2
      : result.status === 'In Progress'
        ? 1
        : 0
    : -1;

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
          <Search className="w-5 h-5 text-[#5B3DF5]" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-display text-xl font-bold text-[#14122B]">Track Your Complaint</h3>
          <p className="text-sm text-slate-600 mt-0.5">
            Enter your complaint ID to check real-time resolution status and remarks.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter Complaint ID (e.g. SPK2026001)"
          aria-label="Complaint ID"
          className="flex-1 px-4 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl text-[#14122B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>Try sample IDs:</span>
        {SAMPLE_CODES.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => {
              setQuery(code);
              void lookupCode(code);
            }}
            className="font-mono text-xs text-[#5B3DF5] hover:underline px-1.5 py-0.5 rounded bg-indigo-50/70 cursor-pointer"
          >
            {code}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-6 rounded-xl border border-slate-200/80 bg-[#FAF9FE] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70">
            <div className="flex items-center gap-2.5">
              {result.status === 'Resolved' ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
              ) : result.status === 'In Progress' ? (
                <Clock className="w-6 h-6 text-amber-600 shrink-0" aria-hidden="true" />
              ) : (
                <Send className="w-6 h-6 text-[#5B3DF5] shrink-0" aria-hidden="true" />
              )}
              <div>
                <p className="font-display font-bold text-[#14122B] text-base tabular-nums">
                  Complaint ID: <span className="font-mono">{result.complaintCode}</span>
                </p>
                <p className="text-xs text-slate-600">{result.title}</p>
              </div>
            </div>
            <StatusIndicator status={result.status} />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 py-4 text-sm">
            <div className="flex justify-between sm:justify-start sm:gap-3">
              <dt className="text-slate-500 w-24 shrink-0">Category:</dt>
              <dd className="font-medium text-[#14122B]">{result.category}</dd>
            </div>
            <div className="flex justify-between sm:justify-start sm:gap-3">
              <dt className="text-slate-500 w-24 shrink-0">Location:</dt>
              <dd className="font-medium text-[#14122B]">{result.location}</dd>
            </div>
            <div className="flex justify-between sm:justify-start sm:gap-3">
              <dt className="text-slate-500 w-24 shrink-0">Date:</dt>
              <dd className="font-medium text-[#14122B] tabular-nums">{formatShortDate(result.createdAt)}</dd>
            </div>
            <div className="flex justify-between sm:justify-start sm:gap-3">
              <dt className="text-slate-500 w-24 shrink-0">Status:</dt>
              <dd className="font-medium text-[#14122B]">{result.status}</dd>
            </div>
            <div className="sm:col-span-2 flex flex-col sm:flex-row sm:gap-3 pt-1">
              <dt className="text-slate-500 w-24 shrink-0">Remarks:</dt>
              <dd className="font-medium text-[#14122B]">
                {result.remarks || 'Queued for review by campus administration.'}
              </dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-slate-200/70">
            <div className="grid grid-cols-3 items-start relative">
              <div
                aria-hidden="true"
                className="absolute top-3.5 left-[16%] right-[16%] h-0.5 bg-slate-200"
              >
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: stepIndex === 2 ? '100%' : stepIndex === 1 ? '50%' : '0%' }}
                />
              </div>

              {[
                { label: 'Submitted', date: formatMonthDay(result.timeline.submittedAt), active: stepIndex >= 0 },
                { label: 'In Progress', date: formatMonthDay(result.timeline.inProgressAt), active: stepIndex >= 1 },
                { label: 'Resolved', date: formatMonthDay(result.timeline.resolvedAt), active: stepIndex >= 2 },
              ].map((step) => (
                <div key={step.label} className="relative flex flex-col items-center text-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 z-10 ${
                      step.active
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'bg-white border-slate-300 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="mt-2 text-xs font-semibold text-[#14122B]">{step.label}</span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{step.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
