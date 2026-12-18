import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, FolderPlus, Search, Pencil, RefreshCw, Download, X, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/client";

const emptyCategory = {
  name: "", description: "", bayType: "", icon: "car-front", color: "#2563eb", status: "Active",
};
const emptyPackage = {
  name: "", sku: "", category: "", bayType: "", duration: "", baseLaborCost: "",
  partsCost: "", certification: "", description: "", checkpoints: [""], status: "Active",
};
const requiredCategory = ["name", "description", "bayType", "icon", "color", "status"];
const requiredPackage = ["name", "sku", "category", "bayType", "duration", "baseLaborCost",
  "partsCost", "certification", "description", "status"];

function valueFromResponse(response, key) {
  return response?.data?.data?.[key] ?? response?.data?.[key] ?? response?.data?.data ?? response?.data;
}
function getCategoryId(c) { return String(c?._id ?? c?.id ?? ""); }
function getPackageCategoryId(p) {
  return String(typeof p.category === "object" ? p.category?._id ?? p.category?.id : p.category ?? p.categoryId ?? "");
}
function normalizeCategory(c) {
  return {
    ...c, id: getCategoryId(c), name: c.name ?? c.categoryName ?? "",
    bayType: c.bayType ?? c.targetBayType ?? "", description: c.description ?? "",
    icon: c.icon ?? "car-front", color: c.color ?? "#2563eb", status: c.status ?? "Active"
  };
}
function normalizePackage(p, categories) {
  const catId = getPackageCategoryId(p);
  const cat = categories.find(c => c.id === catId);
  const checkpoints = (p.checkpoints ?? []).map(x => typeof x === "string" ? x : x.text ?? "");
  return {
    ...p, id: String(p._id ?? p.id ?? ""), name: p.name ?? p.packageName ?? "",
    sku: p.sku ?? p.code ?? "", category: catId,
    categoryName: p.category?.name ?? p.categoryName ?? cat?.name ?? "",
    bayType: p.bayType ?? p.targetBayType ?? "", duration: p.duration ?? p.estimatedDuration ?? "",
    baseLaborCost: p.baseLaborCost ?? "", partsCost: p.partsCost ?? "", certification: p.certification ?? "",
    description: p.description ?? "", checkpoints, status: p.status ?? "Active"
  };
}

