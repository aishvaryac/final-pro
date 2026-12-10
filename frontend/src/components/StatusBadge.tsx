import { CheckCircle2, Clock, Send } from 'lucide-react';
import type { ComplaintStatus } from '../../../shared/types';

interface StatusIndicatorProps {
  status: ComplaintStatus;
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  if (status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
        <span>Resolved</span>
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
        <span>In Progress</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
      <Send className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
      <span>Submitted</span>
    </span>
  );
}
