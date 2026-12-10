import { Download, Search } from 'lucide-react';
import { useState } from 'react';
import type { ComplaintRecord } from '../../../../shared/types';
import { useAdminOutlet } from '../../components/AdminLayout';
import { ManageComplaintModal } from '../../components/ManageComplaintModal';
import { StatusIndicator } from '../../components/StatusBadge';
import { formatShortDate } from '../../lib/api';

export function AdminComplaintsPage() {
  const { complaints, refreshAll } = useAdminOutlet();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editing, setEditing] = useState<ComplaintRecord | null>(null);

  const filteredComplaints = complaints.filter((c) => {
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        c.complaintCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  function downloadCsvReport() {
    const headers = ['Complaint ID', 'Title', 'Category', 'Location', 'Student', 'Status', 'Date', 'Remarks'];
    const rows = complaints.map((c) => [
      c.complaintCode,
      `"${c.title.replace(/"/g, '""')}"`,
      c.category,
      `"${c.location.replace(/"/g, '""')}"`,
      `"${c.studentName.replace(/"/g, '""')}"`,
      c.status,
      formatShortDate(c.createdAt),
      `"${(c.remarks || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'spark-desk-grievance-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14122B]">All Campus Complaints</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign departments, post resolution remarks, and update status in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadCsvReport}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer self-start"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="mt-4 flex flex-col lg:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, title, student, location..."
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
          >
            <option value="All">All Categories</option>
            <option value="Infrastructure">Infrastructure</option>
            <option value="Wi-Fi & IT">Wi-Fi &amp; IT</option>
            <option value="Academic">Academic</option>
            <option value="Hostel & Mess">Hostel &amp; Mess</option>
            <option value="Cleanliness">Cleanliness</option>
            <option value="Safety">Safety</option>
            <option value="Others">Others</option>
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(['All', 'Submitted', 'In Progress', 'Resolved'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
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
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500">
              <th className="py-3 pr-4 font-semibold">ID</th>
              <th className="py-3 pr-4 font-semibold">Grievance</th>
              <th className="py-3 pr-4 font-semibold">Student</th>
              <th className="py-3 pr-4 font-semibold">Category</th>
              <th className="py-3 pr-4 font-semibold">Date</th>
              <th className="py-3 pr-4 font-semibold">Status</th>
              <th className="py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {filteredComplaints.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/70">
                <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums whitespace-nowrap">
                  {item.complaintCode}
                </td>
                <td className="py-3 pr-4">
                  <p className="font-semibold text-[#14122B]">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.location}</p>
                </td>
                <td className="py-3 pr-4 text-xs text-slate-700 whitespace-nowrap">
                  {item.studentName}
                </td>
                <td className="py-3 pr-4 text-xs text-slate-600 whitespace-nowrap">
                  {item.category}
                </td>
                <td className="py-3 pr-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {formatShortDate(item.createdAt)}
                </td>
                <td className="py-3 pr-4 whitespace-nowrap">
                  <StatusIndicator status={item.status} />
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className="px-3 py-1.5 text-xs font-semibold text-[#5B3DF5] hover:bg-indigo-50 rounded-lg cursor-pointer"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ManageComplaintModal
        complaint={editing}
        onClose={() => setEditing(null)}
        onSaved={refreshAll}
      />
    </div>
  );
}
