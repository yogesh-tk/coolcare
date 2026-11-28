import { useEffect, useState } from 'react';
import { Download, Eye, Phone, Search, Table2, GitCommitHorizontal, UserCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import { billService, complaintService } from '../../services/domainServices';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import BillViewModal from '../../components/BillViewModal';
import { STATUS_STEPS, formatCurrency, formatDate, getAssetUrl } from '../../utils/formatters';

const ServiceTrackingPage = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [selectedBill, setSelectedBill] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await complaintService.getMyComplaints({ status: statusFilter, search });
      setComplaints(res.data || []);
    } catch {
      toast.error('Failed to load service tracking.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">Service Tracking & History</h2>
          <p className="cc-text-muted text-sm">
            Follow every request from Pending to Closed, view worker contact info, and download approved bills.
          </p>
        </div>

        <div className="cc-surface cc-border inline-flex rounded-xl border p-1">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'cards' ? 'bg-blue-600 text-white' : 'cc-text-muted'
            }`}
          >
            <GitCommitHorizontal className="h-3.5 w-3.5" /> Tracking View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'table' ? 'bg-blue-600 text-white' : 'cc-text-muted'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" /> History Table
          </button>
        </div>
      </div>

      {/* Filters */}
      <form onSubmit={handleSearchSubmit} className="cc-surface cc-border flex flex-wrap gap-3 rounded-2xl border p-4">
        <div className="relative flex-1 min-w-52">
          <Search className="cc-text-muted absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            className="cc-input pl-9"
            placeholder="Search by Complaint ID, brand, model or title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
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
          Filter
        </button>
      </form>

      {loading ? (
        <div className="cc-text-muted py-12 text-center text-sm">Loading service records...</div>
      ) : complaints.length === 0 ? (
        <div className="cc-surface cc-border cc-text-muted rounded-2xl border py-12 text-center text-sm">
          No service requests match your filters.
        </div>
      ) : viewMode === 'table' ? (
        <div className="cc-surface cc-border overflow-x-auto rounded-2xl border p-4 shadow-xs">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="cc-border cc-text-muted border-b text-xs uppercase">
                <th className="py-3 pr-3">Complaint ID</th>
                <th className="py-3 pr-3">AC Brand & Model</th>
                <th className="py-3 pr-3">Service Date</th>
                <th className="py-3 pr-3">Worker Name</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3 pr-3">Bill Amount</th>
                <th className="py-3">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c._id} className="cc-border border-b last:border-none">
                  <td className="py-3 pr-3 font-semibold text-blue-600">{c.complaintId}</td>
                  <td className="py-3 pr-3">
                    {c.acBrandName} {c.acModelName}
                  </td>
                  <td className="py-3 pr-3 text-xs">{formatDate(c.preferredDate)}</td>
                  <td className="py-3 pr-3 text-xs">{c.assignedWorkerId?.fullName || '-'}</td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-3 pr-3 font-semibold">
                    {c.bill ? formatCurrency(c.bill.totalAmount) : '-'}
                  </td>
                  <td className="py-3">
                    {c.bill ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBill({ ...c.bill, customerId: { fullName: 'You' }, complaintId: c, workerId: c.assignedWorkerId })}
                          className="cc-surface-2 cc-border inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        <button
                          type="button"
                          onClick={() => billService.downloadPDF(c.bill._id, c.bill.billNumber)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </button>
                      </div>
                    ) : (
                      <span className="cc-text-muted text-xs">Not ready</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => {
            const stepIndex = STATUS_STEPS.indexOf(c.status);
            return (
              <div key={c._id} className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-blue-600">{c.complaintId}</span>
                      <StatusBadge status={c.status} />
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <h3 className="font-display mt-1.5 text-lg font-bold">{c.title}</h3>
                    <p className="cc-text-muted text-xs">
                      {c.acBrandName} {c.acModelName} • {c.acType} • {c.acCapacity} • Scheduled{' '}
                      {formatDate(c.preferredDate)} at {c.preferredTime}
                    </p>
                  </div>

                  {c.bill && (
                    <div className="cc-frost cc-border rounded-xl border px-4 py-2.5 text-right">
                      <span className="cc-text-muted block text-[11px]">Approved Bill ({c.bill.billNumber})</span>
                      <strong className="font-display text-base text-blue-600">
                        {formatCurrency(c.bill.totalAmount)}
                      </strong>
                      <div className="mt-1.5 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => billService.downloadPDF(c.bill._id, c.bill.billNumber)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Download className="h-3 w-3" /> Download Bill
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-sm">{c.description}</p>

                {c.images?.length > 0 && (
                  <img
                    src={getAssetUrl(c.images[0])}
                    alt="Complaint attachment"
                    className="mt-3 h-36 rounded-xl border object-cover cc-border"
                  />
                )}

                {c.assignedWorkerId && (
                  <div className="cc-surface-2 cc-border mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-blue-600" />
                      <span>
                        Assigned Technician: <strong>{c.assignedWorkerId.fullName}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-semibold text-blue-600">
                      <Phone className="h-3.5 w-3.5" /> {c.assignedWorkerId.mobile}
                    </div>
                  </div>
                )}

                {/* 8-Step Status Bar */}
                {c.status !== 'Rejected' && (
                  <div className="mt-5">
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                      {STATUS_STEPS.map((st, i) => {
                        const reached = stepIndex >= i;
                        return (
                          <div key={st} className="text-center">
                            <div
                              className={`mx-auto h-2 rounded-full ${
                                reached ? 'bg-linear-to-r from-blue-600 to-sky-400' : 'cc-surface-2'
                              }`}
                            />
                            <span
                              className={`mt-1 block text-[10px] leading-tight ${
                                reached ? 'font-bold text-blue-600' : 'cc-text-muted'
                              }`}
                            >
                              {st}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {c.statusHistory?.length > 0 && (
                  <div className="cc-border mt-4 border-t pt-3">
                    <p className="cc-text-muted mb-1.5 text-xs font-semibold uppercase">Service Updates</p>
                    <div className="space-y-1 text-xs">
                      {c.statusHistory.slice(-3).map((h, idx) => (
                        <div key={idx} className="flex justify-between gap-2">
                          <span>
                            <strong>{h.status}:</strong> {h.note}
                          </span>
                          <span className="cc-text-muted shrink-0">{formatDate(h.timestamp)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {selectedBill && (
        <BillViewModal bill={selectedBill} role="customer" onClose={() => setSelectedBill(null)} onUpdated={loadData} />
      )}
    </div>
  );
};

export default ServiceTrackingPage;
