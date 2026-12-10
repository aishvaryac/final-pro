import { ArrowRight, CheckCircle2, Clock, Send, ShieldCheck, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';

export function HowItWorksPage() {
  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5B3DF5]">
            3-Step Workflow
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#14122B]">
            How SPARK Desk takes a grievance from report to resolution
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Clear milestones ensure students know who owns their ticket and when action happens.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-[#5B3DF5] flex items-center justify-center">
              <Send className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-bold text-[#5B3DF5] tabular-nums">STEP 01 · SUBMITTED</p>
            <h2 className="font-display text-lg font-bold text-[#14122B]">Student Raises Ticket</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Log in to the Student Portal, select the category and building location, attach a
              photo if helpful, and receive a unique tracking code like{' '}
              <span className="font-mono text-[#5B3DF5]">SPK2026001</span>.
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-bold text-amber-700 tabular-nums">STEP 02 · IN PROGRESS</p>
            <h2 className="font-display text-lg font-bold text-[#14122B]">
              Admin Assigns &amp; Updates
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Campus administrators assign the maintenance or IT team, transition status to{' '}
              <strong>In Progress</strong>, and publish live remarks directly to the student&apos;s
              notification feed.
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-bold text-emerald-700 tabular-nums">STEP 03 · RESOLVED</p>
            <h2 className="font-display text-lg font-bold text-[#14122B]">
              Verified Closure &amp; Audit
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Once fixed, the ticket moves to <strong>Resolved</strong> with final remarks and
              completion timestamp visible in both the Student Portal and Public Tracker.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#5B3DF5] flex items-center justify-center">
                <User className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-[#14122B]">Student Portal Pages</h2>
            </div>
            <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
              <li>Student Home with live KPI totals and recent complaints</li>
              <li>My Complaints table with search, filters, and withdrawal</li>
              <li>Dedicated Raise Complaint form with offline queue support</li>
              <li>Real-time Notifications feed and editable Student Profile</li>
            </ul>
            <Link
              to="/login?role=student"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B3DF5] hover:underline"
            >
              <span>Enter Student Portal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-[#14122B]">Admin Portal Pages</h2>
            </div>
            <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
              <li>Admin Dashboard with monthly overview and category donut</li>
              <li>All Campus Complaints management with status &amp; remarks editor</li>
              <li>Campus Directory with student account activation controls</li>
              <li>Resolution Reports with CSV export and Campus SLA Settings</li>
            </ul>
            <Link
              to="/login?role=admin"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B3DF5] hover:underline"
            >
              <span>Enter Admin Portal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
