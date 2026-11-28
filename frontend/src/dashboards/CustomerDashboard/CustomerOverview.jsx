import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ListChecks,
  ShieldCheck,
  Snowflake,
  Wrench
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { customerService } from '../../services/domainServices';
import { StatusBadge, PriorityBadge } from '../../components/StatusBadge';
import { STATUS_STEPS, formatCurrency, formatDate } from '../../utils/formatters';

const CustomerOverview = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerService
      .getDashboard()
      .then((res) => setData(res.data))
      .catch(() => toast.error('Failed to load dashboard data.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const reminder = data?.reminder;
  const warranty = data?.warranty;
  const recentHistory = data?.recentHistory || [];
  const activeTracking = data?.activeTracking || [];

  const statCards = [
    { label: 'Total Service Requests', val: stats.totalRequests || 0, icon: ListChecks, bg: 'from-blue-600 to-sky-400' },
    { label: 'Pending Requests', val: stats.pendingRequests || 0, icon: Clock, bg: 'from-amber-500 to-yellow-400' },
    { label: 'Assigned Requests', val: stats.assignedRequests || 0, icon: Wrench, bg: 'from-indigo-600 to-blue-400' },
    { label: 'In Progress', val: stats.inProgressRequests || 0, icon: Snowflake, bg: 'from-violet-600 to-purple-400' },
    { label: 'Completed Services', val: stats.completedServices || 0, icon: CheckCircle2, bg: 'from-emerald-600 to-teal-400' }
  ];

  const reminderTone = !reminder
    ? 'border-l-blue-600'
    : reminder.daysRemaining < 0
      ? 'border-l-red-500'
      : reminder.daysRemaining <= 7
        ? 'border-l-amber-500'
        : 'border-l-blue-600';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Welcome back, {user?.fullName?.split(' ')[0]}
          </h2>
          <p className="cc-text-muted text-sm">Here is a live summary of your AC service activity.</p>
        </div>
        <Link
          to="/customer/new-request"
          className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <AlertTriangle className="h-4 w-4" /> Raise Complaint / Request
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((c) => {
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

      {/* Maintenance Reminder Banner */}
      <div className={`cc-surface cc-border flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-l-4 p-5 shadow-xs ${reminderTone}`}>
        <div className="flex items-center gap-4">
          <div className="cc-frost flex h-12 w-12 items-center justify-center rounded-full text-blue-600">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div>
            {reminder ? (
              <>
                <h4 className="font-display font-bold">
                  Next 6-Month Maintenance: {formatDate(reminder.nextServiceDate)}
                </h4>
                <p className="cc-text-muted text-xs">
                  {reminder.daysRemaining < 0
                    ? `${Math.abs(reminder.daysRemaining)} days overdue`
                    : `${reminder.daysRemaining} days remaining`}{' '}
                  • Last serviced on {formatDate(reminder.lastServiceDate)}
                </p>
              </>
            ) : (
              <>
                <h4 className="font-display font-bold">No completed service cycle yet</h4>
                <p className="cc-text-muted text-xs">
                  Submit your first AC service request to start tracking your 6-month maintenance cycle.
                </p>
              </>
            )}
          </div>
        </div>
        <Link to="/customer/new-request" className="cc-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">
          Book Service
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Service History */}
        <div className="cc-surface cc-border rounded-2xl border p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Recent Service History</h3>
            <Link to="/customer/tracking" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="cc-border cc-text-muted border-b text-xs uppercase">
                  <th className="py-2.5 pr-3">Complaint ID</th>
                  <th className="py-2.5 pr-3">AC Unit</th>
                  <th className="py-2.5 pr-3">Worker</th>
                  <th className="py-2.5 pr-3">Bill</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentHistory.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="cc-text-muted py-8 text-center text-sm">
                      No service requests yet.
                    </td>
                  </tr>
                ) : (
                  recentHistory.map((item) => (
                    <tr key={item._id} className="cc-border border-b last:border-none">
                      <td className="py-3 pr-3 font-semibold text-blue-600">{item.complaintId}</td>
                      <td className="py-3 pr-3">
                        <div className="font-medium">{item.acBrandName}</div>
                        <div className="cc-text-muted text-xs">{item.acModelName || item.problemCategory}</div>
                      </td>
                      <td className="py-3 pr-3 text-xs">{item.worker?.fullName || 'Not assigned'}</td>
                      <td className="py-3 pr-3 text-xs font-semibold">
                        {item.billAmount ? formatCurrency(item.billAmount) : '-'}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={item.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Service Tracking & Warranty */}
        <div className="cc-surface cc-border rounded-2xl border p-5 shadow-xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Live Request Tracking</h3>
            <Link to="/customer/tracking" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
              Details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="cc-surface-2 cc-border mb-4 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4 text-blue-600" /> AC Warranty Status
            </span>
            {warranty?.active ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-700">
                Active until {formatDate(warranty.expiryDate)}
              </span>
            ) : warranty?.label === 'Expired' ? (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-semibold text-red-700">
                Expired on {formatDate(warranty.expiryDate)}
              </span>
            ) : (
              <span className="rounded-full bg-slate-200 px-2.5 py-0.5 font-semibold text-slate-700">
                No installation date
              </span>
            )}
          </div>

          <div className="space-y-4">
            {activeTracking.length === 0 ? (
              <p className="cc-text-muted py-6 text-center text-sm">No active complaints or requests.</p>
            ) : (
              activeTracking.map((c) => {
                const idx = Math.max(0, STATUS_STEPS.indexOf(c.status));
                const pct = c.status === 'Rejected' ? 100 : ((idx + 1) / STATUS_STEPS.length) * 100;
                return (
                  <div key={c._id} className="cc-border border-b pb-3.5 last:border-none last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{c.title}</span>
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <div className="cc-text-muted mt-0.5 flex items-center justify-between text-xs">
                      <span>{c.complaintId}</span>
                      <span>{c.status}</span>
                    </div>
                    <div className="cc-surface-2 mt-2 h-2 overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full ${
                          c.status === 'Rejected' ? 'bg-red-500' : 'bg-linear-to-r from-blue-600 to-sky-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerOverview;
