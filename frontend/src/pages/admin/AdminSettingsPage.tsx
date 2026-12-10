import { useState, type FormEvent } from 'react';
import { useAdminOutlet } from '../../components/AdminLayout';
import { api } from '../../lib/api';

export function AdminSettingsPage() {
  const { user, settings, setSettings } = useAdminOutlet();
  const [saving, setSaving] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = user.role === 'admin';

  if (!settings) {
    return (
      <div className="max-w-xl bg-white border border-slate-200/80 rounded-2xl p-6 text-sm text-slate-500">
        Loading portal settings...
      </div>
    );
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings || !isAdmin) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.updateSettings(settings);
      setSettings(res.settings);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8">
      <h2 className="font-display text-xl font-bold text-[#14122B] mb-1">Campus Portal Settings</h2>
      <p className="text-xs text-slate-500 mb-6">
        Configure institutional identity and grievance SLA targets.
        {!isAdmin && ' Only Campus Administrators can modify system settings.'}
      </p>

      {settingsSaved && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          Settings saved.
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Name</label>
          <input
            type="text"
            required
            disabled={!isAdmin}
            value={settings.campusName}
            onChange={(e) => setSettings({ ...settings, campusName: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl disabled:opacity-70"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
          <input
            type="email"
            required
            disabled={!isAdmin}
            value={settings.supportEmail}
            onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl disabled:opacity-70"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Target Resolution SLA (Hours)
          </label>
          <input
            type="number"
            min={1}
            max={720}
            disabled={!isAdmin}
            value={settings.slaTargetHours}
            onChange={(e) =>
              setSettings({ ...settings, slaTargetHours: Number(e.target.value) || 48 })
            }
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl disabled:opacity-70"
          />
        </div>
        {isAdmin && (
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] disabled:opacity-60 rounded-xl cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        )}
      </form>
    </div>
  );
}
