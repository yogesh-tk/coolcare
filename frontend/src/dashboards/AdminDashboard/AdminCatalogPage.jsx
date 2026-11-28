import { useEffect, useState } from 'react';
import { PenLine, Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { catalogService } from '../../services/domainServices';

const AdminCatalogPage = () => {
  const [catalog, setCatalog] = useState({
    brands: [],
    models: [],
    acTypes: [],
    acCapacities: [],
    serviceCategories: []
  });
  const [tab, setTab] = useState('brands');
  const [brandForm, setBrandForm] = useState({ name: '', description: '' });
  const [editingBrandId, setEditingBrandId] = useState(null);

  const [modelForm, setModelForm] = useState({ brandId: '', modelName: '', acType: 'Split' });
  const [editingModelId, setEditingModelId] = useState(null);

  const [optionKind, setOptionKind] = useState('acType');
  const [optionName, setOptionName] = useState('');

  const loadCatalog = async () => {
    try {
      const res = await catalogService.getAdminCatalog();
      setCatalog(res.data);
      if (res.data.brands.length && !modelForm.brandId) {
        setModelForm((prev) => ({ ...prev, brandId: res.data.brands[0]._id }));
      }
    } catch {
      toast.error('Failed to load AC catalog.');
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const handleSaveBrand = async (e) => {
    e.preventDefault();
    try {
      if (editingBrandId) {
        await catalogService.updateBrand(editingBrandId, brandForm);
        toast.success('Brand updated.');
      } else {
        await catalogService.createBrand(brandForm);
        toast.success('Brand added.');
      }
      setBrandForm({ name: '', description: '' });
      setEditingBrandId(null);
      loadCatalog();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save brand.');
    }
  };

  const handleDeleteBrand = async (id) => {
    try {
      await catalogService.deleteBrand(id);
      toast.success('Brand deleted.');
      loadCatalog();
    } catch {
      toast.error('Failed to delete brand.');
    }
  };

  const handleSaveModel = async (e) => {
    e.preventDefault();
    try {
      if (editingModelId) {
        await catalogService.updateModel(editingModelId, modelForm);
        toast.success('Model updated.');
      } else {
        await catalogService.createModel(modelForm);
        toast.success('Model added.');
      }
      setModelForm((prev) => ({ ...prev, modelName: '' }));
      setEditingModelId(null);
      loadCatalog();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save model.');
    }
  };

  const handleDeleteModel = async (id) => {
    try {
      await catalogService.deleteModel(id);
      toast.success('Model deleted.');
      loadCatalog();
    } catch {
      toast.error('Failed to delete model.');
    }
  };

  const handleAddOption = async (e) => {
    e.preventDefault();
    if (!optionName.trim()) return;
    try {
      await catalogService.createOption({ kind: optionKind, name: optionName.trim() });
      toast.success('Catalog option added.');
      setOptionName('');
      loadCatalog();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add option.');
    }
  };

  const handleDeleteOption = async (id) => {
    try {
      await catalogService.deleteOption(id);
      toast.success('Option deleted.');
      loadCatalog();
    } catch {
      toast.error('Failed to delete option.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">AC Brands, Models & Categories</h2>
        <p className="cc-text-muted text-sm">
          Changes saved here dynamically update the customer complaint and service booking dropdowns.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'brands', label: `AC Brands (${catalog.brands.length})` },
          { id: 'models', label: `AC Models (${catalog.models.length})` },
          { id: 'options', label: 'Types, Capacities & Categories' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.id ? 'bg-blue-600 text-white' : 'cc-surface cc-border border'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'brands' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveBrand} className="cc-surface cc-border space-y-3 rounded-2xl border p-5 lg:col-span-4">
            <h3 className="font-display text-base font-bold">
              {editingBrandId ? 'Edit Brand' : 'Add New Brand'}
            </h3>
            <div>
              <label className="mb-1 block text-xs font-semibold">Brand Name *</label>
              <input
                className="cc-input"
                placeholder="e.g. Daikin"
                value={brandForm.name}
                onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Description</label>
              <input
                className="cc-input"
                placeholder="Optional note"
                value={brandForm.description}
                onChange={(e) => setBrandForm({ ...brandForm, description: e.target.value })}
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="cc-btn-primary inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold">
                <Plus className="h-3.5 w-3.5" /> {editingBrandId ? 'Update' : 'Add Brand'}
              </button>
              {editingBrandId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBrandId(null);
                    setBrandForm({ name: '', description: '' });
                  }}
                  className="cc-surface-2 cc-border rounded-xl border px-3 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="cc-surface cc-border rounded-2xl border p-5 lg:col-span-8">
            <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {catalog.brands.map((b) => (
                <div key={b._id} className="cc-surface-2 cc-border flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm">
                  <span className="font-semibold">{b.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBrandId(b._id);
                        setBrandForm({ name: b.name, description: b.description || '' });
                      }}
                      className="rounded p-1 hover:text-blue-600"
                    >
                      <PenLine className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteBrand(b._id)}
                      className="rounded p-1 text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'models' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveModel} className="cc-surface cc-border space-y-3 rounded-2xl border p-5 lg:col-span-4">
            <h3 className="font-display text-base font-bold">
              {editingModelId ? 'Edit Model' : 'Add AC Model'}
            </h3>
            <div>
              <label className="mb-1 block text-xs font-semibold">Brand *</label>
              <select
                className="cc-input"
                value={modelForm.brandId}
                onChange={(e) => setModelForm({ ...modelForm, brandId: e.target.value })}
                required
              >
                {catalog.brands.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Model Name *</label>
              <input
                className="cc-input"
                placeholder="e.g. Dual Inverter 1.5T"
                value={modelForm.modelName}
                onChange={(e) => setModelForm({ ...modelForm, modelName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">AC Type *</label>
              <select
                className="cc-input"
                value={modelForm.acType}
                onChange={(e) => setModelForm({ ...modelForm, acType: e.target.value })}
              >
                {catalog.acTypes.map((t) => (
                  <option key={t._id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="cc-btn-primary inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold">
              <Plus className="h-3.5 w-3.5" /> {editingModelId ? 'Update Model' : 'Add Model'}
            </button>
          </form>

          <div className="cc-surface cc-border max-h-[540px] overflow-y-auto rounded-2xl border p-5 lg:col-span-8">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="cc-border cc-text-muted border-b text-xs uppercase">
                  <th className="py-2">Brand</th>
                  <th className="py-2">Model</th>
                  <th className="py-2">Type</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {catalog.models.map((m) => (
                  <tr key={m._id} className="cc-border border-b last:border-none">
                    <td className="py-2 font-semibold">{m.brandId?.name || '-'}</td>
                    <td className="py-2">{m.modelName}</td>
                    <td className="py-2 text-xs">{m.acType}</td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingModelId(m._id);
                          setModelForm({
                            brandId: m.brandId?._id || '',
                            modelName: m.modelName,
                            acType: m.acType
                          });
                        }}
                        className="mr-2 rounded p-1 hover:text-blue-600"
                      >
                        <PenLine className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteModel(m._id)}
                        className="rounded p-1 text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'options' && (
        <div className="space-y-6">
          <form onSubmit={handleAddOption} className="cc-surface cc-border flex flex-wrap gap-3 rounded-2xl border p-5">
            <select
              className="cc-input max-w-52"
              value={optionKind}
              onChange={(e) => setOptionKind(e.target.value)}
            >
              <option value="acType">AC Type</option>
              <option value="acCapacity">AC Capacity</option>
              <option value="serviceCategory">Service Category</option>
            </select>
            <input
              className="cc-input min-w-56 flex-1"
              placeholder="Enter new option name..."
              value={optionName}
              onChange={(e) => setOptionName(e.target.value)}
              required
            />
            <button type="submit" className="cc-btn-primary inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold">
              <Plus className="h-3.5 w-3.5" /> Add Option
            </button>
          </form>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              { title: 'AC Types', list: catalog.acTypes },
              { title: 'AC Capacities', list: catalog.acCapacities },
              { title: 'Service Categories', list: catalog.serviceCategories }
            ].map((grp) => (
              <div key={grp.title} className="cc-surface cc-border rounded-2xl border p-5">
                <h4 className="font-display mb-3 text-sm font-bold">{grp.title}</h4>
                <div className="space-y-2">
                  {grp.list.map((opt) => (
                    <div key={opt._id} className="cc-surface-2 cc-border flex items-center justify-between rounded-xl border px-3 py-2 text-xs">
                      <span className="font-medium">{opt.name}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteOption(opt._id)}
                        className="text-red-500 hover:opacity-80"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCatalogPage;
