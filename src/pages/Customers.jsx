import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Users2 } from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../api/customers';

const EMPTY_FORM = { name: '', email: '', phone: '', address: '', companyName: '' };

export default function Customers() {
  const { isAdmin } = useAuth();
  const toast = useToast();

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
      const data = await getCustomers();
      setCustomers(data);
    } catch {
      toast.error('Could not load customers.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.name, c.email, c.companyName, c.phone].some((v) => (v || '').toLowerCase().includes(q))
    );
  }, [customers, search]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(customer) {
    setEditing(customer);
    setForm({
      name: customer.name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
      companyName: customer.companyName || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const updated = await updateCustomer(editing.id, form);
        setCustomers((list) => list.map((c) => (c.id === editing.id ? updated : c)));
        toast.success('Customer updated.');
      } else {
        const created = await createCustomer(form);
        setCustomers((list) => [...list, created]);
        toast.success('Customer added.');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.response?.status === 403 ? "You don't have permission to do that." : 'Could not save customer.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCustomer(deleteTarget.id);
      setCustomers((list) => list.filter((c) => c.id !== deleteTarget.id));
      toast.success('Customer deleted.');
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete customer.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Topbar title="Customers" subtitle="Everyone you do business with." />
      <div className="content">
        <div className="page-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input placeholder="Search by name, company, email…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {isAdmin && (
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={15} /> Add customer
            </button>
          )}
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="page-loading"><span className="spinner" /></div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Users2}
              title={search ? 'No matching customers' : 'No customers yet'}
              message={search ? 'Try a different search term.' : isAdmin ? 'Add your first customer to get started.' : 'Customers added by an admin will appear here.'}
            />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Address</th>
                  {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td className="cell-strong">{c.name}</td>
                    <td>{c.companyName || '—'}</td>
                    <td>{c.email || '—'}</td>
                    <td className="cell-mono">{c.phone || '—'}</td>
                    <td>{c.address || '—'}</td>
                    {isAdmin && (
                      <td>
                        <div className="row-actions">
                          <button className="icon-btn" onClick={() => openEdit(c)} aria-label="Edit"><Pencil size={14} /></button>
                          <button className="icon-btn danger" onClick={() => setDeleteTarget(c)} aria-label="Delete"><Trash2 size={14} /></button>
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
        title={editing ? 'Edit customer' : 'Add customer'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (editing ? 'Save changes' : 'Add customer')}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave} id="customer-form">
          <div className="form-group">
            <label htmlFor="c-name">Name</label>
            <input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="c-company">Company</label>
            <input id="c-company" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="c-email">Email</label>
              <input id="c-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="c-phone">Phone</label>
              <input id="c-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="c-address">Address</label>
            <input id="c-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this customer?"
        message={deleteTarget ? `"${deleteTarget.name}" will be permanently removed.` : ''}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </>
  );
}
