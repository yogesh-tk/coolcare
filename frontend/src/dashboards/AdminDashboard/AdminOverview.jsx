import { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  HardHat,
  IndianRupee,
  Snowflake,
  Star,
  Users,
  Wrench
} from 'lucide-react';
import { toast } from 'react-toastify';
import { adminService } from '../../services/domainServices';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';

const AdminOverview = () => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getOverview()
      .then((res) => setOverview(res.data))
      .catch(() => toast.error('Failed to load admin overview.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
      </div>
    );
  }

  const s = overview?.stats || {};
  const chart = overview?.monthlyChart || [];
  const maxBar = Math.max(...chart.map((c) => c.count), 1);

  const cards = [
    { label: 'Total Customers', val: s.totalCustomers || 0, icon: Users, bg: 'from-blue-600 to-sky-400' },
    { label: 'Total Workers', val: s.totalWorkers || 0, icon: HardHat, bg: 'from-cyan-600 to-teal-400' },
    { label: 'Total Complaints', val: s.totalComplaints || 0, icon: ClipboardList, bg: 'from-indigo-600 to-blue-400' },
    { label: 'Pending Complaints', val: s.pendingComplaints || 0, icon: Clock, bg: 'from-amber-500 to-yellow-400' },
    { label: 'Assigned Jobs', val: s.assignedJobs || 0, icon: Wrench, bg: 'from-sky-600 to-indigo-400' },
    { label: 'Ongoing Services', val: s.ongoingServices || 0, icon: Snowflake, bg: 'from-violet-600 to-purple-400' },
    { label: 'Completed Services', val: s.completedServices || 0, icon: CheckCircle2, bg: 'from-emerald-600 to-green-400' },
    { label: 'Total Revenue', val: formatCurrency(s.totalRevenue || 0), icon: IndianRupee, bg: 'from-rose-600 to-orange-400' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Welcome, Administrator</h2>
        <p className="cc-text-muted text-sm">
          Real-time operations overview across customers, technicians, complaints, and revenue.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="cc-surface cc-border flex items-center gap-3.5 rounded-2xl border p-4 shadow-xs">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${c.bg} text-white`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold">{c.val}</h3>
                <span className="cc-text-muted text-xs">{c.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Monthly Chart */}
        <div className="cc-surface cc-border rounded-2xl border p-5 shadow-xs lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            <h3 className="font-display text-base font-bold">Monthly Service Requests (Last 6 Months)</h3>
          </div>
          <div className="flex h-52 items-end gap-4 pt-6">
            {chart.map((bar) => (
              <div key={bar.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div
                  className="relative flex w-full max-w-11 items-start justify-center rounded-t-lg bg-linear-to-b from-sky-400 to-blue-600 transition-all"
                  style={{ height: `${Math.max(8, (bar.count / maxBar) * 100)}%` }}
                >
                  <span className="absolute -top-5 text-xs font-bold">{bar.count}</span>
                </div>
                <span className="cc-text-muted text-[11px]">{bar.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="cc-surface cc-border rounded-2xl border p-5 shadow-xs lg:col-span-6">
          <h3 className="font-display mb-4 text-base font-bold">Recent Activities</h3>
          <div className="space-y-3">
            {(overview?.recentActivities || []).length === 0 ? (
              <p className="cc-text-muted py-8 text-center text-sm">No recent activities yet.</p>
            ) : (
              overview.recentActivities.map((act) => (
                <div key={act._id} className="cc-surface-2 cc-border flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold">
                      <span className="text-blue-600">{act.complaintId}</span> • {act.title}
                    </p>
                    <p className="cc-text-muted mt-0.5">
                      {act.customerId?.fullName || 'Customer'} • Worker:{' '}
                      {act.assignedWorkerId?.fullName || 'Unassigned'} • {formatDate(act.updatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={act.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Reviews Snapshot */}
      <div className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
        <h3 className="font-display mb-3 text-base font-bold">Recent Customer Reviews</h3>
        {(overview?.recentReviews || []).length === 0 ? (
          <p className="cc-text-muted text-sm">No customer reviews submitted yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {overview.recentReviews.map((rev) => (
              <div key={rev._id} className="cc-surface-2 cc-border rounded-xl border p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong>{rev.customerId?.fullName}</strong>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-amber-400" /> {rev.rating}/5
                  </span>
                </div>
                <p className="cc-text-muted mt-1">{rev.description}</p>
                <p className="mt-1.5 text-[11px] font-semibold text-blue-600">
                  {rev.complaintId?.complaintId} • Worker: {rev.workerId?.fullName || '-'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOverview;
