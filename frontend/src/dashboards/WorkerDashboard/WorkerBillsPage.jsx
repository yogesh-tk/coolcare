import { useEffect, useState } from 'react';
import { Download, Eye, PenLine } from 'lucide-react';
import { toast } from 'react-toastify';
import { billService } from '../../services/domainServices';
import { StatusBadge } from '../../components/StatusBadge';
import BillGeneratorModal from '../../components/BillGeneratorModal';
import BillViewModal from '../../components/BillViewModal';
import { formatCurrency, formatDate } from '../../utils/formatters';

const WorkerBillsPage = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewBill, setViewBill] = useState(null);
  const [editBill, setEditBill] = useState(null);

  const loadBills = async () => {
    setLoading(true);
    try {
      const res = await billService.listBills();
      setBills(res.data || []);
    } catch {
      toast.error('Failed to load bills.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBills();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">My Submitted Bills</h2>
        <p className="cc-text-muted text-sm">
          Track admin approval status for your service bills. Rejected or pending bills can be revised before approval.
        </p>
      </div>

      <div className="cc-surface cc-border overflow-x-auto rounded-2xl border p-5 shadow-xs">
        {loading ? (
          <p className="cc-text-muted py-8 text-center text-sm">Loading bills...</p>
        ) : bills.length === 0 ? (
          <p className="cc-text-muted py-8 text-center text-sm">No bills submitted yet.</p>
        ) : (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="cc-border cc-text-muted border-b text-xs uppercase">
                <th className="py-3 pr-3">Invoice #</th>
                <th className="py-3 pr-3">Complaint</th>
                <th className="py-3 pr-3">Customer</th>
                <th className="py-3 pr-3">Date</th>
                <th className="py-3 pr-3">Total</th>
                <th className="py-3 pr-3">Admin Status</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={b._id} className="cc-border border-b last:border-none">
                  <td className="py-3 pr-3 font-semibold text-blue-600">{b.billNumber}</td>
                  <td className="py-3 pr-3 text-xs">{b.complaintId?.complaintId}</td>
                  <td className="py-3 pr-3 text-xs">{b.customerId?.fullName}</td>
                  <td className="py-3 pr-3 text-xs">{formatDate(b.createdAt)}</td>
                  <td className="py-3 pr-3 font-bold">{formatCurrency(b.totalAmount)}</td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={b.approvalStatus} />
                    {b.rejectionReason && (
                      <p className="mt-1 text-[11px] text-red-500">{b.rejectionReason}</p>
                    )}
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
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
                      {b.approvalStatus !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => setEditBill(b)}
                          className="cc-surface-2 cc-border rounded-lg border p-1.5"
                          title="Edit bill"
                        >
                          <PenLine className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editBill && (
        <BillGeneratorModal
          complaint={{ ...editBill.complaintId, customerId: editBill.customerId }}
          existingBill={editBill}
          onClose={() => setEditBill(null)}
          onSaved={loadBills}
        />
      )}

      {viewBill && (
        <BillViewModal bill={viewBill} role="worker" onClose={() => setViewBill(null)} onUpdated={loadBills} />
      )}
    </div>
  );
};

export default WorkerBillsPage;
