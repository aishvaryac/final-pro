import { useState, type FormEvent } from 'react';
import { USER_ROLE_LABELS } from '../../../../shared/types';
import { useStudentOutlet } from '../../components/StudentLayout';
import { api } from '../../lib/api';

export function StudentProfilePage() {
  const { user, updateUser } = useStudentOutlet();
  const [profileName, setProfileName] = useState(user.name);
  const [profileDept, setProfileDept] = useState(user.department);
  const [profileRoll, setProfileRoll] = useState(user.rollNumber || '');
  const [profilePhone, setProfilePhone] = useState(user.phone || '');
  const [saving, setSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await api.updateProfile({
        name: profileName,
        department: profileDept,
        rollNumber: profileRoll,
        phone: profilePhone,
      });
      updateUser({ ...user, ...res.user });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="font-display text-xl font-bold text-[#14122B]">Campus Profile</h2>
        <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-indigo-50 text-[#5B3DF5]">
          {USER_ROLE_LABELS[user.role]}
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-6">
        Keep your campus contact details up to date for quick grievance follow-ups.
      </p>

      {profileSaved && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          Profile updated successfully.
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Name</label>
          <input
            type="text"
            required
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            disabled
            value={user.email}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-100 border border-slate-200 rounded-xl text-slate-500"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
            <input
              type="text"
              required
              value={profileDept}
              onChange={(e) => setProfileDept(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {user.role === 'faculty' ? 'Employee ID' : 'Roll Number'}
            </label>
            <input
              type="text"
              value={profileRoll}
              onChange={(e) => setProfileRoll(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
          <input
            type="text"
            value={profilePhone}
            onChange={(e) => setProfilePhone(e.target.value)}
            placeholder="+91 98400 00000"
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] disabled:opacity-60 rounded-xl cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
