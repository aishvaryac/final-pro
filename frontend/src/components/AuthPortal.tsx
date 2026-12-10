import { ArrowLeft, Briefcase, GraduationCap, KeyRound, ShieldCheck, User, Zap } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { USER_ROLE_LABELS, type UserProfile, type UserRole } from '../../../shared/types';
import { api } from '../lib/api';

interface AuthPortalProps {
  initialRole?: UserRole;
  onBack: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

const DEPARTMENTS = [
  'CSE Department',
  'ECE Department',
  'IT Department',
  'Mechanical Engineering',
  'Civil Engineering',
  'Architecture & Design',
  'Sciences & Humanities',
];

export function AuthPortal({ initialRole = 'student', onBack, onAuthenticated }: AuthPortalProps) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [campusMode, setCampusMode] = useState<'login' | 'register'>('register');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('CSE Department');
  const [rollNumber, setRollNumber] = useState('');
  const [password, setPassword] = useState('');

  const [adminStatusLoading, setAdminStatusLoading] = useState(true);
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [envPasscodeConfigured, setEnvPasscodeConfigured] = useState(false);
  const [adminName, setAdminName] = useState('Admin');
  const [adminEmail, setAdminEmail] = useState('admin@campus.edu');
  const [adminPassword, setAdminPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setAdminStatusLoading(true);
    api
      .getAdminStatus()
      .then((res) => {
        if (!active) return;
        setAdminClaimed(res.adminClaimed);
        setEnvPasscodeConfigured(res.envPasscodeConfigured);
      })
      .catch(() => {
        if (!active) return;
        setAdminClaimed(false);
      })
      .finally(() => {
        if (active) setAdminStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const canSelfRegister = role === 'student' || role === 'faculty';

  function selectRole(nextRole: UserRole) {
    setRole(nextRole);
    setError(null);
    if (nextRole === 'manager' || nextRole === 'admin') {
      setCampusMode('login');
    }
  }

  async function handleCampusSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        canSelfRegister && campusMode === 'register'
          ? await api.registerUser({
              name,
              email,
              department,
              rollNumber,
              role: role === 'faculty' ? 'faculty' : 'student',
              password,
            })
          : await api.login({ email, password, role });
      onAuthenticated(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const needsClaim = !adminClaimed && !envPasscodeConfigured;
      const res = needsClaim
        ? await api.claimAdmin({ name: adminName, email: adminEmail, password: adminPassword })
        : await api.login({ email: adminEmail, password: adminPassword, role: 'admin' });
      onAuthenticated(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const showAdminClaimForm = !adminStatusLoading && !adminClaimed && !envPasscodeConfigured;

  return (
    <div className="min-h-screen bg-[#F6F6FC] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-lg w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#14122B] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-6">
            <span className="w-9 h-9 rounded-xl bg-[#5B3DF5] text-white flex items-center justify-center">
              <Zap className="w-5 h-5 fill-current" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-xl font-bold text-[#14122B]">SPARK Desk</h1>
              <p className="text-xs text-slate-500">Campus Grievance &amp; WAPT Assessment Portal</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => selectRole('student')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                role === 'student'
                  ? 'bg-white text-[#14122B] shadow-sm'
                  : 'text-slate-600 hover:text-[#14122B]'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Student</span>
            </button>
            <button
              type="button"
              onClick={() => selectRole('faculty')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                role === 'faculty'
                  ? 'bg-white text-[#14122B] shadow-sm'
                  : 'text-slate-600 hover:text-[#14122B]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Faculty</span>
            </button>
            <button
              type="button"
              onClick={() => selectRole('manager')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                role === 'manager'
                  ? 'bg-white text-[#14122B] shadow-sm'
                  : 'text-slate-600 hover:text-[#14122B]'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Manager / HOD</span>
            </button>
            <button
              type="button"
              onClick={() => selectRole('admin')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                role === 'admin'
                  ? 'bg-white text-[#14122B] shadow-sm'
                  : 'text-slate-600 hover:text-[#14122B]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700">
              {error}
            </div>
          )}

          {role !== 'admin' ? (
            <>
              {canSelfRegister ? (
                <div className="flex items-center gap-4 border-b border-slate-200 mb-5 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setCampusMode('register');
                      setError(null);
                    }}
                    className={`pb-2.5 font-semibold border-b-2 transition-colors cursor-pointer ${
                      campusMode === 'register'
                        ? 'border-[#5B3DF5] text-[#5B3DF5]'
                        : 'border-transparent text-slate-500 hover:text-[#14122B]'
                    }`}
                  >
                    Create {role === 'faculty' ? 'Faculty' : 'Student'} Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCampusMode('login');
                      setError(null);
                    }}
                    className={`pb-2.5 font-semibold border-b-2 transition-colors cursor-pointer ${
                      campusMode === 'login'
                        ? 'border-[#5B3DF5] text-[#5B3DF5]'
                        : 'border-transparent text-slate-500 hover:text-[#14122B]'
                    }`}
                  >
                    Sign In
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-600 mb-4">
                  Sign in with your assigned <strong className="text-[#14122B]">Manager / HOD</strong> credentials
                  (role promotion is managed securely by the Campus Admin).
                </p>
              )}

              <form onSubmit={handleCampusSubmit} className="space-y-4">
                {canSelfRegister && campusMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={role === 'faculty' ? 'Dr. Kavitha Sundar' : 'Aishwarya'}
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Department *
                        </label>
                        <select
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
                        >
                          {DEPARTMENTS.map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {role === 'faculty' ? 'Employee ID' : 'Roll Number'}
                        </label>
                        <input
                          type="text"
                          value={rollNumber}
                          onChange={(e) => setRollNumber(e.target.value)}
                          placeholder={role === 'faculty' ? 'FAC-108' : '22CS104'}
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Campus Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      role === 'faculty'
                        ? 'kavitha.fac@campus.edu'
                        : role === 'manager'
                          ? 'hod.cse@campus.edu'
                          : 'aishwarya@campus.edu'
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
                  />
                  {canSelfRegister && campusMode === 'register' && role === 'student' && (
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Tip: Register with <span className="font-mono text-[#5B3DF5]">aishwarya@campus.edu</span> to link the seeded campus grievances, or use your own email.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Please wait...'
                    : canSelfRegister && campusMode === 'register'
                      ? `Create ${USER_ROLE_LABELS[role]} Account`
                      : `Sign In as ${USER_ROLE_LABELS[role]}`}
                </button>
              </form>
            </>
          ) : adminStatusLoading ? (
            <div className="py-8 text-center text-sm text-slate-500">Checking admin setup status...</div>
          ) : (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              {showAdminClaimForm ? (
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200/80 text-xs text-indigo-950 flex items-start gap-2.5">
                  <KeyRound className="w-4 h-4 text-[#5B3DF5] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">First-Run Admin Setup</p>
                    <p className="mt-0.5 text-indigo-900/80">
                      Choose your administrator password (8+ characters) to claim and lock the Campus
                      Admin Portal.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  Sign in with your administrator credentials to manage grievances, users, assessments,
                  and campus security reports.
                </p>
              )}

              {showAdminClaimForm && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Admin Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Admin Email *
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {envPasscodeConfigured
                    ? 'Admin Passcode *'
                    : showAdminClaimForm
                      ? 'Set Admin Password (8+ chars) *'
                      : 'Admin Password *'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 focus:border-[#5B3DF5]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#1B1742] hover:bg-[#2A2561] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Please wait...'
                  : showAdminClaimForm
                    ? 'Claim Admin Portal & Sign In'
                    : 'Sign In to Admin Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
