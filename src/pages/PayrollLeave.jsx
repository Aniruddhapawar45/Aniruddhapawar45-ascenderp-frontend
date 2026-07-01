import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, Pencil, Trash2, Wallet, CalendarDays, CheckCircle2, XCircle, Sparkles, X,
} from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getEmployees } from '../api/employees';
import { getPayroll, createPayroll, updatePayroll, deletePayroll, markPayrollPaid, generatePayroll } from '../api/payroll';
import { getLeaves, getMyLeaves, createLeave, updateLeave, deleteLeave, approveLeave, rejectLeave, getLeaveSummary } from '../api/leaves';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const PAYROLL_EMPTY = { baseSalary: '', deductions: '0', benefits: '0', payPeriodMonth: String(new Date().getMonth() + 1), payPeriodYear: String(new Date().getFullYear()), status: 'PENDING', paymentDate: '', employeeId: '' };
const LEAVE_EMPTY = { leaveType: 'CASUAL', startDate: '', endDate: '', reason: '', status: 'PENDING', remarks: '', employeeId: '' };

function formatCurrency(value) {
  const n = Number(value || 0);
  return n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

function periodLabel(month, year) {
  if (!month || !year) return '—';
  return `${MONTHS[month - 1]?.slice(0, 3) || month} ${year}`;
}

function statusBadgeClass(status) {
  switch ((status || '').toUpperCase()) {
    case 'PAID':
    case 'APPROVED':
      return 'badge-accent';
    case 'PENDING':
      return 'badge-warn';
    case 'REJECTED':
      return 'badge-danger';
    default:
      return 'badge-neutral';
  }
}

export default function PayrollLeave() {
  const { isAdmin, isLinkedToEmployee, employeeName } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('payroll'); // 'payroll' | 'leave'
  const [search, setSearch] = useState('');

  const [employees, setEmployees] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // payroll modal
  const [payrollModalOpen, setPayrollModalOpen] = useState(false);
  const [payrollEditing, setPayrollEditing] = useState(null);
  const [payrollForm, setPayrollForm] = useState(PAYROLL_EMPTY);
  const [payrollSaving, setPayrollSaving] = useState(false);
  const [payrollDeleteTarget, setPayrollDeleteTarget] = useState(null);
  const [payrollDeleting, setPayrollDeleting] = useState(false);

  // generate-payroll modal
  const [generateOpen, setGenerateOpen] = useState(false);
  const [generateMonth, setGenerateMonth] = useState(String(new Date().getMonth() + 1));
  const [generateYear, setGenerateYear] = useState(String(new Date().getFullYear()));
  const [generating, setGenerating] = useState(false);

  // leave modal
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveEditing, setLeaveEditing] = useState(null);
  const [leaveForm, setLeaveForm] = useState(LEAVE_EMPTY);
  const [leaveSaving, setLeaveSaving] = useState(false);
  const [leaveDeleteTarget, setLeaveDeleteTarget] = useState(null);
  const [leaveDeleting, setLeaveDeleting] = useState(false);
  const [decidingId, setDecidingId] = useState(null);

  async function loadAll() {
    setLoading(true);
    try {
      const [emp, pay, lv, sum] = await Promise.all([
        getEmployees().catch(() => []),
        getPayroll().catch(() => []),
        (isAdmin ? getLeaves() : getMyLeaves()).catch(() => []),
        isAdmin ? getLeaveSummary().catch(() => null) : Promise.resolve(null),
      ]);
      setEmployees(emp);
      setPayroll(pay);
      setLeaves(lv);
      setSummary(sum);
    } catch {
      toast.error('Could not load payroll/leave data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const employeeById = useMemo(() => {
    const map = {};
    employees.forEach((e) => { map[e.id] = e; });
    return map;
  }, [employees]);

  const filteredPayroll = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payroll;
    return payroll.filter((p) => (p.employee?.name || employeeById[p.employee?.id]?.name || '').toLowerCase().includes(q));
  }, [payroll, search, employeeById]);

  const filteredLeaves = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return leaves;
    return leaves.filter((l) => [(l.employee?.name || employeeById[l.employee?.id]?.name), l.leaveType].some((x) => (x || '').toLowerCase().includes(q)));
  }, [leaves, search, employeeById]);

  // ===================== PAYROLL =====================

  function openPayrollCreate() {
    setPayrollEditing(null);
    setPayrollForm(PAYROLL_EMPTY);
    setPayrollModalOpen(true);
  }

  function openPayrollEdit(p) {
    setPayrollEditing(p);
    setPayrollForm({
      baseSalary: p.baseSalary ?? '',
      deductions: p.deductions ?? '0',
      benefits: p.benefits ?? '0',
      payPeriodMonth: String(p.payPeriodMonth ?? ''),
      payPeriodYear: String(p.payPeriodYear ?? ''),
      status: p.status || 'PENDING',
      paymentDate: p.paymentDate || '',
      employeeId: p.employee?.id ?? '',
    });
    setPayrollModalOpen(true);
  }

  async function handlePayrollSave(e) {
    e.preventDefault();
    setPayrollSaving(true);
    try {
      if (payrollEditing) {
        const updated = await updatePayroll(payrollEditing.id, payrollForm);
        setPayroll((list) => list.map((x) => (x.id === payrollEditing.id ? updated : x)));
        toast.success('Payroll record updated.');
      } else {
        const created = await createPayroll(payrollForm);
        setPayroll((list) => [...list, created]);
        toast.success('Payroll record added.');
      }
      setPayrollModalOpen(false);
    } catch {
      toast.error('Could not save payroll record.');
    } finally {
      setPayrollSaving(false);
    }
  }

  async function handlePayrollDelete() {
    if (!payrollDeleteTarget) return;
    setPayrollDeleting(true);
    try {
      await deletePayroll(payrollDeleteTarget.id);
      setPayroll((list) => list.filter((x) => x.id !== payrollDeleteTarget.id));
      toast.success('Payroll record deleted.');
      setPayrollDeleteTarget(null);
    } catch {
      toast.error('Could not delete payroll record.');
    } finally {
      setPayrollDeleting(false);
    }
  }

  async function handleMarkPaid(p) {
    try {
      const updated = await markPayrollPaid(p.id);
      setPayroll((list) => list.map((x) => (x.id === p.id ? updated : x)));
      toast.success('Marked as paid.');
    } catch {
      toast.error('Could not update payment status.');
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    try {
      const created = await generatePayroll(generateMonth, generateYear);
      if (created.length === 0) {
        toast.info('Every employee already has a payroll record for that period.');
      } else {
        setPayroll((list) => [...list, ...created]);
        toast.success(`Generated ${created.length} payroll record${created.length === 1 ? '' : 's'}.`);
      }
      setGenerateOpen(false);
    } catch {
      toast.error('Could not generate payroll.');
    } finally {
      setGenerating(false);
    }
  }

  // ===================== LEAVE =====================

  function openLeaveCreate() {
    setLeaveEditing(null);
    setLeaveForm(LEAVE_EMPTY);
    setLeaveModalOpen(true);
  }

  function openLeaveEdit(l) {
    setLeaveEditing(l);
    setLeaveForm({
      leaveType: l.leaveType || 'CASUAL',
      startDate: l.startDate || '',
      endDate: l.endDate || '',
      reason: l.reason || '',
      status: l.status || 'PENDING',
      remarks: l.remarks || '',
      employeeId: l.employee?.id ?? '',
    });
    setLeaveModalOpen(true);
  }

  async function handleLeaveSave(e) {
    e.preventDefault();
    setLeaveSaving(true);
    try {
      if (leaveEditing) {
        const updated = await updateLeave(leaveEditing.id, leaveForm);
        setLeaves((list) => list.map((x) => (x.id === leaveEditing.id ? updated : x)));
        toast.success('Leave request updated.');
      } else {
        const created = await createLeave(leaveForm);
        setLeaves((list) => [...list, created]);
        toast.success('Leave request added.');
      }
      setLeaveModalOpen(false);
      getLeaveSummary().then(setSummary).catch(() => {});
    } catch {
      toast.error('Could not save leave request.');
    } finally {
      setLeaveSaving(false);
    }
  }

  async function handleLeaveDelete() {
    if (!leaveDeleteTarget) return;
    setLeaveDeleting(true);
    try {
      await deleteLeave(leaveDeleteTarget.id);
      setLeaves((list) => list.filter((x) => x.id !== leaveDeleteTarget.id));
      toast.success('Leave request deleted.');
      setLeaveDeleteTarget(null);
      getLeaveSummary().then(setSummary).catch(() => {});
    } catch {
      toast.error('Could not delete leave request.');
    } finally {
      setLeaveDeleting(false);
    }
  }

  async function handleDecision(leave, decision) {
    setDecidingId(leave.id);
    try {
      const updated = decision === 'approve' ? await approveLeave(leave.id) : await rejectLeave(leave.id);
      setLeaves((list) => list.map((x) => (x.id === leave.id ? updated : x)));
      toast.success(decision === 'approve' ? 'Leave approved.' : 'Leave rejected.');
      getLeaveSummary().then(setSummary).catch(() => {});
    } catch {
      toast.error('Could not update leave status.');
    } finally {
      setDecidingId(null);
    }
  }

  return (
    <>
      <Topbar title="Payroll & Leave" subtitle="Salaries, payslip status, and time-off requests." />
      <div className="content">
        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <button className={`btn btn-sm ${tab === 'payroll' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('payroll')}>
            <Wallet size={14} /> Payroll
          </button>
          <button className={`btn btn-sm ${tab === 'leave' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('leave')}>
            <CalendarDays size={14} /> Leave Requests
          </button>
        </div>

        {tab === 'leave' && isAdmin && summary && (
          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            <div className="stat-card"><div className="stat-label">Total requests</div><div className="stat-value">{summary.totalRequests}</div></div>
            <div className="stat-card"><div className="stat-label">Pending</div><div className="stat-value">{summary.pending}</div></div>
            <div className="stat-card"><div className="stat-label">Approved</div><div className="stat-value">{summary.approved}</div></div>
            <div className="stat-card"><div className="stat-label">Rejected</div><div className="stat-value">{summary.rejected}</div></div>
          </div>
        )}

        {tab === 'leave' && !isAdmin && !isLinkedToEmployee && (
          <div className="banner banner-warn">
            Your account isn't linked to an employee record yet, so you can't submit a leave request. Ask an admin to link your account from the Users page.
          </div>
        )}

        {tab === 'leave' && !isAdmin && isLinkedToEmployee && (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 0, marginBottom: 14 }}>
            Showing leave requests for <strong>{employeeName}</strong>.
          </p>
        )}

        <div className="page-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input placeholder={tab === 'payroll' ? 'Search by employee…' : 'Search by employee or leave type…'} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {isAdmin && tab === 'payroll' && (
            <div className="toolbar-actions">
              <button className="btn btn-ghost" onClick={() => setGenerateOpen(true)}><Sparkles size={14} /> Generate for a period</button>
              <button className="btn btn-primary" onClick={openPayrollCreate}><Plus size={15} /> Add record</button>
            </div>
          )}
          {isAdmin && tab === 'leave' && (
            <button className="btn btn-primary" onClick={openLeaveCreate}><Plus size={15} /> Add leave request</button>
          )}
          {!isAdmin && tab === 'leave' && (
            <button className="btn btn-primary" onClick={openLeaveCreate} disabled={!isLinkedToEmployee}><Plus size={15} /> Request leave</button>
          )}
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="page-loading"><span className="spinner" /></div>
          ) : tab === 'payroll' ? (
            filteredPayroll.length === 0 ? (
              <EmptyState icon={Wallet} title="No payroll records yet" message={isAdmin ? 'Generate payroll for a month, or add a record manually.' : 'Payroll records added by an admin will appear here.'} />
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Employee</th><th>Period</th><th>Base</th><th>Deductions</th><th>Benefits</th><th>Net pay</th><th>Status</th>
                    {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredPayroll.map((p) => (
                    <tr key={p.id}>
                      <td className="cell-strong">{p.employee?.name || employeeById[p.employee?.id]?.name || '—'}</td>
                      <td>{periodLabel(p.payPeriodMonth, p.payPeriodYear)}</td>
                      <td className="cell-mono">{formatCurrency(p.baseSalary)}</td>
                      <td className="cell-mono">{formatCurrency(p.deductions)}</td>
                      <td className="cell-mono">{formatCurrency(p.benefits)}</td>
                      <td className="cell-mono cell-strong">{formatCurrency(p.netSalary)}</td>
                      <td><span className={`badge ${statusBadgeClass(p.status)}`}>{p.status}</span></td>
                      {isAdmin && (
                        <td>
                          <div className="row-actions">
                            {p.status !== 'PAID' && (
                              <button className="btn btn-sm btn-ghost" onClick={() => handleMarkPaid(p)}>Mark paid</button>
                            )}
                            <button className="icon-btn" onClick={() => openPayrollEdit(p)} aria-label="Edit"><Pencil size={14} /></button>
                            <button className="icon-btn danger" onClick={() => setPayrollDeleteTarget(p)} aria-label="Delete"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : (
            filteredLeaves.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No leave requests yet" message={isAdmin ? 'Add a leave request to get started.' : (isLinkedToEmployee ? 'Submit your first leave request above.' : "Once your account is linked to an employee record, you'll be able to request leave here.")} />
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Employee</th><th>Type</th><th>Start</th><th>End</th><th>Days</th><th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeaves.map((l) => (
                    <tr key={l.id}>
                      <td className="cell-strong">{l.employee?.name || employeeById[l.employee?.id]?.name || '—'}</td>
                      <td><span className="badge badge-info">{l.leaveType}</span></td>
                      <td className="cell-mono">{l.startDate || '—'}</td>
                      <td className="cell-mono">{l.endDate || '—'}</td>
                      <td>{l.numberOfDays ?? '—'}</td>
                      <td><span className={`badge ${statusBadgeClass(l.status)}`}>{l.status}</span></td>
                      {isAdmin ? (
                        <td>
                          <div className="row-actions">
                            {l.status === 'PENDING' && (
                              <>
                                <button className="icon-btn" onClick={() => handleDecision(l, 'approve')} disabled={decidingId === l.id} aria-label="Approve"><CheckCircle2 size={14} /></button>
                                <button className="icon-btn danger" onClick={() => handleDecision(l, 'reject')} disabled={decidingId === l.id} aria-label="Reject"><XCircle size={14} /></button>
                              </>
                            )}
                            <button className="icon-btn" onClick={() => openLeaveEdit(l)} aria-label="Edit"><Pencil size={14} /></button>
                            <button className="icon-btn danger" onClick={() => setLeaveDeleteTarget(l)} aria-label="Delete"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      ) : (
                        <td>
                          <div className="row-actions">
                            {l.status === 'PENDING' ? (
                              <button className="btn btn-sm btn-ghost" onClick={() => setLeaveDeleteTarget(l)}>Cancel</button>
                            ) : (
                              <span style={{ color: 'var(--text-faint)', fontSize: 12.5 }}>—</span>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>

      {/* ---------- GENERATE PAYROLL MODAL ---------- */}
      {generateOpen && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setGenerateOpen(false); }}>
          <div className="modal" style={{ maxWidth: 380 }}>
            <div className="modal-header">
              <h3>Generate payroll</h3>
              <button className="icon-btn" onClick={() => setGenerateOpen(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 0 }}>
                Creates a payroll record for every employee who doesn't already have one for this period, using their current salary.
              </p>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="gen-month">Month</label>
                  <select id="gen-month" value={generateMonth} onChange={(e) => setGenerateMonth(e.target.value)}>
                    {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="gen-year">Year</label>
                  <input id="gen-year" type="number" value={generateYear} onChange={(e) => setGenerateYear(e.target.value)} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setGenerateOpen(false)} disabled={generating}>Cancel</button>
              <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
                {generating ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- PAYROLL MODAL ---------- */}
      <Modal
        open={payrollModalOpen}
        title={payrollEditing ? 'Edit payroll record' : 'Add payroll record'}
        onClose={() => setPayrollModalOpen(false)}
        width={500}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setPayrollModalOpen(false)} disabled={payrollSaving}>Cancel</button>
            <button className="btn btn-primary" onClick={handlePayrollSave} disabled={payrollSaving}>
              {payrollSaving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (payrollEditing ? 'Save changes' : 'Add record')}
            </button>
          </>
        }
      >
        <form onSubmit={handlePayrollSave}>
          <div className="form-group">
            <label htmlFor="pr-emp">Employee</label>
            <select id="pr-emp" required value={payrollForm.employeeId} onChange={(e) => setPayrollForm({ ...payrollForm, employeeId: e.target.value })}>
              <option value="">Select an employee</option>
              {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="pr-month">Month</label>
              <select id="pr-month" value={payrollForm.payPeriodMonth} onChange={(e) => setPayrollForm({ ...payrollForm, payPeriodMonth: e.target.value })}>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="pr-year">Year</label>
              <input id="pr-year" type="number" value={payrollForm.payPeriodYear} onChange={(e) => setPayrollForm({ ...payrollForm, payPeriodYear: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="pr-base">Base salary</label>
              <input id="pr-base" type="number" step="0.01" min="0" value={payrollForm.baseSalary} onChange={(e) => setPayrollForm({ ...payrollForm, baseSalary: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="pr-status">Status</label>
              <select id="pr-status" value={payrollForm.status} onChange={(e) => setPayrollForm({ ...payrollForm, status: e.target.value })}>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="pr-deduct">Deductions</label>
              <input id="pr-deduct" type="number" step="0.01" min="0" value={payrollForm.deductions} onChange={(e) => setPayrollForm({ ...payrollForm, deductions: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="pr-benefits">Benefits</label>
              <input id="pr-benefits" type="number" step="0.01" min="0" value={payrollForm.benefits} onChange={(e) => setPayrollForm({ ...payrollForm, benefits: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="pr-paydate">Payment date</label>
            <input id="pr-paydate" type="date" value={payrollForm.paymentDate} onChange={(e) => setPayrollForm({ ...payrollForm, paymentDate: e.target.value })} />
          </div>
        </form>
      </Modal>

      {/* ---------- LEAVE MODAL ---------- */}
      <Modal
        open={leaveModalOpen}
        title={isAdmin ? (leaveEditing ? 'Edit leave request' : 'Add leave request') : 'Request leave'}
        onClose={() => setLeaveModalOpen(false)}
        width={500}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setLeaveModalOpen(false)} disabled={leaveSaving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleLeaveSave} disabled={leaveSaving}>
              {leaveSaving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (leaveEditing ? 'Save changes' : (isAdmin ? 'Add request' : 'Submit request'))}
            </button>
          </>
        }
      >
        <form onSubmit={handleLeaveSave}>
          {isAdmin && (
            <div className="form-group">
              <label htmlFor="lv-emp">Employee</label>
              <select id="lv-emp" required value={leaveForm.employeeId} onChange={(e) => setLeaveForm({ ...leaveForm, employeeId: e.target.value })}>
                <option value="">Select an employee</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
            </div>
          )}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="lv-type">Leave type</label>
              <select id="lv-type" value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}>
                <option value="CASUAL">Casual</option>
                <option value="SICK">Sick</option>
                <option value="EARNED">Earned</option>
                <option value="UNPAID">Unpaid</option>
              </select>
            </div>
            {isAdmin && (
              <div className="form-group">
                <label htmlFor="lv-status">Status</label>
                <select id="lv-status" value={leaveForm.status} onChange={(e) => setLeaveForm({ ...leaveForm, status: e.target.value })}>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
            )}
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="lv-start">Start date</label>
              <input id="lv-start" type="date" required value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="lv-end">End date</label>
              <input id="lv-end" type="date" required value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="lv-reason">Reason</label>
            <input id="lv-reason" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
          </div>
          {isAdmin && (
            <div className="form-group">
              <label htmlFor="lv-remarks">Remarks (optional)</label>
              <input id="lv-remarks" value={leaveForm.remarks} onChange={(e) => setLeaveForm({ ...leaveForm, remarks: e.target.value })} />
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!payrollDeleteTarget}
        title="Delete this payroll record?"
        message="This payroll entry will be permanently removed."
        onConfirm={handlePayrollDelete}
        onCancel={() => setPayrollDeleteTarget(null)}
        loading={payrollDeleting}
      />
      <ConfirmDialog
        open={!!leaveDeleteTarget}
        title={isAdmin ? 'Delete this leave request?' : 'Cancel this leave request?'}
        message={isAdmin ? 'This leave request will be permanently removed.' : 'Your pending leave request will be withdrawn.'}
        confirmLabel={isAdmin ? 'Delete' : 'Cancel request'}
        onConfirm={handleLeaveDelete}
        onCancel={() => setLeaveDeleteTarget(null)}
        loading={leaveDeleting}
      />
    </>
  );
}
