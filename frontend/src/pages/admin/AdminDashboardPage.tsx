import { CheckCircle2, Clock, FileText, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ComplaintRecord } from '../../../../shared/types';
import { useAdminOutlet } from '../../components/AdminLayout';
import { ManageComplaintModal } from '../../components/ManageComplaintModal';
import { StatusIndicator } from '../../components/StatusBadge';
import { formatShortDate } from '../../lib/api';

export function AdminDashboardPage() {
  const { analytics, complaints, loading, refreshAll } = useAdminOutlet();
  const [editing, setEditing] = useState<ComplaintRecord | null>(null);

  const maxMonthlyTotal = Math.max(
    ...(analytics?.monthlyOverview.map((m) => m.total) ?? [1]),
    1
  );

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;
  const donutSegments = (analytics?.categoryBreakdown ?? []).map((item) => {
    const segLen = (item.percentage / 100) * circumference;
    const segment = {
      ...item,
      dashArray: `${segLen} ${circumference - segLen}`,
      dashOffset: -runningOffset,
    };
    runningOffset += segLen;
    return segment;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#EDE9FE] border border-indigo-200/70 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/80 text-[#5B3DF5] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-indigo-950/70">Total Complaints</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums">
              {loading || !analytics ? '—' : analytics.totalComplaints}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#DCFCE7] border border-emerald-200/70 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/80 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-950/70">Resolved</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums">
              {loading || !analytics ? '—' : analytics.resolvedCount}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FEF3C7] border border-amber-200/70 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/80 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-950/70">Pending</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums">
              {loading || !analytics ? '—' : analytics.pendingCount}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#E0F2FE] border border-sky-200/70 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-white/80 text-sky-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-sky-950/70">Users</p>
            <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums">
              {loading || !analytics ? '—' : analytics.totalUsers}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-base font-bold text-[#14122B]">
              Complaints Overview
            </h2>
            <span className="text-xs text-slate-500">Oct – Dec 2026</span>
          </div>

          <div className="h-52 flex items-end justify-around gap-6 pt-4 pb-2 border-b border-slate-200/80">
            {(analytics?.monthlyOverview ?? []).map((bar) => {
              const heightPct = Math.max(12, Math.round((bar.total / maxMonthlyTotal) * 100));
              return (
                <div
                  key={bar.month}
                  className="flex flex-col items-center gap-2 flex-1 max-w-[90px] h-full justify-end"
                >
                  <span className="text-xs font-semibold text-[#14122B] tabular-nums">
                    {bar.total}
                  </span>
                  <div className="w-12 sm:w-14 bg-indigo-50 rounded-t-xl flex items-end h-36 overflow-hidden">
                    <div
                      className="w-full bg-gradient-to-t from-[#5B3DF5] to-[#7C62FF] rounded-t-xl transition-all duration-300"
                      style={{ height: `${heightPct}%` }}
                      title={`${bar.month}: ${bar.total} total (${bar.resolved} resolved)`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-around gap-6 pt-3">
            {(analytics?.monthlyOverview ?? []).map((bar) => (
              <span
                key={bar.month}
                className="text-xs font-semibold text-slate-600 flex-1 text-center max-w-[90px]"
              >
                {bar.month}
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between">
          <h2 className="font-display text-base font-bold text-[#14122B] mb-4">Top Categories</h2>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="transparent"
                  stroke="#F1F5F9"
                  strokeWidth="16"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-lg font-bold text-[#14122B] tabular-nums">
                  {analytics ? `${analytics.resolutionRate}%` : '—'}
                </span>
                <span className="text-[11px] text-slate-500">Resolved</span>
              </div>
            </div>

            <div className="space-y-3 flex-1 w-full">
              {(analytics?.categoryBreakdown ?? []).map((cat) => (
                <div key={cat.label} className="flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-slate-700 truncate">{cat.label}</span>
                  </div>
                  <span className="font-semibold text-[#14122B] tabular-nums ml-2">
                    {cat.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-bold text-[#14122B]">
            Open Grievances Requiring Attention
          </h2>
          <Link
            to="/admin/complaints"
            className="text-xs font-semibold text-[#5B3DF5] hover:underline"
          >
            Manage All Complaints
          </Link>
        </div>

        <div className="divide-y divide-slate-200/70">
          {complaints
            .filter((c) => c.status !== 'Resolved')
            .slice(0, 5)
            .map((item) => (
              <div
                key={item.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#14122B] truncate">{item.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono text-[#5B3DF5]">{item.complaintCode}</span>
                    {' · '}
                    {item.studentName} ({item.location})
                    {' · '}
                    <span className="tabular-nums">{formatShortDate(item.createdAt)}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusIndicator status={item.status} />
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-[#5B3DF5] bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Update Status
                  </button>
                </div>
              </div>
            ))}
        </div>
      </div>

      <ManageComplaintModal
        complaint={editing}
        onClose={() => setEditing(null)}
        onSaved={refreshAll}
      />
    </div>
  );
}
