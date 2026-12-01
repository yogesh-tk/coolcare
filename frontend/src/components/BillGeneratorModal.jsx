import { useMemo, useState } from 'react';
import { Eye, Plus, Receipt, Trash2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { billService } from '../services/domainServices';
import { formatCurrency } from '../utils/formatters';

const CATEGORIES = ['Labour', 'Equipment', 'Spare Parts', 'Gas Refilling', 'Additional'];

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const BillGeneratorModal = ({ complaint, existingBill = null, isAdmin = false, onClose, onSaved }) => {
  const [labourCharges, setLabourCharges] = useState(existingBill?.labourCharges ?? 0);
  const [equipmentCharges, setEquipmentCharges] = useState(existingBill?.equipmentCharges ?? 0);
  const [sparePartsCharges, setSparePartsCharges] = useState(existingBill?.sparePartsCharges ?? 0);
  const [gasRefillingCharges, setGasRefillingCharges] = useState(existingBill?.gasRefillingCharges ?? 0);
  const [additionalCharges, setAdditionalCharges] = useState(existingBill?.additionalCharges ?? 0);
  const [gstPercent, setGstPercent] = useState(existingBill?.gstPercent ?? 18);
  const [discount, setDiscount] = useState(existingBill?.discount ?? 0);
  const [notes, setNotes] = useState(existingBill?.notes ?? '');
  const [customerGstin, setCustomerGstin] = useState(existingBill?.customerGstin ?? '');
  const [placeOfSupply, setPlaceOfSupply] = useState(existingBill?.placeOfSupply ?? 'Tamil Nadu');
  const [taxType, setTaxType] = useState(existingBill?.taxType ?? 'INTRA_STATE');
  const [hsnSac, setHsnSac] = useState(existingBill?.hsnSac ?? '9987');
  const [items, setItems] = useState(
    existingBill?.items?.length
      ? existingBill.items
      : [{ description: 'AC Service & Inspection', category: 'Labour', quantity: 1, unitPrice: 499 }]
  );
  const [useItemizedMode, setUseItemizedMode] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const summary = useMemo(() => {
    let cat = {
      Labour: Number(labourCharges) || 0,
      Equipment: Number(equipmentCharges) || 0,
      'Spare Parts': Number(sparePartsCharges) || 0,
      'Gas Refilling': Number(gasRefillingCharges) || 0,
      Additional: Number(additionalCharges) || 0
    };

    if (useItemizedMode) {
      cat = { Labour: 0, Equipment: 0, 'Spare Parts': 0, 'Gas Refilling': 0, Additional: 0 };
      items.forEach((it) => {
        const lineTotal = round2((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0));
        cat[it.category] = round2((cat[it.category] || 0) + lineTotal);
      });
    }

    const subtotal = round2(
      cat.Labour + cat.Equipment + cat['Spare Parts'] + cat['Gas Refilling'] + cat.Additional
    );
    const gstAmount = round2((subtotal * (Number(gstPercent) || 0)) / 100);
    const cleanDiscount = Math.min(round2(Math.max(0, Number(discount) || 0)), round2(subtotal + gstAmount));
    const total = round2(subtotal + gstAmount - cleanDiscount);
    return { cat, subtotal, gstAmount, discount: cleanDiscount, total };
  }, [
    useItemizedMode,
    items,
    labourCharges,
    equipmentCharges,
    sparePartsCharges,
    gasRefillingCharges,
    additionalCharges,
    gstPercent,
    discount
  ]);

  const addItemRow = () => {
    setItems((prev) => [...prev, { description: '', category: 'Spare Parts', quantity: 1, unitPrice: 0 }]);
  };

  const removeItemRow = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateItemRow = (idx, field, val) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (summary.subtotal <= 0) {
      toast.error('Please enter positive charge amounts before submitting.');
      return;
    }

    setSaving(true);
    try {
      const payload = useItemizedMode
        ? {
            complaintId: complaint._id,
            items: items.map((it) => ({
              description: it.description.trim() || `${it.category} Charge`,
              category: it.category,
              quantity: Math.max(1, Number(it.quantity) || 1),
              unitPrice: Math.max(0, Number(it.unitPrice) || 0)
            })),
            gstPercent: Number(gstPercent) || 0,
            customerGstin, placeOfSupply, taxType, hsnSac,
            discount: Number(discount) || 0,
            notes,
            autoApprove: isAdmin
          }
        : {
            complaintId: complaint._id,
            items: [],
            labourCharges: Number(labourCharges) || 0,
            equipmentCharges: Number(equipmentCharges) || 0,
            sparePartsCharges: Number(sparePartsCharges) || 0,
            gasRefillingCharges: Number(gasRefillingCharges) || 0,
            additionalCharges: Number(additionalCharges) || 0,
            gstPercent: Number(gstPercent) || 0,
            customerGstin, placeOfSupply, taxType, hsnSac,
            discount: Number(discount) || 0,
            notes,
            autoApprove: isAdmin
          };

      if (existingBill?._id) {
        await billService.updateBill(existingBill._id, payload);
        toast.success('Bill updated successfully.');
      } else {
        await billService.createBill(payload);
        toast.success(isAdmin ? 'Bill generated and approved!' : 'Bill submitted for admin approval!');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save bill.');
    } finally {
      setSaving(false);
    }
  };

  const customer = complaint.customerId || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="cc-surface cc-border max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b pb-3 cc-border">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-blue-600" />
            <h3 className="font-display text-lg font-bold">
              {existingBill ? `Edit Bill ${existingBill.billNumber}` : 'Generate Service Bill'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className="cc-surface-2 cc-border inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
            >
              <Eye className="h-3.5 w-3.5" /> {previewMode ? 'Back to Edit' : 'Bill Preview'}
            </button>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-200/50">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Customer Info */}
        <div className="cc-surface-2 cc-border mb-5 grid gap-3 rounded-xl border p-4 text-sm sm:grid-cols-2">
          <div>
            <span className="cc-text-muted text-xs">Customer Name</span>
            <p className="font-semibold">{customer.fullName || 'Customer'}</p>
          </div>
          <div>
            <span className="cc-text-muted text-xs">Complaint ID</span>
            <p className="font-semibold text-blue-600">{complaint.complaintId}</p>
          </div>
          <div>
            <span className="cc-text-muted text-xs">AC Brand & Model</span>
            <p className="font-semibold">
              {complaint.acBrandName} {complaint.acModelName} ({complaint.acCapacity})
            </p>
          </div>
          <div>
            <span className="cc-text-muted text-xs">Service Address</span>
            <p className="font-medium">{complaint.serviceAddress}</p>
          </div>
        </div>

        {previewMode ? (
          <div className="space-y-4">
            <div className="cc-border rounded-xl border p-4">
              <h4 className="font-display mb-3 text-sm font-bold uppercase tracking-wide text-blue-600">
                Bill Preview
              </h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="cc-border border-b text-left text-xs uppercase cc-text-muted">
                    <th className="py-2">Description</th>
                    <th className="py-2">Category</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Unit Price</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(useItemizedMode
                    ? items
                    : CATEGORIES.map((c) => ({
                        description: `${c} Charges`,
                        category: c,
                        quantity: 1,
                        unitPrice: summary.cat[c]
                      })).filter((x) => x.unitPrice > 0)
                  ).map((it, idx) => (
                    <tr key={idx} className="cc-border border-b last:border-none">
                      <td className="py-2 font-medium">{it.description || `${it.category} Charge`}</td>
                      <td className="py-2 text-xs">{it.category}</td>
                      <td className="py-2 text-right">{it.quantity}</td>
                      <td className="py-2 text-right">{formatCurrency(it.unitPrice)}</td>
                      <td className="py-2 text-right font-semibold">
                        {formatCurrency((Number(it.quantity) || 1) * (Number(it.unitPrice) || 0))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 space-y-1 border-t pt-3 text-sm cc-border">
                <div className="flex justify-between">
                  <span className="cc-text-muted">Subtotal</span>
                  <span>{formatCurrency(summary.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="cc-text-muted">GST ({gstPercent}%)</span>
                  <span>{formatCurrency(summary.gstAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="cc-text-muted">Discount</span>
                  <span className="text-emerald-600">- {formatCurrency(summary.discount)}</span>
                </div>
                <div className="flex justify-between pt-2 text-base font-bold text-blue-600">
                  <span>Grand Total</span>
                  <span>{formatCurrency(summary.total)}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className="cc-surface-2 cc-border rounded-lg border px-4 py-2 text-sm font-semibold"
              >
                Edit Charges
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSubmit}
                className="cc-btn-primary rounded-lg px-5 py-2 text-sm font-semibold"
              >
                {saving ? 'Submitting...' : isAdmin ? 'Generate & Approve Bill' : 'Submit Bill to Admin'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">Billing Mode</span>
              <div className="cc-surface-2 cc-border inline-flex rounded-xl border p-1">
                <button
                  type="button"
                  onClick={() => setUseItemizedMode(true)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    useItemizedMode ? 'bg-blue-600 text-white' : 'cc-text-muted'
                  }`}
                >
                  Itemized Charges
                </button>
                <button
                  type="button"
                  onClick={() => setUseItemizedMode(false)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    !useItemizedMode ? 'bg-blue-600 text-white' : 'cc-text-muted'
                  }`}
                >
                  Category Totals
                </button>
              </div>
            </div>

            {useItemizedMode ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold">Charge Items</label>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600/10 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-600/20"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Item
                  </button>
                </div>
                {items.map((item, idx) => (
                  <div key={idx} className="cc-surface-2 cc-border grid gap-2 rounded-xl border p-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="cc-text-muted mb-1 block text-[11px]">Item Description</label>
                      <input
                        type="text"
                        className="cc-input"
                        placeholder="e.g. Capacitor replacement"
                        value={item.description}
                        onChange={(e) => updateItemRow(idx, 'description', e.target.value)}
                        required
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="cc-text-muted mb-1 block text-[11px]">Category</label>
                      <select
                        className="cc-input"
                        value={item.category}
                        onChange={(e) => updateItemRow(idx, 'category', e.target.value)}
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="cc-text-muted mb-1 block text-[11px]">Qty</label>
                      <input
                        type="number"
                        min="1"
                        className="cc-input"
                        value={item.quantity}
                        onChange={(e) => updateItemRow(idx, 'quantity', e.target.value)}
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="cc-text-muted mb-1 block text-[11px]">Unit (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="cc-input"
                        value={item.unitPrice}
                        onChange={(e) => updateItemRow(idx, 'unitPrice', e.target.value)}
                        required
                      />
                    </div>
                    <div className="flex items-end justify-between sm:col-span-1 sm:justify-end">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                          title="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Labour Charges (₹)</label>
                  <input type="number" min="0" className="cc-input" value={labourCharges} onChange={(e) => setLabourCharges(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Equipment Charges (₹)</label>
                  <input type="number" min="0" className="cc-input" value={equipmentCharges} onChange={(e) => setEquipmentCharges(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Spare Parts Charges (₹)</label>
                  <input type="number" min="0" className="cc-input" value={sparePartsCharges} onChange={(e) => setSparePartsCharges(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Gas Refilling Charges (₹)</label>
                  <input type="number" min="0" className="cc-input" value={gasRefillingCharges} onChange={(e) => setGasRefillingCharges(e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold">Additional Service Charges (₹)</label>
                  <input type="number" min="0" className="cc-input" value={additionalCharges} onChange={(e) => setAdditionalCharges(e.target.value)} />
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">GST (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  className="cc-input"
                  value={gstPercent}
                  onChange={(e) => setGstPercent(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Discount (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="cc-input"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="mb-1 block text-xs font-semibold">Customer GSTIN (optional)</label><input className="cc-input" maxLength="15" value={customerGstin} onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())} placeholder="15-character GSTIN" /></div>
              <div><label className="mb-1 block text-xs font-semibold">HSN / SAC Code</label><input className="cc-input" value={hsnSac} onChange={(e) => setHsnSac(e.target.value)} /></div>
              <div><label className="mb-1 block text-xs font-semibold">Place of Supply</label><input className="cc-input" value={placeOfSupply} onChange={(e) => setPlaceOfSupply(e.target.value)} placeholder="Tamil Nadu" /></div>
              <div><label className="mb-1 block text-xs font-semibold">GST Type</label><select className="cc-input" value={taxType} onChange={(e) => setTaxType(e.target.value)}><option value="INTRA_STATE">Intra-state (CGST + SGST)</option><option value="INTER_STATE">Inter-state (IGST)</option></select></div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Service / Billing Notes</label>
              <textarea
                rows="2"
                className="cc-input"
                placeholder="Parts warranty notes or work summary..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {/* Live Totals */}
            <div className="cc-frost cc-border rounded-xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>Subtotal: <strong>{formatCurrency(summary.subtotal)}</strong></span>
                <span>{taxType === 'INTRA_STATE' ? 'CGST + SGST' : 'IGST'} ({gstPercent}%): <strong>{formatCurrency(summary.gstAmount)}</strong></span>
                <span>Discount: <strong>- {formatCurrency(summary.discount)}</strong></span>
                <span className="text-base font-bold text-blue-600">
                  Total: {formatCurrency(summary.total)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="cc-surface-2 cc-border rounded-lg border px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="cc-btn-primary rounded-lg px-5 py-2 text-sm font-semibold"
              >
                {saving ? 'Saving...' : isAdmin ? 'Generate & Approve Bill' : 'Submit Bill'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default BillGeneratorModal;
