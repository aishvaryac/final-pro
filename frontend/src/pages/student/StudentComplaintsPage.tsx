import { Armchair, Plus, Search, Trash2, Wifi, Wrench } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ComplaintCategory, ComplaintRecord } from '../../../../shared/types';
import { ComplaintDetailModal } from '../../components/ComplaintDetailModal';
import { StatusIndicator } from '../../components/StatusBadge';
import { useStudentOutlet } from '../../components/StudentLayout';
import { api, formatShortDate } from '../../lib/api';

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

export function StudentComplaintsPage() {
  const { complaints, removeComplaintLocal } = useStudentOutlet();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Submitted' | 'In Progress' | 'Resolved'>('All');
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintRecord | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredComplaints = complaints.filter((c) => {
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        c.title.toLowerCase().includes(q) ||
        c.complaintCode.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleWithdraw(id: string) {
    setActionError(null);
    try {
      await api.deleteComplaint(id);
      removeComplaintLocal(id);
      if (selectedComplaint?.id === id) setSelectedComplaint(null);
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14122B]">My Complaints</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any grievance to inspect its live progress timeline and remarks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/student/new')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Complaint</span>
        </button>
      </div>

      {actionError && (
        <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {actionError}
        </div>
      )}

      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, title, or block..."
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {(['All', 'Submitted', 'In Progress', 'Resolved'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === status
                  ? 'bg-white text-[#14122B] shadow-sm'
                  : 'text-slate-600 hover:text-[#14122B]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 divide-y divide-slate-200/70">
        {filteredComplaints.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No matching complaints found.
          </div>
        ) : (
          filteredComplaints.map((item) => (
            <div
              key={item.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <button
                type="button"
                onClick={() => setSelectedComplaint(item)}
                className="flex items-start gap-3.5 text-left min-w-0 flex-1 cursor-pointer"
              >
                <CategoryIcon category={item.category} />
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#14122B] hover:text-[#5B3DF5] transition-colors">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono text-[#5B3DF5]">{item.complaintCode}</span>
                    {' · '}
                    {item.category}
                    {' · '}
                    {item.location}
                    {' · '}
                    <span className="tabular-nums">{formatShortDate(item.createdAt)}</span>
                  </p>
                  {item.remarks && (
                    <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                      Remarks: {item.remarks}
                    </p>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                <StatusIndicator status={item.status} />
                {item.status === 'Submitted' && (
                  <button
                    type="button"
                    onClick={() => void handleWithdraw(item.id)}
                    title="Withdraw complaint"
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <ComplaintDetailModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
      />
    </div>
  );
}