function Modal({ title, onClose, children, onSubmit, saving }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3" onMouseDown={e => e.target === e.currentTarget && !saving && onClose()}>
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg p-2 hover:bg-slate-100"><X size={18} /></button>
        </div>
        <form onSubmit={onSubmit} className="space-y-4 p-5">
          {children}
          <div className="flex justify-end gap-3 border-t pt-4">
            <button type="button" disabled={saving} onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-bold text-white disabled:opacity-60">{saving ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
const Field = ({ label, children, required = true }) => (
  <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">{label}{required && <span className="text-red-500"> *</span>}</span>{children}</label>
);
const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100";
const Select = ({ value, onChange, children }) => <select className={inputClass} value={value} onChange={onChange}>{children}</select>;

export default function ServiceCategories() {
  const [categories, setCategories] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [categoryModal, setCategoryModal] = useState(false);
  const [packageModal, setPackageModal] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [editPackage, setEditPackage] = useState(null);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [packageForm, setPackageForm] = useState(emptyPackage);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, pkgRes] = await Promise.all([
        api.get("/services/categories"), api.get("/services/packages"),
      ]);
      const catsRaw = valueFromResponse(catRes, "categories");
      const cats = (Array.isArray(catsRaw) ? catsRaw : []).map(normalizeCategory);
      const pkgRaw = valueFromResponse(pkgRes, "packages");
      setCategories(cats);
      setPackages((Array.isArray(pkgRaw) ? pkgRaw : []).map(p => normalizePackage(p, cats)));
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not load catalog. Verify backend routes and admin authentication.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter(p => (categoryFilter === "all" || p.category === categoryFilter) &&
      (!q || [p.name, p.sku, p.categoryName, p.bayType].some(v => String(v ?? "").toLowerCase().includes(q))));
  }, [packages, search, categoryFilter]);

  const openCategory = c => {
    setEditCategory(c ?? null);
    setCategoryForm(c ? { name: c.name, description: c.description, bayType: c.bayType, icon: c.icon, color: c.color, status: c.status } : { ...emptyCategory });
    setCategoryModal(true);
  };
  const openPackage = p => {
    setEditPackage(p ?? null);
    setPackageForm(p ? {
      name: p.name, sku: p.sku, category: p.category, bayType: p.bayType,
      duration: String(p.duration), baseLaborCost: String(p.baseLaborCost), partsCost: String(p.partsCost),
      certification: p.certification, description: p.description, checkpoints: p.checkpoints.length ? [...p.checkpoints] : [""], status: p.status
    } : { ...emptyPackage });
    setPackageModal(true);
  };
  const changeCategory = (key, val) => setCategoryForm(prev => ({ ...prev, [key]: val }));
  const changePackage = (key, val) => setPackageForm(prev => ({ ...prev, [key]: val }));

  const saveCategory = async e => {
    e.preventDefault();
    const missing = requiredCategory.filter(k => !String(categoryForm[k] ?? "").trim());
    if (missing.length) { toast.error(`Complete all required fields: ${missing.join(", ")}`); return; }
    setSaving(true);
    try {
      const url = editCategory ? `/services/categories/${editCategory.id}` : "/services/categories";
      const response = editCategory ? await api.patch(url, categoryForm) : await api.post(url, categoryForm);
      const saved = normalizeCategory(valueFromResponse(response, "category"));
      setCategories(prev => editCategory ? prev.map(c => c.id === editCategory.id ? saved : c) : [saved, ...prev]);
      toast.success(editCategory ? "Category updated successfully." : "Category created successfully.");
      setCategoryModal(false);
    } catch (err) { toast.error(err.response?.data?.message || "Unable to save category."); }
    finally { setSaving(false); }
  };

  const savePackage = async e => {
    e.preventDefault();
    const cleaned = { ...packageForm, checkpoints: packageForm.checkpoints.map(x => x.trim()).filter(Boolean) };
    const missing = requiredPackage.filter(k => !String(cleaned[k] ?? "").trim());
    if (missing.length || !cleaned.checkpoints.length) {
      toast.error(`Complete all required fields${!cleaned.checkpoints.length ? " and add at least one checkpoint" : `: ${missing.join(", ")}`}.`); return;
    }
    if (!Number.isFinite(Number(cleaned.duration)) || Number(cleaned.duration) <= 0 ||
      !Number.isFinite(Number(cleaned.baseLaborCost)) || Number(cleaned.baseLaborCost) < 0 ||
      !Number.isFinite(Number(cleaned.partsCost)) || Number(cleaned.partsCost) < 0) {
      toast.error("Duration must be greater than zero and costs must be valid non-negative numbers."); return;
    }
    cleaned.duration = Number(cleaned.duration);
    cleaned.baseLaborCost = Number(cleaned.baseLaborCost);
    cleaned.partsCost = Number(cleaned.partsCost);
    setSaving(true);
    try {
      const url = editPackage ? `/services/packages/${editPackage.id}` : "/services/packages";
      const response = editPackage ? await api.patch(url, cleaned) : await api.post(url, cleaned);
      const saved = valueFromResponse(response, "package");
      const normalized = normalizePackage(saved, categories);
      setPackages(prev => editPackage ? prev.map(p => p.id === editPackage.id ? normalized : p) : [normalized, ...prev]);
      toast.success(editPackage ? "Service package updated successfully." : "Service package created successfully.");
      setPackageModal(false);
    } catch (err) { toast.error(err.response?.data?.message || "Unable to save service package."); }
    finally { setSaving(false); }
  };

  const toggleStatus = async c => {
    const status = c.status === "Active" ? "Inactive" : "Active";
    try {
      const r = await api.patch(`/services/categories/${c.id}`, { status });
      const updated = normalizeCategory(valueFromResponse(r, "category"));
      setCategories(prev => prev.map(x => x.id === c.id ? updated : x));
      toast.success(`Category set to ${status}.`);
    } catch (e) { toast.error(e.response?.data?.message || "Could not update category status."); }
  };
  const exportCSV = () => {
    const cols = ["name", "sku", "categoryName", "bayType", "duration", "baseLaborCost", "partsCost", "certification", "status"];
    const csv = [cols.join(","), ...filtered.map(p => cols.map(k => `"${String(p[k] ?? "").replaceAll('"', '""')}"`).join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const href = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = href; a.download = "service-catalog.csv"; a.click(); URL.revokeObjectURL(href);
    toast.success("Catalog exported.");
  };

  return (
    <main className="mx-auto w-full max-w-[1800px] space-y-5">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div><h1 className="text-3xl font-extrabold text-[#10243b]">Service Categories &amp;<br className="hidden sm:block" /> Service Packages</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-600">Manage service catalog categories, pricing, durations, bay allocation and package checkpoints.</p>
          <div className="mt-3 text-xs font-semibold text-blue-800">{categories.filter(c => c.status === "Active").length} Active Categories · {packages.filter(p => p.status === "Active").length} Active Packages</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportCSV} className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-3 text-sm font-bold"><Download size={16} /> Export CSV</button>
          <button onClick={() => openCategory()} className="inline-flex items-center gap-2 rounded-lg bg-[#10243b] px-4 py-3 text-sm font-bold text-white"><FolderPlus size={16} /> Add Category</button>
          <button onClick={() => openPackage()} className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-3 text-sm font-bold text-white"><Plus size={16} /> Add New Service</button>
        </div>
      </header>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="overflow-x-auto">
          <table className="min-w-[1050px] w-full text-left text-xs">
            <thead className="bg-indigo-50 text-[10px] uppercase tracking-wide text-slate-500"><tr>
              <th className="p-4">Category / Service Package</th><th className="p-4">SKU / Bay</th><th className="p-4">Duration</th><th className="p-4">Labor + Parts (Rs.)</th><th className="p-4">Checkpoints</th><th className="p-4">Status</th><th className="p-4">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan="7" className="p-12 text-center text-slate-500">Loading catalog…</td></tr> :
                filtered.length === 0 ? <tr><td colSpan="7" className="p-12 text-center text-slate-500">No service packages found. Add a category and package to get started.</td></tr> :
                  filtered.map(p => <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-4"><div className="font-bold text-slate-900">{p.name}</div><div className="mt-1 text-slate-500">{p.categoryName || "Category unavailable"}</div><div className="mt-1 text-slate-400">{p.sku}</div></td>
                    <td className="p-4">{p.bayType}</td><td className="p-4">{p.duration} min</td><td className="p-4 font-semibold">Rs. {Number(p.baseLaborCost).toLocaleString()} + {Number(p.partsCost).toLocaleString()}</td>
                    <td className="max-w-[230px] p-4">{p.checkpoints.join(" · ")}</td><td className="p-4"><span className={`rounded-full px-3 py-1 font-bold ${p.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{p.status}</span></td>
                    <td className="p-4"><button onClick={() => openPackage(p)} className="rounded p-2 text-slate-600 hover:bg-orange-50 hover:text-orange-600" title="Edit package"><Pencil size={16} /></button></td>
                  </tr>)}
            </tbody>
          </table>
        </div>
        <div className="border-t bg-slate-50 px-4 py-3 text-xs text-slate-500">Showing {filtered.length} service packages from {categories.length} categories.</div>
      </section>

      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-slate-900">Manage Categories</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map(c => <article key={c.id} className="flex items-start justify-between rounded-lg border p-4">
            <div className="flex gap-3"><span className="mt-1 h-4 w-4 rounded-full" style={{ backgroundColor: c.color }} /><div><div className="font-bold text-slate-800">{c.name}</div><p className="mt-1 text-xs text-slate-500">{c.description}</p><p className="mt-1 text-xs text-slate-500">Bay: {c.bayType} · {c.status}</p></div></div>
            <div className="flex"><button onClick={() => openCategory(c)} className="p-2 text-slate-600" title="Edit category"><Pencil size={15} /></button><button onClick={() => toggleStatus(c)} className="p-2 text-slate-600" title="Toggle status"><RefreshCw size={15} /></button></div>
          </article>)}
        </div>
      </section>

      {categoryModal && <Modal title={editCategory ? "Edit Service Category" : "Add Service Category"} onClose={() => setCategoryModal(false)} onSubmit={saveCategory} saving={saving}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Category Name"><input className={inputClass} value={categoryForm.name} onChange={e => changeCategory("name", e.target.value)} maxLength={100} /></Field>
          <Field label="Recommended Workshop Bay"><input className={inputClass} value={categoryForm.bayType} onChange={e => changeCategory("bayType", e.target.value)} placeholder="e.g. Diagnostic Bay" /></Field>
          <Field label="Icon name"><input className={inputClass} value={categoryForm.icon} onChange={e => changeCategory("icon", e.target.value)} placeholder="e.g. car-front" /></Field>
          <Field label="Theme Color"><div className="flex gap-2"><input type="color" value={/^#[0-9a-f]{6}$/i.test(categoryForm.color) ? categoryForm.color : "#2563eb"} onChange={e => changeCategory("color", e.target.value)} className="h-10 w-14 rounded border" /><input className={inputClass} value={categoryForm.color} onChange={e => changeCategory("color", e.target.value)} placeholder="#2563eb" /></div></Field>
          <Field label="Status"><Select value={categoryForm.status} onChange={e => changeCategory("status", e.target.value)}><option>Active</option><option>Inactive</option></Select></Field>
          <div className="md:col-span-2"><Field label="Description"><textarea className={inputClass} rows="3" value={categoryForm.description} onChange={e => changeCategory("description", e.target.value)} /></Field></div>
        </div>
      </Modal>}

      {packageModal && <Modal title={editPackage ? "Edit Service Package" : "Add New Service Package"} onClose={() => setPackageModal(false)} onSubmit={savePackage} saving={saving}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Service Package Name"><input className={inputClass} value={packageForm.name} onChange={e => changePackage("name", e.target.value)} /></Field>
          <Field label="Service Code / SKU"><input className={inputClass} value={packageForm.sku} onChange={e => changePackage("sku", e.target.value.toUpperCase())} /></Field>
          <Field label="Service Category"><Select value={packageForm.category} onChange={e => changePackage("category", e.target.value)}><option value="">Select category</option>{categories.filter(c => c.status === "Active" || c.id === packageForm.category).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label="Recommended Bay Type"><input className={inputClass} value={packageForm.bayType} onChange={e => changePackage("bayType", e.target.value)} /></Field>
          <Field label="Estimated Duration (minutes)"><input type="number" min="1" className={inputClass} value={packageForm.duration} onChange={e => changePackage("duration", e.target.value)} /></Field>
          <Field label="Base Labor Cost (Rs.)"><input type="number" min="0" step="0.01" className={inputClass} value={packageForm.baseLaborCost} onChange={e => changePackage("baseLaborCost", e.target.value)} /></Field>
          <Field label="OEM Parts & Consumables (Rs.)"><input type="number" min="0" step="0.01" className={inputClass} value={packageForm.partsCost} onChange={e => changePackage("partsCost", e.target.value)} /></Field>
          <Field label="Minimum Technician Certification"><input className={inputClass} value={packageForm.certification} onChange={e => changePackage("certification", e.target.value)} /></Field>
          <Field label="Package Status"><Select value={packageForm.status} onChange={e => changePackage("status", e.target.value)}><option>Active</option><option>Inactive</option><option>Draft</option></Select></Field>
          <div className="md:col-span-2"><Field label="Service Description & Bay Inspection Scope"><textarea rows="3" className={inputClass} value={packageForm.description} onChange={e => changePackage("description", e.target.value)} /></Field></div>
          <div className="md:col-span-2"><Field label="Service Checkpoints & Inclusions (Client Visible)">
            <div className="space-y-2">{packageForm.checkpoints.map((cp, i) => <div key={i} className="flex gap-2"><input className={inputClass} value={cp} onChange={e => setPackageForm(prev => ({ ...prev, checkpoints: prev.checkpoints.map((v, j) => j === i ? e.target.value : v) }))} placeholder={`Checkpoint ${i + 1}`} /><button type="button" onClick={() => setPackageForm(prev => ({ ...prev, checkpoints: prev.checkpoints.filter((_, j) => j !== i) }))} className="rounded border px-3 text-red-500" title="Remove checkpoint"><Trash2 size={16} /></button></div>)}</div>
            <button type="button" onClick={() => setPackageForm(prev => ({ ...prev, checkpoints: [...prev.checkpoints, ""] }))} className="mt-2 text-sm font-bold text-orange-600">+ Add Checkpoint</button>
          </Field></div>
        </div>
      </Modal>}
    </main>
  );
}
