import { useEffect, useState } from 'react';
import { Check, Receipt, Search, UserPlus, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { adminService, complaintService } from '../../services/domainServices';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import BillGeneratorModal from '../../components/BillGeneratorModal';
import { STATUS_STEPS, formatDate, getAssetUrl } from '../../utils/formatters';

const AdminComplaintsPage = () => {
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [assignModalComplaint, setAssignModalComplaint] = useState(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [assignRemarks, setAssignRemarks] = useState('');
  const [billingComplaint, setBillingComplaint] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cmpRes, wrkRes] = await Promise.all([
        complaintService.getAllComplaintsAdmin({
          status: statusFilter,
          priority: priorityFilter,
          search
        }),
        adminService.getWorkers()
      ]);
      setComplaints(cmpRes.data || []);
      setWorkers((wrkRes.data || []).filter((w) => w.isActive));
    } catch {
      toast.error('Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, priorityFilter]);

  const handleDecision = async (id, action) => {
    try {
      const res = await complaintService.decideComplaint(id, { action });
      toast.success(res.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedWorkerId) return toast.error('Please select a worker.');
    try {
      const res = await complaintService.assignWorker(assignModalComplaint._id, {
        workerId: selectedWorkerId,
        adminRemarks: assignRemarks
      });
      toast.success(res.message);
      setAssignModalComplaint(null);
      setSelectedWorkerId('');
      setAssignRemarks('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Worker assignment failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Complaint & Service Management</h2>
        <p className="cc-text-muted text-sm">
          Approve, reject, assign technicians, and generate invoices for customer complaints.
        </p>
      </div>

      {/* Search & Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadData();
        }}
        className="cc-surface cc-border flex flex-wrap gap-3 rounded-2xl border p-4"
      >
        <div className="relative min-w-56 flex-1">
          <Search className="cc-text-muted absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            className="cc-input pl-9"
            placeholder="Search Complaint ID, title, brand..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="cc-input max-w-44"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="All">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Urgent">Urgent</option>
        </select>
        <select
          className="cc-input max-w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          {STATUS_STEPS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
          <option value="Rejected">Rejected</option>
        </select>
        <button type="submit" className="cc-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">
          Search
        </button>
      </form>

      {loading ? (
        <div className="cc-text-muted py-12 text-center text-sm">Loading complaints...</div>
      ) : complaints.length === 0 ? (
        <div className="cc-surface cc-border cc-text-muted rounded-2xl border py-12 text-center text-sm">
          No complaints match your filters.
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div key={c._id} className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-blue-600">{c.complaintId}</span>
                    <StatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                  </div>
                  <h3 className="font-display mt-1 text-lg font-bold">{c.title}</h3>
                  <p className="cc-text-muted text-xs">
                    Customer: <strong>{c.customerId?.fullName}</strong> ({c.customerId?.mobile}) •{' '}
                    {c.acBrandName} {c.acModelName} ({c.acType}, {c.acCapacity}) •{' '}
                    Preferred: {formatDate(c.preferredDate)} {c.preferredTime}
                  </p>
                  <p className="cc-text-muted mt-0.5 text-xs">Address: {c.serviceAddress}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {c.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDecision(c._id, 'approve')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(c._id, 'reject')}
                        className="inline-flex items-center gap-1 rounded-xl bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}

                  {c.status !== 'Rejected' && c.status !== 'Closed' && (
                    <button
                      type="button"
                      onClick={() => {
                        setAssignModalComplaint(c);
                        setSelectedWorkerId(c.assignedWorkerId?._id || '');
                        setAssignRemarks(c.adminRemarks || '');
                      }}
                      className="cc-btn-primary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                    >
                      <UserPlus className="h-3.5 w-3.5" />{' '}
                      {c.assignedWorkerId ? 'Reassign Worker' : 'Assign Worker'}
                    </button>
                  )}

                  {!c.bill && c.status !== 'Rejected' && (
                    <button
                      type="button"
                      onClick={() => setBillingComplaint(c)}
                      className="cc-surface-2 cc-border inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold hover:border-blue-600"
                    >
                      <Receipt className="h-3.5 w-3.5 text-blue-600" /> Generate Bill
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-3 text-sm">{c.description}</p>

              {c.images?.length > 0 && (
                <img
                  src={getAssetUrl(c.images[0])}
                  alt="Complaint upload"
                  className="mt-3 h-32 rounded-xl border object-cover"
                />
              )}

              <div className="cc-surface-2 cc-border mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs">
                <span>
                  Assigned Technician:{' '}
                  <strong>
                    {c.assignedWorkerId
                      ? `${c.assignedWorkerId.fullName} (${c.assignedWorkerId.mobile})`
                      : 'Unassigned'}
                  </strong>
                </span>
                {c.bill && (
                  <span className="font-semibold text-blue-600">
                    Bill {c.bill.billNumber} ({c.bill.approvalStatus})
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assign Worker Modal */}
      {assignModalComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="cc-surface cc-border w-full max-w-md rounded-2xl border p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold">
              Assign Technician to {assignModalComplaint.complaintId}
            </h3>
            <p className="cc-text-muted mt-1 text-xs">
              {assignModalComplaint.acBrandName} {assignModalComplaint.acModelName} •{' '}
              {assignModalComplaint.problemCategory}
            </p>
            <form onSubmit={handleAssignSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Select Worker</label>
                <select
                  className="cc-input"
                  value={selectedWorkerId}
                  onChange={(e) => setSelectedWorkerId(e.target.value)}
                  required
                >
                  <option value="">Choose technician...</option>
                  {workers.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.fullName} — {w.specialization} ({w.availability}, Active Jobs: {w.activeJobs})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Admin Instructions (optional)</label>
                <textarea
                  rows="2"
                  className="cc-input"
                  placeholder="Any special notes for the technician..."
                  value={assignRemarks}
                  onChange={(e) => setAssignRemarks(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignModalComplaint(null)}
                  className="cc-surface-2 cc-border rounded-xl border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="cc-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {billingComplaint && (
        <BillGeneratorModal
          complaint={billingComplaint}
          isAdmin
          onClose={() => setBillingComplaint(null)}
          onSaved={loadData}
        />
      )}
    </div>
  );
};

export default AdminComplaintsPage;
