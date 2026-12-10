import { Download } from 'lucide-react';
import { useAdminOutlet } from '../../components/AdminLayout';
import { formatShortDate } from '../../lib/api';

export function AdminReportsPage() {
  const { analytics, complaints, settings } = useAdminOutlet();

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
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14122B]">Resolution Reports</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Summary of campus grievance clearance rates and category distribution.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadCsvReport}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl cursor-pointer self-start"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download CSV Report</span>
        </button>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-[#FAF9FE] border border-slate-200/80">
              <p className="text-xs text-slate-500">Overall Resolution Rate</p>
              <p className="font-display text-2xl font-bold text-[#5B3DF5] tabular-nums mt-1">
                {analytics.resolutionRate}%
              </p>
            </div>
            <div className="p-5 rounded-xl bg-[#FAF9FE] border border-slate-200/80">
              <p className="text-xs text-slate-500">Resolved Tickets</p>
              <p className="font-display text-2xl font-bold text-emerald-600 tabular-nums mt-1">
                {analytics.resolvedCount} / {analytics.totalComplaints}
              </p>
            </div>
            <div className="p-5 rounded-xl bg-[#FAF9FE] border border-slate-200/80">
              <p className="text-xs text-slate-500">SLA Target</p>
              <p className="font-display text-2xl font-bold text-[#14122B] tabular-nums mt-1">
                {settings?.slaTargetHours ?? 48} hrs
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 pr-4 font-semibold">Category Group</th>
                  <th className="py-3 pr-4 font-semibold">Complaints</th>
                  <th className="py-3 font-semibold">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {analytics.categoryBreakdown.map((item) => (
                  <tr key={item.label}>
                    <td className="py-3 pr-4 font-medium text-[#14122B]">{item.label}</td>
                    <td className="py-3 pr-4 tabular-nums">{item.count}</td>
                    <td className="py-3 tabular-nums font-semibold">{item.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
