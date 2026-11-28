import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ImagePlus, Send, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { catalogService, complaintService } from '../../services/domainServices';

const RaiseComplaintPage = () => {
  const { user } = useAuth();
  const [catalog, setCatalog] = useState({ brands: [], models: [], acTypes: [], acCapacities: [], serviceCategories: [] });
  const [modelsForBrand, setModelsForBrand] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [form, setForm] = useState({
    title: '',
    problemCategory: '',
    description: '',
    acBrandId: '',
    acModelId: '',
    acType: '',
    acCapacity: '',
    priority: 'Medium',
    serviceAddress: user?.address || '',
    preferredDate: new Date().toISOString().split('T')[0],
    preferredTime: '10:00',
    installationDate: ''
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);

  useEffect(() => {
    catalogService
      .getPublicCatalog()
      .then((res) => setCatalog(res.data))
      .catch(() => toast.error('Failed to load AC brands and categories.'))
      .finally(() => setLoadingCatalog(false));
  }, []);

  useEffect(() => {
    if (!form.acBrandId) {
      setModelsForBrand([]);
      return;
    }
    catalogService
      .getModelsByBrand(form.acBrandId)
      .then((res) => setModelsForBrand(res.data || []))
      .catch(() => setModelsForBrand([]));
  }, [form.acBrandId]);

  const selectedBrandObj = useMemo(
    () => catalog.brands.find((b) => b._id === form.acBrandId),
    [catalog.brands, form.acBrandId]
  );

  const selectedModelObj = useMemo(
    () => modelsForBrand.find((m) => m._id === form.acModelId),
    [modelsForBrand, form.acModelId]
  );

  const handleModelChange = (modelId) => {
    const model = modelsForBrand.find((m) => m._id === modelId);
    setForm((prev) => ({
      ...prev,
      acModelId: modelId,
      acType: model?.acType || prev.acType
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPEG, PNG, WEBP).');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.problemCategory || !form.description.trim() || !form.acBrandId || !form.acType || !form.acCapacity) {
      toast.error('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('problemCategory', form.problemCategory);
      fd.append('description', form.description.trim());
      fd.append('acBrandId', form.acBrandId);
      fd.append('acBrandName', selectedBrandObj?.name || '');
      if (form.acModelId) fd.append('acModelId', form.acModelId);
      fd.append('acModelName', selectedModelObj?.modelName || '');
      fd.append('acType', form.acType);
      fd.append('acCapacity', form.acCapacity);
      fd.append('priority', form.priority);
      fd.append('serviceAddress', form.serviceAddress.trim());
      fd.append('preferredDate', form.preferredDate);
      fd.append('preferredTime', form.preferredTime);
      if (form.installationDate) fd.append('installationDate', form.installationDate);
      if (imageFile) fd.append('image', imageFile);

      const res = await complaintService.createComplaint(fd);
      setSubmittedComplaint(res.data);
      toast.success(res.message);
      setForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        acModelId: ''
      }));
      setImageFile(null);
      setImagePreview('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Raise a Complaint / Service Request</h2>
        <p className="cc-text-muted text-sm">
          Select your AC brand and model dynamically, describe the issue, and schedule a technician visit.
        </p>
      </div>

      {submittedComplaint && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-900">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            <div>
              <h4 className="font-display font-bold">
                Complaint Submitted! ID: {submittedComplaint.complaintId}
              </h4>
              <p className="text-xs">
                Your request is now visible in the Admin Control Center and your live tracking timeline.
              </p>
            </div>
          </div>
          <Link
            to="/customer/tracking"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Track Status
          </Link>
        </div>
      )}

      <div className="cc-surface cc-border max-w-3xl rounded-2xl border p-6 shadow-xs">
        {loadingCatalog ? (
          <p className="cc-text-muted py-8 text-center text-sm">Loading dynamic AC catalog...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Complaint Title *</label>
                <input
                  className="cc-input"
                  placeholder="e.g. Split AC blowing warm air"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Problem Category *</label>
                <select
                  className="cc-input"
                  value={form.problemCategory}
                  onChange={(e) => setForm({ ...form, problemCategory: e.target.value })}
                  required
                >
                  <option value="">Select problem category</option>
                  {catalog.serviceCategories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">AC Brand *</label>
                <select
                  className="cc-input"
                  value={form.acBrandId}
                  onChange={(e) =>
                    setForm({ ...form, acBrandId: e.target.value, acModelId: '' })
                  }
                  required
                >
                  <option value="">Select AC brand</option>
                  {catalog.brands.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">AC Model</label>
                <select
                  className="cc-input"
                  value={form.acModelId}
                  onChange={(e) => handleModelChange(e.target.value)}
                  disabled={!form.acBrandId}
                >
                  <option value="">
                    {form.acBrandId ? 'Select AC model' : 'Select brand first'}
                  </option>
                  {modelsForBrand.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.modelName} ({m.acType})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">AC Type *</label>
                <select
                  className="cc-input"
                  value={form.acType}
                  onChange={(e) => setForm({ ...form, acType: e.target.value })}
                  required
                >
                  <option value="">Select type</option>
                  {catalog.acTypes.map((t) => (
                    <option key={t._id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">AC Capacity *</label>
                <select
                  className="cc-input"
                  value={form.acCapacity}
                  onChange={(e) => setForm({ ...form, acCapacity: e.target.value })}
                  required
                >
                  <option value="">Select capacity</option>
                  {catalog.acCapacities.map((cap) => (
                    <option key={cap._id} value={cap.name}>
                      {cap.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Priority *</label>
                <select
                  className="cc-input"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  required
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Preferred Service Date *</label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  className="cc-input"
                  value={form.preferredDate}
                  onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Preferred Time *</label>
                <input
                  type="time"
                  className="cc-input"
                  value={form.preferredTime}
                  onChange={(e) => setForm({ ...form, preferredTime: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">AC Installation Date (optional)</label>
                <input
                  type="date"
                  className="cc-input"
                  value={form.installationDate}
                  onChange={(e) => setForm({ ...form, installationDate: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Service Address *</label>
              <textarea
                rows="2"
                className="cc-input"
                value={form.serviceAddress}
                onChange={(e) => setForm({ ...form, serviceAddress: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Problem Description *</label>
              <textarea
                rows="3"
                className="cc-input"
                placeholder="Describe symptoms, error codes, or noises..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Optional AC Photo Upload</label>
              <label className="cc-surface-2 cc-border flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition hover:border-blue-500">
                <ImagePlus className="mb-2 h-6 w-6 text-blue-600" />
                <span className="cc-text-muted text-xs">Click to attach an image (JPEG/PNG/WEBP, max 5MB)</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              </label>
              {imagePreview && (
                <div className="relative mt-3 inline-block">
                  <img src={imagePreview} alt="Preview" className="h-32 rounded-xl border object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview('');
                    }}
                    className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting Request...' : 'Submit Complaint / Service Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default RaiseComplaintPage;
