import {
  Armchair,
  ArrowRight,
  CheckCircle2,
  Hourglass,
  Send,
  Wifi,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { ComplaintCategory, ComplaintRecord } from '../../../../shared/types';
import { ComplaintDetailModal } from '../../components/ComplaintDetailModal';
import { StatusIndicator } from '../../components/StatusBadge';
import { useStudentOutlet } from '../../components/StudentLayout';
import { formatShortDate } from '../../lib/api';

function CategoryIcon({ category }: { category: ComplaintCategory }) {
  if (category === 'Wi-Fi & IT') {
    return (
      <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
        <Wifi className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }
  if (category === 'Infrastructure') {
    return (
      <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
        <Wrench className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#5B3DF5] flex items-center justify-center shrink-0">
      <Armchair className="w-5 h-5" aria-hidden="true" />
    </div>
  );
}

export function StudentHomePage() {
  const { complaints, loading } = useStudentOutlet();
  const navigate = useNavigate();
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRecord | null>(null);

  const totalCount = complaints.length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const inProgressCount = complaints.filter((c) => c.status !== 'Resolved').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#EDE9FE] border border-indigo-200/70 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/80 text-[#5B3DF5] flex items-center justify-center shrink-0">
            <Send className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-indigo-950/70">Total Complaints</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums mt-0.5">
              {loading ? '—' : totalCount}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#DCFCE7] border border-emerald-200/70 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/80 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-950/70">Resolved</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums mt-0.5">
              {loading ? '—' : resolvedCount}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FEF3C7] border border-amber-200/70 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/80 text-amber-600 flex items-center justify-center shrink-0">
            <Hourglass className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-950/70">In Progress</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums mt-0.5">
              {loading ? '—' : inProgressCount}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200/80 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#14122B]">Recent Complaints</h2>
            <Link
              to="/student/complaints"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3DF5] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Loading your complaints...
            </div>
          ) : complaints.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">You haven&apos;t raised any complaints yet.</p>
              <button
                type="button"
                onClick={() => navigate('/student/new')}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#5B3DF5] rounded-xl cursor-pointer"
              >
                Raise Your First Complaint
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {complaints.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedComplaint(item)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 px-2 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <CategoryIcon category={item.category} />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#14122B] truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {item.location} &nbsp;·&nbsp;{' '}
                        <span className="font-mono">{item.complaintCode}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusIndicator status={item.status} />
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {formatShortDate(item.createdAt)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-[#ECE7FF] to-[#F7F5FF] border border-indigo-200/70 p-6 flex flex-col items-center justify-between text-center">
          <div>
            <h3 className="font-display text-xl font-bold text-[#2D1B8E] leading-snug">
              Your Voice Builds a Better Campus!
            </h3>
            <p className="mt-2 text-xs text-indigo-950/75">
              Spotted a broken fixture, Wi-Fi dead zone, or lab issue? Report it in under 60
              seconds.
            </p>
          </div>
          <img
            src="/src/assets/images/megaphone_campus_illustration_1796737738640.jpg"
            alt="Campus megaphone illustration"
            referrerPolicy="no-referrer"
            className="w-36 h-36 object-cover rounded-2xl my-4 border border-indigo-200/60"
          />
          <button
            type="button"
            onClick={() => navigate('/student/new')}
            className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl transition-colors cursor-pointer"
          >
            <span>Raise a Complaint</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ComplaintDetailModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
      />
    </div>
  );
}
