import { ArrowRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';
import { TrackComplaintCard } from '../../components/TrackComplaintCard';

export function TrackComplaintPage() {
  const { code } = useParams<{ code?: string }>();
  const initialCode = code ? decodeURIComponent(code).toUpperCase() : 'SPK2026001';

  return (
    <PublicLayout>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5B3DF5]">
            Live Status Lookup
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[#14122B]">
            Track Campus Grievance
          </h1>
          <p className="text-sm text-slate-600">
            Enter a SPARK Desk ticket code to check its live 3-stage resolution timeline and
            administrator remarks.
          </p>
        </div>

        <TrackComplaintCard key={initialCode} initialCode={initialCode} />

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            Want to submit a new grievance or view all your filed tickets?
          </p>
          <Link
            to="/login?role=student"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl shrink-0 self-start sm:self-auto"
          >
            <span>Open Student Portal</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
