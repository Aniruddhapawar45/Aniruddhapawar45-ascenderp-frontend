import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Boxes, AlertTriangle } from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInventory, getLowStock, createInventoryItem, updateInventoryItem, deleteInventoryItem } from '../api/inventory';

const EMPTY_FORM = { productName: '', quantity: '', price: '', supplier: '' };
const LOW_STOCK_THRESHOLD_HINT = 10; // purely informational badge cutoff in the UI

function formatCurrency(value) {
  const n = Number(value || 0);
  return n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

export default function Inventory() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load(showLowOnly) {
    setLoading(true);
    try {
      setItems(showLowOnly ? await getLowStock() : await getInventory());
    } catch {
      toast.error('Could not load inventory.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(lowOnly); }, [lowOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => [i.productName, i.supplier].some((v) => (v || '').toLowerCase().includes(q)));
  }, [items, search]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditing(item);
    setForm({
      productName: item.productName || '',
      quantity: item.quantity ?? '',
      price: item.price ?? '',
      supplier: item.supplier || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        quantity: form.quantity === '' ? null : Number(form.quantity),
        price: form.price === '' ? null : Number(form.price),
      };
      if (editing) {
        const updated = await updateInventoryItem(editing.id, payload);
        setItems((list) => list.map((x) => (x.id === editing.id ? updated : x)));
        toast.success('Product updated.');
      } else {
        const created = await createInventoryItem(payload);
        setItems((list) => [...list, created]);
        toast.success('Product added.');
      }
      setModalOpen(false);
    } catch {
      toast.error('Could not save product.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInventoryItem(deleteTarget.id);
      setItems((list) => list.filter((x) => x.id !== deleteTarget.id));
      toast.success('Product deleted.');
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete product.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Topbar title="Inventory" subtitle="Stock levels across all products." />
      <div className="content">
        <div className="page-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input placeholder="Search by product, supplier…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="toolbar-actions">
            <button
              className={`btn btn-sm ${lowOnly ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setLowOnly((v) => !v)}
            >
              <AlertTriangle size={14} /> {lowOnly ? 'Showing low stock' : 'Low stock only'}
            </button>
            {isAdmin && (
              <button className="btn btn-primary" onClick={openCreate}>
                <Plus size={15} /> Add product
              </button>
            )}
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="page-loading"><span className="spinner" /></div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title={lowOnly ? 'Nothing low on stock' : search ? 'No matching products' : 'No products yet'}
              message={lowOnly ? 'Every product is above the low-stock threshold.' : search ? 'Try a different search term.' : isAdmin ? 'Add your first product to get started.' : 'Products added by an admin will appear here.'}
            />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Supplier</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="cell-strong">{item.productName}</td>
                    <td>{item.supplier || '—'}</td>
                    <td>
                      {item.quantity != null && item.quantity <= LOW_STOCK_THRESHOLD_HINT ? (
                        <span className="badge badge-warn">{item.quantity}</span>
                      ) : (
                        item.quantity ?? '—'
                      )}
                    </td>
                    <td className="cell-mono">{item.price != null ? formatCurrency(item.price) : '—'}</td>
                    {isAdmin && (
                      <td>
                        <div className="row-actions">
                          <button className="icon-btn" onClick={() => openEdit(item)} aria-label="Edit"><Pencil size={14} /></button>
                          <button className="icon-btn danger" onClick={() => setDeleteTarget(item)} aria-label="Delete"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit product' : 'Add product'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (editing ? 'Save changes' : 'Add product')}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="i-name">Product name</label>
            <input id="i-name" required value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="i-qty">Quantity</label>
              <input id="i-qty" type="number" min="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="i-price">Price</label>
              <input id="i-price" type="number" step="0.01" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="i-supplier">Supplier</label>
            <input id="i-supplier" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this product?"
        message={deleteTarget ? `"${deleteTarget.productName}" will be permanently removed.` : ''}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </>
  );
}
