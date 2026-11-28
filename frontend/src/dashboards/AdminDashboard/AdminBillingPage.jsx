import { useEffect, useState } from 'react';
import { Check, Download, Eye, PenLine, Plus, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { billService, complaintService } from '../../services/domainServices';
import { StatusBadge } from '../../components/StatusBadge';
import BillGeneratorModal from '../../components/BillGeneratorModal';
import BillViewModal from '../../components/BillViewModal';
import { formatCurrency, formatDate } from '../../utils/formatters';

const AdminBillingPage = () => {
  const [bills, setBills] = useState([]);
  const [payments, setPayments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const [viewBill, setViewBill] = useState(null);
  const [editBillTarget, setEditBillTarget] = useState(null);
  const [newBillPickerOpen, setNewBillPickerOpen] = useState(false);
  const [selectedComplaintId, setSelectedComplaintId] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [billRes, payRes, cmpRes] = await Promise.all([
        billService.listBills({ approvalStatus: statusFilter }),
        billService.listPayments(),
        complaintService.getAllComplaintsAdmin({})
      ]);
      setBills(billRes.data || []);
      setPayments(payRes.data || []);
      setComplaints((cmpRes.data || []).filter((c) => !c.bill && c.status !== 'Rejected'));
    } catch {
      toast.error('Failed to load billing records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const handleApproval = async (billId, action) => {
    try {
      const reason = action === 'reject' ? window.prompt('Enter rejection reason (optional):') || 'Revision required' : '';
      const res = await billService.approveOrReject(billId, { action, rejectionReason: reason });
      toast.success(res.message);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval update failed.');
    }
  };

  const handleConfirmPayment = async (paymentId, status) => {
    try {
      const res = await billService.confirmPayment(paymentId, { status });
      toast.success(res.message);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update payment status.');
    }
  };

  const selectedComplaintForNew = complaints.find((c) => c._id === selectedComplaintId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">Bill Management & Payments</h2>
          <p className="cc-text-muted text-sm">
            Review worker-submitted bills, generate invoices independently, download PDFs, and verify payments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (complaints.length === 0) {
              toast.info('All active complaints already have bills.');
              return;
            }
            setSelectedComplaintId(complaints[0]._id);
            setNewBillPickerOpen(true);
          }}
          className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" /> Generate Admin Bill
        </button>
      </div>

      {/* Bills Table */}
      <div className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold">Invoices</h3>
          <select
            className="cc-input max-w-44"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Approvals</option>
            <option value="Pending">Pending Approval</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <p className="cc-text-muted py-8 text-center text-sm">Loading bills...</p>
          ) : bills.length === 0 ? (
            <p className="cc-text-muted py-8 text-center text-sm">No bills found.</p>
          ) : (
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="cc-border cc-text-muted border-b text-xs uppercase">
                  <th className="py-3 pr-3">Invoice #</th>
                  <th className="py-3 pr-3">Complaint</th>
                  <th className="py-3 pr-3">Customer</th>
                  <th className="py-3 pr-3">Worker</th>
                  <th className="py-3 pr-3">Total</th>
                  <th className="py-3 pr-3">Approval</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((b) => (
                  <tr key={b._id} className="cc-border border-b last:border-none">
                    <td className="py-3 pr-3 font-semibold text-blue-600">{b.billNumber}</td>
                    <td className="py-3 pr-3 text-xs">{b.complaintId?.complaintId}</td>
                    <td className="py-3 pr-3 text-xs">{b.customerId?.fullName}</td>
                    <td className="py-3 pr-3 text-xs">{b.workerId?.fullName || 'Admin Direct'}</td>
                    <td className="py-3 pr-3 font-bold">{formatCurrency(b.totalAmount)}</td>
                    <td className="py-3 pr-3">
                      <StatusBadge status={b.approvalStatus} />
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewBill(b)}
                          className="cc-surface-2 cc-border rounded-lg border p-1.5"
                          title="View bill"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => billService.downloadPDF(b._id, b.billNumber)}
                          className="cc-surface-2 cc-border rounded-lg border p-1.5 text-blue-600"
                          title="Download PDF"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        {b.payment?.status !== 'Paid' && (
                          <button
                            type="button"
                            onClick={() => setEditBillTarget(b)}
                            className="cc-surface-2 cc-border rounded-lg border p-1.5"
                            title="Edit bill"
                          >
                            <PenLine className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {b.approvalStatus === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApproval(b._id, 'approve')}
                              className="rounded-lg bg-emerald-600 p-1.5 text-white"
                              title="Approve bill"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproval(b._id, 'reject')}
                              className="rounded-lg bg-red-500 p-1.5 text-white"
                              title="Reject bill"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Payment Verification Table */}
      <div className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
        <h3 className="font-display mb-4 text-base font-bold">Payment Verification Queue</h3>
        <div className="overflow-x-auto">
          {payments.length === 0 ? (
            <p className="cc-text-muted py-6 text-center text-sm">No payment records yet.</p>
          ) : (
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="cc-border cc-text-muted border-b text-xs uppercase">
                  <th className="py-2.5 pr-3">Invoice</th>
                  <th className="py-2.5 pr-3">Customer</th>
                  <th className="py-2.5 pr-3">Method</th>
                  <th className="py-2.5 pr-3">Ref</th>
                  <th className="py-2.5 pr-3">Amount</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5">Verify</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id} className="cc-border border-b last:border-none">
                    <td className="py-2.5 pr-3 font-semibold text-blue-600">{p.billId?.billNumber}</td>
                    <td className="py-2.5 pr-3 text-xs">{p.customerId?.fullName}</td>
                    <td className="py-2.5 pr-3 text-xs">{p.method}</td>
                    <td className="py-2.5 pr-3 text-xs">{p.transactionRef || '-'}</td>
                    <td className="py-2.5 pr-3 font-bold">{formatCurrency(p.amount)}</td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-2.5">
                      {p.status === 'Pending' ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmPayment(p._id, 'Paid')}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Confirm Paid
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmPayment(p._id, 'Failed')}
                            className="rounded-lg bg-red-500 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Mark Failed
                          </button>
                        </div>
                      ) : (
                        <span className="cc-text-muted text-xs">{formatDate(p.paidAt || p.updatedAt)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Complaint selector for new Admin bill */}
      {newBillPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="cc-surface cc-border w-full max-w-md rounded-2xl border p-6 shadow-2xl">
            <h3 className="font-display mb-3 text-lg font-bold">Select Complaint for Billing</h3>
            <select
              className="cc-input"
              value={selectedComplaintId}
              onChange={(e) => setSelectedComplaintId(e.target.value)}
            >
              {complaints.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.complaintId} — {c.customerId?.fullName} ({c.title})
                </option>
              ))}
            </select>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewBillPickerOpen(false)}
                className="cc-surface-2 cc-border rounded-xl border px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewBillPickerOpen(false);
                }}
                className="cc-btn-primary rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {!newBillPickerOpen && selectedComplaintForNew && selectedComplaintId && (
        <BillGeneratorModal
          complaint={selectedComplaintForNew}
          isAdmin
          onClose={() => setSelectedComplaintId('')}
          onSaved={loadAll}
        />
      )}

      {editBillTarget && (
        <BillGeneratorModal
          complaint={{
            ...editBillTarget.complaintId,
            customerId: editBillTarget.customerId
          }}
          existingBill={editBillTarget}
          isAdmin
          onClose={() => setEditBillTarget(null)}
          onSaved={loadAll}
        />
      )}

      {viewBill && (
        <BillViewModal bill={viewBill} role="admin" onClose={() => setViewBill(null)} onUpdated={loadAll} />
      )}
    </div>
  );
};

export default AdminBillingPage;
