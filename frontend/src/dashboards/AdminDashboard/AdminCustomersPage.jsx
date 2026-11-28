import { useEffect, useState } from 'react';
import { Eye, PenLine, Search, ShieldCheck, ShieldOff, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { adminService } from '../../services/domainServices';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

const AdminCustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [detailData, setDetailData] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);

  const loadCustomers = async (q = search) => {
    setLoading(true);
    try {
      const res = await adminService.getCustomers(q);
      setCustomers(res.data || []);
    } catch {
      toast.error('Failed to load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers('');
  }, []);

  const toggleActive = async (cust) => {
    try {
      await adminService.updateCustomer(cust._id, { isActive: !cust.isActive });
      toast.success(`Customer ${cust.isActive ? 'deactivated' : 'activated'}.`);
      loadCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const viewDetails = async (id) => {
    try {
      const res = await adminService.getCustomerDetails(id);
      setDetailData(res.data);
    } catch {
      toast.error('Failed to load customer history.');
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await adminService.updateCustomer(editingCustomer._id, {
        fullName: editingCustomer.fullName,
        mobile: editingCustomer.mobile,
        address: editingCustomer.address
      });
      toast.success('Customer updated.');
      setEditingCustomer(null);
      loadCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Customer Management</h2>
        <p className="cc-text-muted text-sm">Search registered customers, inspect service history, and manage account status.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadCustomers(search);
        }}
        className="cc-surface cc-border flex gap-3 rounded-2xl border p-4"
      >
        <div className="relative flex-1">
          <Search className="cc-text-muted absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          <input
            className="cc-input pl-9 "
            placeholder="Search by customer name, email or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="submit" className="cc-btn-primary rounded-xl px-5 py-2 text-xs font-semibold">
          Search
        </button>
      </form>

      <div className="cc-surface cc-border overflow-x-auto rounded-2xl border p-5 shadow-xs">
        {loading ? (
          <p className="cc-text-muted py-8 text-center text-sm">Loading customers...</p>
        ) : customers.length === 0 ? (
          <p className="cc-text-muted py-8 text-center text-sm">No customers found.</p>
        ) : (
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="cc-border cc-text-muted border-b text-xs uppercase">
                <th className="py-3 pr-3">Name</th>
                <th className="py-3 pr-3">Email</th>
                <th className="py-3 pr-3">Mobile</th>
                <th className="py-3 pr-3">Requests</th>
                <th className="py-3 pr-3">Joined</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c._id} className="cc-border border-b last:border-none">
                  <td className="py-3 pr-3 font-semibold">{c.fullName}</td>
                  <td className="py-3 pr-3 text-xs">{c.email}</td>
                  <td className="py-3 pr-3 text-xs">{c.mobile}</td>
                  <td className="py-3 pr-3 font-semibold">{c.serviceCount}</td>
                  <td className="py-3 pr-3 text-xs">{formatDate(c.createdAt)}</td>
                  <td className="py-3 pr-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => viewDetails(c._id)}
                        className="cc-surface-2 cc-border rounded-lg border p-1.5 hover:border-blue-600"
                        title="View service history"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(c)}
                        className="cc-surface-2 cc-border rounded-lg border p-1.5 hover:border-blue-600"
                        title="Edit customer"
                      >
                        <PenLine className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        className="cc-surface-2 cc-border rounded-lg border p-1.5 hover:border-amber-500"
                        title={c.isActive ? 'Deactivate' : 'Activate'}
                      >
                        {c.isActive ? <ShieldOff className="h-4 w-4 text-red-500" /> : <ShieldCheck className="h-4 w-4 text-emerald-600" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Customer Details Modal */}
      {detailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="cc-surface cc-border max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3 cc-border">
              <div>
                <h3 className="font-display text-lg font-bold">{detailData.customer.fullName}</h3>
                <p className="cc-text-muted text-xs">
                  {detailData.customer.email} • {detailData.customer.mobile}
                </p>
              </div>
              <button type="button" onClick={() => setDetailData(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="cc-surface-2 mb-4 rounded-xl p-3 text-xs">
              <strong>Address:</strong> {detailData.customer.address}
            </p>
            <h4 className="font-display mb-2 text-sm font-bold">Service History ({detailData.complaints.length})</h4>
            <div className="space-y-2">
              {detailData.complaints.length === 0 ? (
                <p className="cc-text-muted text-xs">No complaints recorded.</p>
              ) : (
                detailData.complaints.map((cmp) => (
                  <div key={cmp._id} className="cc-surface-2 cc-border flex items-center justify-between rounded-xl border p-3 text-xs">
                    <div>
                      <strong className="text-blue-600">{cmp.complaintId}</strong> — {cmp.title}
                      <p className="cc-text-muted">
                        {cmp.acBrandName} {cmp.acModelName} • {formatDate(cmp.preferredDate)}
                      </p>
                    </div>
                    <StatusBadge status={cmp.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="cc-surface cc-border w-full max-w-md rounded-2xl border p-6 shadow-2xl">
            <h3 className="font-display mb-4 text-lg font-bold">Edit Customer</h3>
            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Full Name</label>
                <input
                  className="cc-input"
                  value={editingCustomer.fullName}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, fullName: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Mobile</label>
                <input
                  className="cc-input"
                  value={editingCustomer.mobile}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, mobile: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Address</label>
                <textarea
                  rows="2"
                  className="cc-input"
                  value={editingCustomer.address}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="cc-surface-2 cc-border rounded-xl border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="cc-btn-primary rounded-xl px-4 py-2 text-xs font-semibold">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCustomersPage;
