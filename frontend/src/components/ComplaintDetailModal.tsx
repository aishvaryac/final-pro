import { CheckCircle2, X } from 'lucide-react';
import type { ComplaintRecord } from '../../../shared/types';
import { formatMonthDay } from '../lib/api';
import { StatusIndicator } from './StatusBadge';

interface ComplaintDetailModalProps {
  complaint: ComplaintRecord | null;
  onClose: () => void;
}

export function ComplaintDetailModal({ complaint, onClose }: ComplaintDetailModalProps) {
  if (!complaint) return null;

  const stepIndex =
    complaint.status === 'Resolved' ? 2 : complaint.status === 'In Progress' ? 1 : 0;
  const imageSrc = complaint.photoUrl || complaint.photoDataUrl;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="font-mono text-xs font-semibold text-[#5B3DF5]">
              {complaint.complaintCode}
            </p>
            <h3 className="font-display text-lg font-bold text-[#14122B] mt-0.5">
              {complaint.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {complaint.category} &nbsp;·&nbsp; {complaint.location}
            </span>
            <StatusIndicator status={complaint.status} />
          </div>

          <p className="text-sm text-slate-700 leading-relaxed bg-[#FAF9FE] p-3.5 rounded-xl border border-slate-200/70">
            {complaint.description}
          </p>

          {imageSrc && (
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-1.5">Attached Photo</p>
              <img
                src={imageSrc}
                alt="Complaint evidence"
                className="w-full max-h-56 object-cover rounded-xl border border-slate-200"
              />
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-600">Administration Remarks</p>
            <p className="text-sm text-[#14122B] mt-1">
              {complaint.remarks || 'Pending initial review.'}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="grid grid-cols-3 relative">
              <div
                aria-hidden="true"
                className="absolute top-3.5 left-[16%] right-[16%] h-0.5 bg-slate-200"
              >
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: stepIndex === 2 ? '100%' : stepIndex === 1 ? '50%' : '0%' }}
                />
              </div>
              {[
                {
                  label: 'Submitted',
                  date: formatMonthDay(complaint.timeline.submittedAt),
                  active: stepIndex >= 0,
                },
                {
                  label: 'In Progress',
                  date: formatMonthDay(complaint.timeline.inProgressAt),
                  active: stepIndex >= 1,
                },
                {
                  label: 'Resolved',
                  date: formatMonthDay(complaint.timeline.resolvedAt),
                  active: stepIndex >= 2,
                },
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
                  <span className="mt-1.5 text-xs font-semibold text-[#14122B]">{step.label}</span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{step.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
