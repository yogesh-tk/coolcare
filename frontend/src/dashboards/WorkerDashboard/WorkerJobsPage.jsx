import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Phone, Play, Receipt, ThumbsUp } from 'lucide-react';
import { toast } from 'react-toastify';
import { workerService } from '../../services/domainServices';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import BillGeneratorModal from '../../components/BillGeneratorModal';
import { formatDate, getAssetUrl } from '../../utils/formatters';

const WorkerJobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [billingJob, setBillingJob] = useState(null);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const res = await workerService.getDashboard();
      setJobs(res.data?.jobs || []);
    } catch {
      toast.error('Failed to load assigned jobs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleStatusChange = async (jobId, status) => {
    const workNotes =
      status === 'Work Completed' ? window.prompt('Enter work summary notes (optional):') || '' : undefined;
    try {
      const res = await workerService.updateJobStatus(jobId, { status, workNotes });
      toast.success(res.message);
      loadJobs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Assigned Jobs</h2>
        <p className="cc-text-muted text-sm">
          Accept assignments, update work progress, and generate service bills upon completion.
        </p>
      </div>

      {loading ? (
        <p className="cc-text-muted py-10 text-center text-sm">Loading your jobs...</p>
      ) : jobs.length === 0 ? (
        <div className="cc-surface cc-border cc-text-muted rounded-2xl border py-12 text-center text-sm">
          No jobs assigned to you right now.
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div key={job._id} className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-blue-600">{job.complaintId}</span>
                    <StatusBadge status={job.status} />
                    <PriorityBadge priority={job.priority} />
                  </div>
                  <h3 className="font-display mt-1 text-lg font-bold">{job.title}</h3>
                  <p className="cc-text-muted text-xs">
                    {job.acBrandName} {job.acModelName} ({job.acType}, {job.acCapacity}) • Scheduled:{' '}
                    {formatDate(job.preferredDate)} at {job.preferredTime}
                  </p>
                </div>

                {/* Action buttons based on workflow status */}
                <div className="flex flex-wrap gap-2">
                  {job.status === 'Assigned' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(job._id, 'Worker Accepted')}
                      className="cc-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" /> Accept Job
                    </button>
                  )}

                  {['Assigned', 'Worker Accepted'].includes(job.status) && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(job._id, 'In Progress')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700"
                    >
                      <Play className="h-3.5 w-3.5" /> Start Work
                    </button>
                  )}

                  {['Worker Accepted', 'In Progress'].includes(job.status) && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(job._id, 'Work Completed')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
                    </button>
                  )}

                  {['In Progress', 'Work Completed'].includes(job.status) && !job.bill && (
                    <button
                      type="button"
                      onClick={() => setBillingJob(job)}
                      className="cc-surface-2 cc-border inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold hover:border-blue-600"
                    >
                      <Receipt className="h-3.5 w-3.5 text-blue-600" /> Generate Bill
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-3 text-sm">{job.description}</p>

              {job.images?.length > 0 && (
                <img
                  src={getAssetUrl(job.images[0])}
                  alt="Issue"
                  className="mt-3 h-32 rounded-xl border object-cover"
                />
              )}

              <div className="cc-surface-2 cc-border mt-4 grid gap-3 rounded-xl border p-3.5 text-xs sm:grid-cols-2">
                <div>
                  <span className="cc-text-muted block">Customer</span>
                  <strong>{job.customerId?.fullName}</strong>
                  <div className="mt-0.5 flex items-center gap-1 text-blue-600">
                    <Phone className="h-3 w-3" /> {job.customerId?.mobile}
                  </div>
                </div>
                <div>
                  <span className="cc-text-muted block">Service Address</span>
                  <div className="flex items-start gap-1">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <span>{job.serviceAddress}</span>
                  </div>
                </div>
              </div>

              {job.bill && (
                <div className="cc-frost mt-3 rounded-xl px-3.5 py-2 text-xs font-semibold text-blue-700">
                  Bill {job.bill.billNumber} submitted • Approval Status: {job.bill.approvalStatus}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {billingJob && (
        <BillGeneratorModal
          complaint={billingJob}
          onClose={() => setBillingJob(null)}
          onSaved={loadJobs}
        />
      )}
    </div>
  );
};

export default WorkerJobsPage;
