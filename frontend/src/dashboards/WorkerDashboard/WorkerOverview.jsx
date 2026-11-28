import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CheckCircle2, Clock, Snowflake, Wrench } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { workerService } from '../../services/domainServices';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

const WorkerOverview = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    workerService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch(() => toast.error('Failed to load worker overview.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
      </div>
    );
  }

  const s = data?.stats || {};
  const cards = [
    { label: 'Total Assigned Jobs', val: s.totalAssigned || 0, icon: Briefcase, bg: 'from-blue-600 to-sky-400' },
    { label: 'Pending Acceptance', val: s.pendingJobs || 0, icon: Clock, bg: 'from-amber-500 to-yellow-400' },
    { label: 'Accepted Jobs', val: s.acceptedJobs || 0, icon: Wrench, bg: 'from-indigo-600 to-blue-400' },
    { label: 'In Progress', val: s.inProgressJobs || 0, icon: Snowflake, bg: 'from-violet-600 to-purple-400' },
    { label: 'Completed Jobs', val: s.completedJobs || 0, icon: CheckCircle2, bg: 'from-emerald-600 to-teal-400' }
  ];

  const recentJobs = (data?.jobs || []).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">Welcome, {user?.fullName}</h2>
          <p className="cc-text-muted text-sm">
            View your assigned AC service jobs, update progress, and submit itemized service bills.
          </p>
        </div>
        <Link
          to="/worker/jobs"
          className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          View All Jobs <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="cc-surface cc-border flex items-center gap-3.5 rounded-2xl border p-4 shadow-xs">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${c.bg} text-white`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold">{c.val}</h3>
                <span className="cc-text-muted text-xs">{c.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
        <h3 className="font-display mb-4 text-base font-bold">Recent Assigned Jobs</h3>
        {recentJobs.length === 0 ? (
          <p className="cc-text-muted py-8 text-center text-sm">No jobs assigned to you yet.</p>
        ) : (
          <div className="space-y-3">
            {recentJobs.map((job) => (
              <div key={job._id} className="cc-surface-2 cc-border flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-blue-600">{job.complaintId}</span>
                    <PriorityBadge priority={job.priority} />
                  </div>
                  <p className="font-semibold">{job.title}</p>
                  <p className="cc-text-muted text-xs">
                    {job.customerId?.fullName} ({job.customerId?.mobile}) • {job.acBrandName} {job.acModelName} •{' '}
                    {formatDate(job.preferredDate)}
                  </p>
                </div>
                <StatusBadge status={job.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkerOverview;
