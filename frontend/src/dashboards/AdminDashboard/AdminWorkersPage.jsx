import { useEffect, useState } from 'react';
import { HardHat, PenLine, Plus, ShieldCheck, ShieldOff, Star, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { adminService } from '../../services/domainServices';

const initialForm = {
  fullName: '',
  email: '',
  mobile: '',
  address: '',
  specialization: 'Split & Inverter AC Specialist',
  experience: 2,
  password: '',
  availability: 'Available'
};

const AdminWorkersPage = () => {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const loadWorkers = async () => {
    setLoading(true);
    try {
      const res = await adminService.getWorkers();
      setWorkers(res.data || []);
    } catch {
      toast.error('Failed to load workers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkers();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEdit = (w) => {
    setEditingId(w._id);
    setForm({
      fullName: w.fullName,
      email: w.email,
      mobile: w.mobile,
      address: w.address || '',
      specialization: w.specialization || '',
      experience: w.experience ?? 1,
      password: '',
      availability: w.availability || 'Available'
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await adminService.updateWorker(editingId, payload);
        toast.success('Worker updated successfully.');
      } else {
        await adminService.createWorker(form);
        toast.success('Worker account created!');
      }
      setModalOpen(false);
      loadWorkers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save worker.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (w) => {
    try {
      await adminService.updateWorker(w._id, { isActive: !w.isActive });
      toast.success(`Worker ${w.isActive ? 'deactivated' : 'activated'}.`);
      loadWorkers();
    } catch {
      toast.error('Failed to toggle worker status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">Worker / Technician Management</h2>
          <p className="cc-text-muted text-sm">
            Create technician credentials, monitor availability, completed jobs, and customer ratings.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" /> Add Worker
        </button>
      </div>

      {loading ? (
        <p className="cc-text-muted py-12 text-center text-sm">Loading technicians...</p>
      ) : workers.length === 0 ? (
        <div className="cc-surface cc-border cc-text-muted rounded-2xl border py-12 text-center text-sm">
          No workers added yet. Click "Add Worker" to create your first technician account.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workers.map((w) => (
            <div key={w._id} className="cc-surface cc-border rounded-2xl border p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-sky-400 text-white">
                    <HardHat className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold">{w.fullName}</h3>
                    <p className="cc-text-muted text-xs">{w.specialization}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    !w.isActive
                      ? 'bg-red-100 text-red-700'
                      : w.availability === 'Available'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {!w.isActive ? 'Deactivated' : w.availability}
                </span>
              </div>

              <div className="cc-surface-2 cc-border mt-4 space-y-1 rounded-xl border p-3 text-xs">
                <p>Email: {w.email}</p>
                <p>Mobile: {w.mobile}</p>
                <p>Experience: {w.experience} yr(s)</p>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="cc-frost rounded-xl p-2">
                  <strong className="block text-sm text-blue-600">{w.activeJobs}</strong>
                  <span className="cc-text-muted">Active</span>
                </div>
                <div className="cc-frost rounded-xl p-2">
                  <strong className="block text-sm text-emerald-600">{w.completedJobs}</strong>
                  <span className="cc-text-muted">Completed</span>
                </div>
                <div className="cc-frost rounded-xl p-2">
                  <strong className="inline-flex items-center gap-1 text-sm text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-amber-400" /> {w.avgRating || '0.0'}
                  </strong>
                  <span className="cc-text-muted block">({w.reviewCount})</span>
                </div>
              </div>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(w)}
                  className="cc-surface-2 cc-border inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:border-blue-600"
                >
                  <PenLine className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => toggleActive(w)}
                  className="cc-surface-2 cc-border inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                >
                  {w.isActive ? (
                    <>
                      <ShieldOff className="h-3.5 w-3.5 text-red-500" /> Deactivate
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Activate
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Worker Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="cc-surface cc-border max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {editingId ? 'Edit Worker Details' : 'Add New Worker'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Worker Name *</label>
                  <input
                    className="cc-input"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Mobile Number *</label>
                  <input
                    className="cc-input"
                    maxLength={10}
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Email *</label>
                <input
                  type="email"
                  className="cc-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold">Specialization</label>
                  <input
                    className="cc-input"
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Experience (yrs)</label>
                  <input
                    type="number"
                    min="0"
                    className="cc-input"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    {editingId ? 'Reset Password (optional)' : 'Temporary Password *'}
                  </label>
                  <input
                    type="password"
                    className="cc-input"
                    placeholder="Minimum 6 characters"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required={!editingId}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Availability</label>
                  <select
                    className="cc-input"
                    value={form.availability}
                    onChange={(e) => setForm({ ...form, availability: e.target.value })}
                  >
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Address</label>
                <textarea
                  rows="2"
                  className="cc-input"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cc-surface-2 cc-border rounded-xl border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="cc-btn-primary rounded-xl px-5 py-2 text-xs font-semibold">
                  {saving ? 'Saving...' : editingId ? 'Update Worker' : 'Create Worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminWorkersPage;
