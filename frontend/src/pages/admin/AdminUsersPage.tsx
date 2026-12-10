import { useState } from 'react';
import { USER_ROLE_LABELS, type UserRole } from '../../../../shared/types';
import { useAdminOutlet } from '../../components/AdminLayout';
import { api } from '../../lib/api';

const ASSIGNABLE_ROLES: UserRole[] = ['student', 'faculty', 'manager'];

export function AdminUsersPage() {
  const { user: currentUser, users, setUsers } = useAdminOutlet();
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin = currentUser.role === 'admin';

  async function handleToggleUserStatus(id: string, current: 'Active' | 'Suspended') {
    setError(null);
    setBusyId(id);
    try {
      const next = current === 'Active' ? 'Suspended' : 'Active';
      const res = await api.updateUserStatus(id, next);
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: res.user.status } : u)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRoleChange(id: string, nextRole: UserRole) {
    setError(null);
    setBusyId(id);
    try {
      const res = await api.updateUserRole(id, nextRole);
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role: res.user.role } : u)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6">
      <div className="pb-4 border-b border-slate-200/80">
        <h2 className="font-display text-xl font-bold text-[#14122B]">Campus RBAC Directory</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Students, Faculty, HOD/Managers, and Administrators on SPARK Desk.
          {!isAdmin && ' (Read-only view for Manager / HOD role)'}
        </p>
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500">
              <th className="py-3 pr-4 font-semibold">Name</th>
              <th className="py-3 pr-4 font-semibold">Email</th>
              <th className="py-3 pr-4 font-semibold">Department</th>
              <th className="py-3 pr-4 font-semibold">Role</th>
              <th className="py-3 pr-4 font-semibold">Complaints</th>
              <th className="py-3 pr-4 font-semibold">Status</th>
              <th className="py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="py-3 pr-4 font-semibold text-[#14122B]">{u.name}</td>
                <td className="py-3 pr-4 text-xs text-slate-600">{u.email}</td>
                <td className="py-3 pr-4 text-xs text-slate-600">{u.department}</td>
                <td className="py-3 pr-4 text-xs">
                  {isAdmin && u.role !== 'admin' ? (
                    <select
                      value={u.role}
                      disabled={busyId === u.id}
                      onChange={(e) => void handleRoleChange(u.id, e.target.value as UserRole)}
                      aria-label={`Role for ${u.name}`}
                      className="px-2.5 py-1 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      {ASSIGNABLE_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {USER_ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="font-semibold text-[#5B3DF5]">{USER_ROLE_LABELS[u.role]}</span>
                  )}
                </td>
                <td className="py-3 pr-4 text-xs font-semibold tabular-nums">
                  {u.complaintCount}
                </td>
                <td className="py-3 pr-4 text-xs">
                  <span
                    className={`font-semibold ${
                      u.status === 'Active' ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="py-3 text-right">
                  {isAdmin && u.role !== 'admin' && (
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => void handleToggleUserStatus(u.id, u.status)}
                      className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      {u.status === 'Active' ? 'Suspend' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
