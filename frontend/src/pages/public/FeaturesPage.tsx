import {
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  CloudOff,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';

const FEATURES = [
  {
    icon: Camera,
    title: 'Structured Filing & Photo Proof',
    description:
      'Categorize issues across Infrastructure, Wi-Fi & IT, Academic, Hostel & Mess, Cleanliness, or Safety and attach an optional photo.',
  },
  {
    icon: Search,
    title: 'Instant Public Ticket Lookup',
    description:
      'Enter any complaint ID such as SPK2026001 to inspect its 3-stage resolution timeline and official department remarks.',
  },
  {
    icon: CloudOff,
    title: 'Full Offline PWA Support',
    description:
      'Install SPARK Desk as a standalone app. Cached complaints stay readable offline and new submissions queue locally until reconnection.',
  },
  {
    icon: CheckCircle2,
    title: '3-Stage Live Status Stepper',
    description:
      'Follow real progress across Submitted, In Progress, and Resolved milestones with automatic date stamps.',
  },
  {
    icon: BarChart3,
    title: 'Admin Resolution Analytics',
    description:
      'Interactive monthly trend charts, category distribution breakdown, and pending workload queues for campus officers.',
  },
  {
    icon: FileSpreadsheet,
    title: 'One-Click CSV Audit Exports',
    description:
      'Download complete grievance registers with timestamps, departments, and remarks for institutional compliance.',
  },
];

export function FeaturesPage() {
  return (
    <PublicLayout>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5B3DF5]">
            Platform Features
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#14122B]">
            Every tool needed to report and resolve campus issues cleanly.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Designed around fast student submission, offline campus reliability, and structured
            administrative accountability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-[#5B3DF5] flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg font-bold text-[#14122B]">{feat.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link
            to="/login?role=student"
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl transition-colors"
          >
            <span>Open Student Portal</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            to="/login?role=admin"
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#14122B] bg-white border border-slate-200 hover:border-[#5B3DF5] rounded-xl transition-colors"
          >
            <span>Admin Portal</span>
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
