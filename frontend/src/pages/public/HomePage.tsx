import { ArrowRight, ShieldCheck, Users, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';
import { PWAInstallButton } from '../../components/PWAInstallButton';
import { TrackComplaintCard } from '../../components/TrackComplaintCard';

export function HomePage() {
  const navigate = useNavigate();

  return (
    <PublicLayout>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#EFEAFF] via-[#F7F6FD] to-[#E9E4FF] border-b border-indigo-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] text-[#14122B]">
                <span className="text-[#5B3DF5]">SPARK</span> Desk
              </h1>
              <p className="font-display text-xl sm:text-2xl font-bold text-[#14122B] leading-snug">
                Smart Campus Grievance &amp; Resolution Management System
              </p>
              <p className="text-sm sm:text-base font-semibold text-[#14122B]/80 tracking-wide">
                Speak Up &nbsp;&bull;&nbsp; Get Help &nbsp;&bull;&nbsp; See the Change
              </p>
              <p className="text-base text-slate-600 max-w-xl leading-relaxed">
                A simple and smart platform for students to raise grievances, attach campus issue
                evidence, and track verified resolutions in real time.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/login?role=student')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <Link
                  to="/about"
                  className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#5B3DF5] bg-white border border-indigo-200 hover:border-[#5B3DF5] rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  Learn More
                </Link>
                <PWAInstallButton variant="light" />
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-100 via-white to-violet-100 border border-indigo-200/70 shadow-lg">
                <img
                  src="/src/assets/images/hero_campus_illustration_1796737738585.jpg"
                  alt="Students walking across a modern university campus"
                  referrerPolicy="no-referrer"
                  className="w-full h-[300px] sm:h-[380px] object-cover object-center"
                />
                <div className="absolute top-5 right-5 bg-white/95 backdrop-blur px-4 py-2.5 rounded-xl border border-indigo-100 shadow-sm">
                  <p className="font-display text-sm sm:text-base font-bold text-[#2D1B8E] -rotate-1">
                    A Better Campus Together!
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Column Audience Strip */}
          <div className="mt-10 bg-white/95 backdrop-blur rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200/70">
            <Link
              to="/login?role=student"
              className="flex items-center gap-4 p-5 sm:p-6 hover:bg-indigo-50/40 transition-colors rounded-t-2xl md:rounded-l-2xl md:rounded-tr-none"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 text-[#5B3DF5]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[#14122B] text-base">For Students</h2>
                <p className="text-sm text-slate-600">Raise &amp; Track Grievances</p>
              </div>
            </Link>

            <Link
              to="/login?role=admin"
              className="flex items-center gap-4 p-5 sm:p-6 hover:bg-emerald-50/40 transition-colors"
            >
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[#14122B] text-base">For Admin</h2>
                <p className="text-sm text-slate-600">Manage &amp; Resolve Issues</p>
              </div>
            </Link>

            <Link
              to="/how-it-works"
              className="flex items-center gap-4 p-5 sm:p-6 hover:bg-indigo-50/40 transition-colors rounded-b-2xl md:rounded-r-2xl md:rounded-bl-none"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                <Zap className="w-6 h-6 text-[#5B3DF5]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[#14122B] text-base">
                  For a Better Campus
                </h2>
                <p className="text-sm text-slate-600">Together in Real Time</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Public Live Complaint Tracker */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <TrackComplaintCard />
      </section>

      {/* Explore Dedicated Pages */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/features"
            className="bg-white border border-slate-200/80 rounded-2xl p-6 hover:border-[#5B3DF5]/40 transition-colors group"
          >
            <h2 className="font-display text-lg font-bold text-[#14122B] group-hover:text-[#5B3DF5] transition-colors">
              Explore Platform Features
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Photo evidence uploads, 3-stage live tracking, offline complaint queueing, and admin
              CSV reporting.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#5B3DF5]">
              <span>View Features</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/how-it-works"
            className="bg-white border border-slate-200/80 rounded-2xl p-6 hover:border-[#5B3DF5]/40 transition-colors group"
          >
            <h2 className="font-display text-lg font-bold text-[#14122B] group-hover:text-[#5B3DF5] transition-colors">
              See How It Works
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Follow the transparent workflow from initial grievance submission to department
              resolution.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#5B3DF5]">
              <span>View Workflow</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </Link>

          <Link
            to="/track"
            className="bg-white border border-slate-200/80 rounded-2xl p-6 hover:border-[#5B3DF5]/40 transition-colors group"
          >
            <h2 className="font-display text-lg font-bold text-[#14122B] group-hover:text-[#5B3DF5] transition-colors">
              Track Any Grievance ID
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Verify live department remarks and resolution dates instantly using your SPARK Desk
              ticket ID.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#5B3DF5]">
              <span>Open Tracker</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
