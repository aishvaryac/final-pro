import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { ComplaintRecord, ComplaintStatus } from '../../../shared/types';
import { api } from '../lib/api';

interface ManageComplaintModalProps {
  complaint: ComplaintRecord | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ManageComplaintModal({
  complaint,
  onClose,
  onSaved,
}: ManageComplaintModalProps) {
  const [editStatus, setEditStatus] = useState<ComplaintStatus>('Submitted');
  const [editRemarks, setEditRemarks] = useState('');
  const [editAssignedTo, setEditAssignedTo] = useState('Campus Grievance Cell');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (complaint) {
      setEditStatus(complaint.status);
      setEditRemarks(complaint.remarks || '');
      setEditAssignedTo(complaint.assignedTo || 'Campus Grievance Cell');
      setError(null);
    }
  }, [complaint]);

  if (!complaint) return null;
  const imageSrc = complaint.photoUrl || complaint.photoDataUrl;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!complaint) return;
    setSaving(true);
    setError(null);
    try {
      await api.updateComplaint(complaint.id, {
        status: editStatus,
        remarks: editRemarks,
        assignedTo: editAssignedTo,
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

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
            <p className="text-xs text-slate-500 mt-0.5">
              {complaint.studentName} · {complaint.location} · {complaint.category}
            </p>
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
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <p className="text-sm text-slate-700 bg-[#FAF9FE] p-3.5 rounded-xl border border-slate-200/70">
            {complaint.description}
          </p>

          {imageSrc && (
            <img
              src={imageSrc}
              alt="Student attached evidence"
              className="w-full max-h-48 object-cover rounded-xl border border-slate-200"
            />
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ComplaintStatus)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Submitted">Submitted</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Team
                </label>
                <input
                  type="text"
                  value={editAssignedTo}
                  onChange={(e) => setEditAssignedTo(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Resolution Remarks (Visible to Student)
              </label>
              <textarea
                rows={3}
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                placeholder="e.g. Issue fixed. Thank you!"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Update'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
