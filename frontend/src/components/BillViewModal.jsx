import { useState } from 'react';
import { Download, Printer, Snowflake, X, CreditCard } from 'lucide-react';
import { toast } from 'react-toastify';
import { billService } from '../services/domainServices';
import { formatCurrency, formatDate } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

const BillViewModal = ({ bill, role, onClose, onUpdated }) => {
  const [payMethod, setPayMethod] = useState('UPI');
  const [txRef, setTxRef] = useState('');
  const [paying, setPaying] = useState(false);

  if (!bill) return null;
  const customer = bill.customerId || {};
  const complaint = bill.complaintId || {};
  const worker = bill.workerId || {};
  const payment = bill.payment || null;

  const handleDownload = async () => {
    try {
      await billService.downloadPDF(bill._id, bill.billNumber);
      toast.success('PDF invoice downloaded.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to download PDF.');
    }
  };

  const handleInitiatePayment = async (e) => {
    e.preventDefault();
    setPaying(true);
    try {
      const res = await billService.initiatePayment({
        billId: bill._id,
        method: payMethod,
        transactionRef: txRef
      });
      toast.info(res.message);
      onUpdated?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not record payment request.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="cc-surface cc-border max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border p-6 shadow-2xl">
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3 cc-border">
          <h3 className="font-display text-lg font-bold">Invoice {bill.billNumber}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {(role !== 'customer' || bill.approvalStatus === 'Approved') && (
              <button
                type="button"
                onClick={handleDownload}
                className="cc-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" /> Download PDF
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="cc-surface-2 cc-border inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-200/50">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="cc-border rounded-xl border p-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4 cc-border">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Snowflake className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold text-blue-600">CoolCare</h2>
                <p className="cc-text-muted text-xs">AC Service Management • Madurai, Tamil Nadu</p>
                <p className="cc-text-muted text-xs">+91 98765 43210 • support@coolcare.com</p>
              </div>
            </div>
            <div className="text-right text-sm">
              <p className="font-display text-base font-bold">{bill.billNumber}</p>
              <p className="cc-text-muted text-xs">Date: {formatDate(bill.createdAt)}</p>
              <div className="mt-1">
                <StatusBadge status={bill.approvalStatus} />
              </div>
            </div>
          </div>

          <div className="my-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="cc-text-muted text-xs font-semibold uppercase">Customer Details</p>
              <p className="font-semibold">{customer.fullName}</p>
              <p className="text-xs">{customer.mobile}</p>
              <p className="cc-text-muted text-xs">{complaint.serviceAddress || customer.address}</p>
            </div>
            <div>
              <p className="cc-text-muted text-xs font-semibold uppercase">Service Details</p>
              <p className="font-semibold">Complaint: {complaint.complaintId}</p>
              <p className="text-xs">
                AC: {complaint.acBrandName} {complaint.acModelName} ({complaint.acCapacity})
              </p>
              <p className="text-xs">Technician: {worker.fullName || 'Admin Direct'}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="cc-surface-2 cc-border border-y text-left text-xs uppercase cc-text-muted">
                  <th className="px-2 py-2">Item</th>
                  <th className="px-2 py-2">Category</th>
                  <th className="px-2 py-2 text-right">Qty</th>
                  <th className="px-2 py-2 text-right">Unit Price</th>
                  <th className="px-2 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {bill.items?.map((it, idx) => (
                  <tr key={idx} className="cc-border border-b">
                    <td className="px-2 py-2">{it.description}</td>
                    <td className="px-2 py-2 text-xs">{it.category}</td>
                    <td className="px-2 py-2 text-right">{it.quantity}</td>
                    <td className="px-2 py-2 text-right">{formatCurrency(it.unitPrice)}</td>
                    <td className="px-2 py-2 text-right font-semibold">{formatCurrency(it.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="cc-surface-2 rounded-xl p-3 text-xs space-y-1">
              <p className="font-bold">Charge Category Breakdown</p>
              <p>Labour Charges: {formatCurrency(bill.labourCharges)}</p>
              <p>Equipment Charges: {formatCurrency(bill.equipmentCharges)}</p>
              <p>Spare Parts: {formatCurrency(bill.sparePartsCharges)}</p>
              <p>Gas Refilling: {formatCurrency(bill.gasRefillingCharges)}</p>
              <p>Additional Charges: {formatCurrency(bill.additionalCharges)}</p>
            </div>
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="cc-text-muted">Subtotal</span>
                <span>{formatCurrency(bill.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="cc-text-muted">GST ({bill.gstPercent}%)</span>
                <span>{formatCurrency(bill.gstAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="cc-text-muted">Discount</span>
                <span className="text-emerald-600">- {formatCurrency(bill.discount)}</span>
              </div>
              <div className="cc-frost flex justify-between rounded-lg px-3 py-2 text-base font-bold text-blue-600">
                <span>Total Payable</span>
                <span>{formatCurrency(bill.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment section for customer */}
        {role === 'customer' && bill.approvalStatus === 'Approved' && (
          <div className="no-print mt-5 rounded-xl border p-4 cc-border cc-surface-2">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-display flex items-center gap-2 text-sm font-bold">
                <CreditCard className="h-4 w-4 text-blue-600" /> Payment Status
              </h4>
              {payment ? <StatusBadge status={payment.status} /> : <StatusBadge status="Pending" />}
            </div>

            {payment?.status === 'Paid' ? (
              <p className="text-sm text-emerald-600 font-medium">
                Paid via {payment.method} on {formatDate(payment.paidAt)} (Ref: {payment.transactionRef || 'Verified Cash'}).
              </p>
            ) : payment?.status === 'Pending' ? (
              <p className="cc-text-muted text-sm">
                A {payment.method} payment request is recorded as <strong>Pending</strong>. It will be marked Paid once verified by our technician/admin.
              </p>
            ) : (
              <form onSubmit={handleInitiatePayment} className="mt-3 grid gap-3 sm:grid-cols-3">
                <select className="cc-input" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Online">Online Payment</option>
                </select>
                <input
                  type="text"
                  className="cc-input"
                  placeholder={payMethod === 'Cash' ? 'Optional receipt note' : 'UPI / Transaction Ref ID'}
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                />
                <button type="submit" disabled={paying} className="cc-btn-primary rounded-lg px-4 py-2 text-sm font-semibold">
                  {paying ? 'Recording...' : 'Submit Payment Request'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BillViewModal;
