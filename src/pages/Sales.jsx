import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Receipt } from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getSales, createSale, updateSale, deleteSale } from '../api/sales';
import { getCustomers } from '../api/customers';

const EMPTY_FORM = { productName: '', quantity: '', totalAmount: '', saleDate: '', customerId: '' };

function formatCurrency(value) {
  const n = Number(value || 0);
  return n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

export default function Sales() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [sales, setSales] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [salesData, customersData] = await Promise.all([
        getSales(),
        getCustomers().catch(() => []),
      ]);
      setSales(salesData);
      setCustomers(customersData);
    } catch {
      toast.error('Could not load sales.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter((s) => [s.productName, s.customer?.name].some((v) => (v || '').toLowerCase().includes(q)));
  }, [sales, search]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, saleDate: new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  }

  function openEdit(sale) {
    setEditing(sale);
    setForm({
      productName: sale.productName || '',
      quantity: sale.quantity ?? '',
      totalAmount: sale.totalAmount ?? '',
      saleDate: sale.saleDate || '',
      customerId: sale.customer?.id ?? '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await updateSale(editing.id, form);
        setSales((list) => list.map((x) => (x.id === editing.id ? updated : x)));
        toast.success('Sale updated.');
      } else {
        const created = await createSale(form);
        setSales((list) => [...list, created]);
        toast.success('Sale recorded.');
      }
      setModalOpen(false);
    } catch {
      toast.error('Could not save sale.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSale(deleteTarget.id);
      setSales((list) => list.filter((x) => x.id !== deleteTarget.id));
      toast.success('Sale deleted.');
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete sale.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Topbar title="Sales" subtitle="Every recorded sale, by product and customer." />
      <div className="content">
        <div className="page-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input placeholder="Search by product, customer…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {isAdmin && (
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={15} /> Record sale
            </button>
          )}
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="page-loading"><span className="spinner" /></div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title={search ? 'No matching sales' : 'No sales recorded yet'}
              message={search ? 'Try a different search term.' : isAdmin ? 'Record your first sale to get started.' : 'Sales recorded by an admin will appear here.'}
            />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Customer</th>
                  <th>Quantity</th>
                  <th>Total</th>
                  <th>Date</th>
                  {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((sale) => (
                  <tr key={sale.id}>
                    <td className="cell-strong">{sale.productName}</td>
                    <td>{sale.customer?.name || '—'}</td>
                    <td>{sale.quantity ?? '—'}</td>
                    <td className="cell-mono">{sale.totalAmount != null ? formatCurrency(sale.totalAmount) : '—'}</td>
                    <td className="cell-mono">{sale.saleDate || '—'}</td>
                    {isAdmin && (
                      <td>
                        <div className="row-actions">
                          <button className="icon-btn" onClick={() => openEdit(sale)} aria-label="Edit"><Pencil size={14} /></button>
                          <button className="icon-btn danger" onClick={() => setDeleteTarget(sale)} aria-label="Delete"><Trash2 size={14} /></button>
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
        title={editing ? 'Edit sale' : 'Record sale'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (editing ? 'Save changes' : 'Record sale')}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="s-product">Product name</label>
            <input id="s-product" required value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="s-customer">Customer</label>
            <select id="s-customer" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
              <option value="">No customer linked</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="s-qty">Quantity</label>
              <input id="s-qty" type="number" min="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="s-total">Total amount</label>
              <input id="s-total" type="number" step="0.01" min="0" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="s-date">Sale date</label>
            <input id="s-date" type="date" value={form.saleDate} onChange={(e) => setForm({ ...form, saleDate: e.target.value })} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this sale?"
        message={deleteTarget ? `The sale of "${deleteTarget.productName}" will be permanently removed.` : ''}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </>
  );
}
