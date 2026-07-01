import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Briefcase } from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getEmployees, createEmployee, updateEmployee, deleteEmployee } from '../api/employees';

const EMPTY_FORM = { name: '', email: '', department: '', salary: '' };

function formatCurrency(value) {
  const n = Number(value || 0);
  return n.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
}

export default function Employees() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [employees, setEmployees] = useState([]);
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
      setEmployees(await getEmployees());
    } catch {
      toast.error('Could not load employees.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) => [e.name, e.email, e.department].some((v) => (v || '').toLowerCase().includes(q)));
  }, [employees, search]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(emp) {
    setEditing(emp);
    setForm({ name: emp.name || '', email: emp.email || '', department: emp.department || '', salary: emp.salary ?? '' });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, salary: form.salary === '' ? null : Number(form.salary) };
      if (editing) {
        const updated = await updateEmployee(editing.id, payload);
        setEmployees((list) => list.map((x) => (x.id === editing.id ? updated : x)));
        toast.success('Employee updated.');
      } else {
        const created = await createEmployee(payload);
        setEmployees((list) => [...list, created]);
        toast.success('Employee added.');
      }
      setModalOpen(false);
    } catch {
      toast.error('Could not save employee.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEmployee(deleteTarget.id);
      setEmployees((list) => list.filter((x) => x.id !== deleteTarget.id));
      toast.success('Employee deleted.');
      setDeleteTarget(null);
    } catch {
      toast.error('Could not delete employee.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Topbar title="Employees" subtitle="Your team, organized by department." />
      <div className="content">
        <div className="page-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input placeholder="Search by name, department…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {isAdmin && (
            <button className="btn btn-primary" onClick={openCreate}>
              <Plus size={15} /> Add employee
            </button>
          )}
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="page-loading"><span className="spinner" /></div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={search ? 'No matching employees' : 'No employees yet'}
              message={search ? 'Try a different search term.' : isAdmin ? 'Add your first employee to get started.' : 'Employees added by an admin will appear here.'}
            />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Email</th>
                  <th>Salary</th>
                  {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp) => (
                  <tr key={emp.id}>
                    <td className="cell-strong">{emp.name}</td>
                    <td><span className="badge badge-info">{emp.department || '—'}</span></td>
                    <td>{emp.email || '—'}</td>
                    <td className="cell-mono">{emp.salary != null ? formatCurrency(emp.salary) : '—'}</td>
                    {isAdmin && (
                      <td>
                        <div className="row-actions">
                          <button className="icon-btn" onClick={() => openEdit(emp)} aria-label="Edit"><Pencil size={14} /></button>
                          <button className="icon-btn danger" onClick={() => setDeleteTarget(emp)} aria-label="Delete"><Trash2 size={14} /></button>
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
        title={editing ? 'Edit employee' : 'Add employee'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (editing ? 'Save changes' : 'Add employee')}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="e-name">Name</label>
            <input id="e-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="e-email">Email</label>
              <input id="e-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="e-dept">Department</label>
              <input id="e-dept" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="e-salary">Salary</label>
            <input id="e-salary" type="number" step="0.01" min="0" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this employee?"
        message={deleteTarget ? `"${deleteTarget.name}" will be permanently removed.` : ''}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </>
  );
}
