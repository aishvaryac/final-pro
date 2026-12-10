import { ArrowLeft, ArrowRight, CheckCircle2, CloudUpload, PlusCircle, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import type { ComplaintCategory, ComplaintRecord } from '../../../shared/types';
import { api } from '../lib/api';

interface RaiseComplaintFormProps {
  onBack: () => void;
  onCreated: (complaint: ComplaintRecord) => void;
}

const CATEGORIES: ComplaintCategory[] = [
  'Infrastructure',
  'Wi-Fi & IT',
  'Academic',
  'Hostel & Mess',
  'Cleanliness',
  'Safety',
  'Others',
];

export function RaiseComplaintForm({ onBack, onCreated }: RaiseComplaintFormProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('Infrastructure');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [description, setDescription] = useState('');
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [photoName, setPhotoName] = useState<string>('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<ComplaintRecord | null>(null);
  const [savedOffline, setSavedOffline] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function processFile(file: File | undefined) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please upload a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setError('Photo size must be under 2.5 MB.');
      return;
    }
    setError(null);
    setPhotoName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);

    if (navigator.onLine) {
      setUploadingPhoto(true);
      try {
        const uploaded = await api.uploadEvidencePhoto(file);
        setPhotoUrl(uploaded.photoUrl);
      } catch (err) {
        setError((err as Error).message);
        setPhotoPreviewUrl('');
        setPhotoUrl('');
        setPhotoName('');
      } finally {
        setUploadingPhoto(false);
      }
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    void processFile(e.target.files?.[0]);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void processFile(e.dataTransfer.files?.[0]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createComplaint({
        title,
        category,
        location,
        description,
        priority,
        photoUrl: photoUrl || undefined,
        photoDataUrl: !photoUrl && photoPreviewUrl ? photoPreviewUrl : undefined,
      });
      setSavedOffline(Boolean(res.queuedOffline));
      setSubmittedRecord(res.complaint);
      onCreated(res.complaint);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedRecord) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200/80 rounded-2xl p-8 text-center">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
            savedOffline ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#14122B]">
          {savedOffline ? 'Saved Offline (Queued to Sync)' : 'Complaint Submitted'}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {savedOffline
            ? 'You are currently offline. Your grievance is stored locally and will sync automatically once your internet returns.'
            : 'Your grievance has been logged with the Campus Grievance Cell. Save your tracking code:'}
        </p>
        <div className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 font-mono text-lg font-bold text-[#5B3DF5] tabular-nums">
          {submittedRecord.complaintCode}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl transition-colors cursor-pointer"
          >
            View My Complaints
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmittedRecord(null);
              setTitle('');
              setLocation('');
              setDescription('');
              setPhotoPreviewUrl('');
              setPhotoUrl('');
              setPhotoName('');
            }}
            className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#14122B] mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back</span>
      </button>

      <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2">
            <PlusCircle className="w-6 h-6 text-[#5B3DF5]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-[#14122B]">Raise a Complaint</h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Tell us your concern. We&apos;ll take care of it!
          </p>
        </div>
        <img
          src="/src/assets/images/megaphone_campus_illustration_1796737738640.jpg"
          alt="Raise a campus complaint"
          referrerPolicy="no-referrer"
          className="w-20 h-20 rounded-xl object-cover shrink-0 border border-indigo-100 hidden sm:block"
        />
      </div>

      {error && (
        <div className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label className="block text-xs font-semibold text-[#14122B] mb-1.5">
            Complaint Title <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Projector not working"
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9FE] border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#14122B] mb-1.5">
              Category <span className="text-rose-600">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9FE] border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14122B] mb-1.5">
              Campus Location / Block <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Library Block, Room B101"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9FE] border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#14122B] mb-1.5">Urgency Level</label>
          <div className="grid grid-cols-3 gap-2">
            {(['Low', 'Medium', 'High'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setPriority(lvl)}
                className={`py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  priority === lvl
                    ? 'bg-indigo-50 border-[#5B3DF5] text-[#5B3DF5]'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#14122B] mb-1.5">
            Description <span className="text-rose-600">*</span>
          </label>
          <textarea
            rows={4}
            required
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your issue in detail..."
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9FE] border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#14122B] mb-1.5">
            Upload Photo (Optional, server-verified)
          </label>
          {photoPreviewUrl ? (
            <div className="relative rounded-xl border border-slate-200 p-3 bg-[#FAF9FE] flex items-center gap-4">
              <img
                src={photoPreviewUrl}
                alt="Complaint attachment preview"
                className="w-20 h-20 object-cover rounded-lg border border-slate-200"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#14122B] truncate">{photoName}</p>
                <p className="text-xs text-slate-500">
                  {uploadingPhoto
                    ? 'Validating & uploading securely...'
                    : photoUrl
                      ? 'Verified & stored securely on server'
                      : 'Ready for submission'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPhotoPreviewUrl('');
                  setPhotoUrl('');
                  setPhotoName('');
                }}
                aria-label="Remove photo"
                className="p-2 text-slate-500 hover:text-rose-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
                dragging
                  ? 'border-[#5B3DF5] bg-indigo-50/70'
                  : 'border-slate-300 bg-[#FAF9FE] hover:border-[#5B3DF5]/70'
              }`}
            >
              <CloudUpload className="w-8 h-8 text-[#5B3DF5] mx-auto mb-2" aria-hidden="true" />
              <p className="text-xs font-medium text-slate-600">
                Click to upload or drag file (PNG, JPG, WEBP up to 2.5 MB)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || uploadingPhoto}
          className="w-full py-3 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
        >
          <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
