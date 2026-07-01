import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, ShieldCheck, Link2 } from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { useToast } from '../context/ToastContext';
import { getAllUsers, registerUserAsAdmin, linkEmployeeToUser } from '../api/users';
import { getEmployees } from '../api/employees';

const EMPTY_FORM = { username: '', password: '', role: 'USER', employeeId: '' };

export default function Users() {
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [linkTarget, setLinkTarget] = useState(null);
  const [linkEmployeeId, setLinkEmployeeId] = useState('');
  const [linking, setLinking] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [u, e] = await Promise.all([getAllUsers(), getEmployees().catch(() => [])]);
      setUsers(u);
      setEmployees(e);
    } catch {
      toast.error('Could not load users.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => (u.username || '').toLowerCase().includes(q));
  }, [users, search]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await registerUserAsAdmin(form);
      setUsers((list) => [...list, created]);
      toast.success('Account created.');
      setModalOpen(false);
    } catch (err) {
      toast.error(err.response?.status === 403 ? "You don't have permission to do that." : 'Could not create account.');
    } finally {
      setSaving(false);
    }
  }

  function openLink(user) {
    setLinkTarget(user);
    setLinkEmployeeId(user.employee?.id ?? '');
  }

  async function handleLink() {
    if (!linkTarget) return;
    setLinking(true);
    try {
      const updated = await linkEmployeeToUser(linkTarget.id, linkEmployeeId || null);
      setUsers((list) => list.map((u) => (u.id === linkTarget.id ? updated : u)));
      toast.success(linkEmployeeId ? 'Account linked to employee.' : 'Account unlinked.');
      setLinkTarget(null);
    } catch {
      toast.error('Could not update the employee link.');
    } finally {
      setLinking(false);
    }
  }

  return (
    <>
      <Topbar title="Users" subtitle="Accounts with access to this console." />
      <div className="content">
        <div className="banner banner-warn">
          Linking a User account to an employee lets that person submit leave requests for themselves on the Payroll &amp; Leave page.
        </div>

        <div className="page-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input placeholder="Search by username…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={15} /> Add user
          </button>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="page-loading"><span className="spinner" /></div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={ShieldCheck} title={search ? 'No matching users' : 'No users yet'} message={search ? 'Try a different search term.' : 'Add the first account to get started.'} />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Linked employee</th>
                  <th>User ID</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td className="cell-strong">{u.username}</td>
                    <td><span className={`badge ${u.role === 'ADMIN' ? 'badge-accent' : 'badge-neutral'}`}>{u.role}</span></td>
                    <td>{u.employee?.name || <span style={{ color: 'var(--text-faint)' }}>Not linked</span>}</td>
                    <td className="cell-mono">#{u.id}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" onClick={() => openLink(u)} aria-label="Link employee"><Link2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        title="Add user"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Add user'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="u-username">Username</label>
            <input id="u-username" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="u-password">Password</label>
            <input id="u-password" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="u-role">Role</label>
            <select id="u-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="u-employee">Linked employee (optional)</label>
            <select id="u-employee" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              <option value="">Not linked</option>
              {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
            </select>
            <div className="helper-text">Needed if this person should be able to submit their own leave requests.</div>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!linkTarget}
        title={`Link "${linkTarget?.username || ''}" to an employee`}
        onClose={() => setLinkTarget(null)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setLinkTarget(null)} disabled={linking}>Cancel</button>
            <button className="btn btn-primary" onClick={handleLink} disabled={linking}>
              {linking ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Save'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label htmlFor="link-employee">Employee</label>
          <select id="link-employee" value={linkEmployeeId} onChange={(e) => setLinkEmployeeId(e.target.value)}>
            <option value="">Not linked</option>
            {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
          </select>
        </div>
      </Modal>
    </>
  );
}
