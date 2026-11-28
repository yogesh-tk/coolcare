import { useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { toast } from 'react-toastify';
import { billService } from '../../services/domainServices';
import { StatusBadge } from '../../components/StatusBadge';
import BillViewModal from '../../components/BillViewModal';
import { formatCurrency, formatDate } from '../../utils/formatters';

const CustomerBillsPage = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState(null);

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
        <h2 className="font-display text-2xl font-bold">Approved Bills & Payments</h2>
        <p className="cc-text-muted text-sm">
          View admin-approved invoices, download PDFs, and submit payment requests.
        </p>
      </div>

      <div className="cc-surface cc-border overflow-x-auto rounded-2xl border p-5 shadow-xs">
        {loading ? (
          <p className="cc-text-muted py-8 text-center text-sm">Loading invoices...</p>
        ) : bills.length === 0 ? (
          <p className="cc-text-muted py-8 text-center text-sm">No approved bills available yet.</p>
        ) : (
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="cc-border cc-text-muted border-b text-xs uppercase">
                <th className="py-3 pr-3">Invoice #</th>
                <th className="py-3 pr-3">Complaint ID</th>
                <th className="py-3 pr-3">Date</th>
                <th className="py-3 pr-3">Total Amount</th>
                <th className="py-3 pr-3">Payment Status</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <tr key={bill._id} className="cc-border border-b last:border-none">
                  <td className="py-3 pr-3 font-semibold text-blue-600">{bill.billNumber}</td>
                  <td className="py-3 pr-3">{bill.complaintId?.complaintId || '-'}</td>
                  <td className="py-3 pr-3 text-xs">{formatDate(bill.createdAt)}</td>
                  <td className="py-3 pr-3 font-bold">{formatCurrency(bill.totalAmount)}</td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={bill.payment?.status || 'Pending'} />
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedBill(bill)}
                        className="cc-surface-2 cc-border inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                      >
                        <Eye className="h-3.5 w-3.5" /> View / Pay
                      </button>
                      <button
                        type="button"
                        onClick={() => billService.downloadPDF(bill._id, bill.billNumber)}
                        className="cc-btn-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedBill && (
        <BillViewModal
          bill={selectedBill}
          role="customer"
          onClose={() => setSelectedBill(null)}
          onUpdated={loadBills}
        />
      )}
    </div>
  );
};

export default CustomerBillsPage;
