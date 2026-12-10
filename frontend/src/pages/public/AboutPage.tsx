import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5B3DF5]">
            About SPARK Desk
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#14122B] leading-tight">
            Built for transparent, accountable campus resolution.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            SPARK Desk replaces scattered email threads and paper suggestion boxes with a unified
            grievance portal. Every campus issue—from hostel utilities and Wi-Fi outages to
            classroom equipment—receives a trackable ticket ID and verified department response.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#5B3DF5] flex items-center justify-center">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#14122B]">48-Hour SLA Focus</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Campus administrators monitor open queues against clear SLA targets so urgent
              facility and academic issues never stall.
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#14122B]">Verified Audit Trail</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every grievance records exact Submitted, In Progress, and Resolved timestamps alongside
              official maintenance remarks.
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#5B3DF5] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#14122B]">Privacy-Safe Lookup</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Public tracking exposes only ticket status, block location, and resolution remarks—no
              student phone numbers or personal emails.
            </p>
          </div>
        </div>

        <div className="bg-[#1B1742] text-white rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-bold">Ready to raise or track a ticket?</h2>
            <p className="text-sm text-indigo-200 mt-1">
              Sign in to the Student Portal or check any existing grievance ID right away.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/login?role=student"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#5B3DF5] hover:bg-[#492DE0] text-white rounded-xl transition-colors"
            >
              <span>Student Portal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/track"
              className="inline-flex items-center px-5 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors"
            >
              Track Complaint
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
