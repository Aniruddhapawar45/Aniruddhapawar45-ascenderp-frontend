import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, Pencil, Trash2, Building2, Truck, Wallet,
  TrendingUp, X,
} from 'lucide-react';
import Topbar from '../components/Topbar';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getVendors, createVendor, updateVendor, deleteVendor, getVendorPerformance } from '../api/vendors';
import { getVendorOrders, createVendorOrder, updateVendorOrder, deleteVendorOrder } from '../api/vendorOrders';
import { getVendorPayments, createVendorPayment, updateVendorPayment, deleteVendorPayment } from '../api/vendorPayments';

const VENDOR_EMPTY = { name: '', contactPerson: '', email: '', phone: '', address: '', gstNumber: '', status: 'ACTIVE' };
const ORDER_EMPTY = { productName: '', quantity: '', unitPrice: '', totalAmount: '', orderDate: '', expectedDeliveryDate: '', actualDeliveryDate: '', status: 'PENDING', vendorId: '' };
const PAYMENT_EMPTY = { amount: '', paymentDate: '', paymentMethod: '', status: 'PENDING', vendorId: '', vendorOrderId: '' };

function formatCurrency(value) {
  const n = Number(value || 0);
  return n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

function statusBadgeClass(status) {
  switch ((status || '').toUpperCase()) {
    case 'DELIVERED':
    case 'PAID':
    case 'ACTIVE':
      return 'badge-accent';
    case 'SHIPPED':
    case 'PENDING':
      return 'badge-warn';
    case 'CANCELLED':
    case 'INACTIVE':
      return 'badge-danger';
    default:
      return 'badge-neutral';
  }
}

export default function Vendors() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('vendors'); // 'vendors' | 'orders' | 'payments'
  const [search, setSearch] = useState('');

  const [vendors, setVendors] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- vendor modal state ---
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [vendorEditing, setVendorEditing] = useState(null);
  const [vendorForm, setVendorForm] = useState(VENDOR_EMPTY);
  const [vendorSaving, setVendorSaving] = useState(false);
  const [vendorDeleteTarget, setVendorDeleteTarget] = useState(null);
  const [vendorDeleting, setVendorDeleting] = useState(false);

  // --- order modal state ---
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderEditing, setOrderEditing] = useState(null);
  const [orderForm, setOrderForm] = useState(ORDER_EMPTY);
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderDeleteTarget, setOrderDeleteTarget] = useState(null);
  const [orderDeleting, setOrderDeleting] = useState(false);

  // --- payment modal state ---
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentEditing, setPaymentEditing] = useState(null);
  const [paymentForm, setPaymentForm] = useState(PAYMENT_EMPTY);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentDeleteTarget, setPaymentDeleteTarget] = useState(null);
  const [paymentDeleting, setPaymentDeleting] = useState(false);

  // --- performance modal state ---
  const [performanceVendor, setPerformanceVendor] = useState(null);
  const [performanceData, setPerformanceData] = useState(null);
  const [performanceLoading, setPerformanceLoading] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [v, o, p] = await Promise.all([
        getVendors(),
        getVendorOrders().catch(() => []),
        getVendorPayments().catch(() => []),
      ]);
      setVendors(v);
      setOrders(o);
      setPayments(p);
    } catch {
      toast.error('Could not load vendor data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const vendorById = useMemo(() => {
    const map = {};
    vendors.forEach((v) => { map[v.id] = v; });
    return map;
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vendors;
    return vendors.filter((v) => [v.name, v.contactPerson, v.email, v.gstNumber].some((x) => (x || '').toLowerCase().includes(q)));
  }, [vendors, search]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) => [o.productName, o.vendor?.name].some((x) => (x || '').toLowerCase().includes(q)));
  }, [orders, search]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) => [p.vendor?.name, p.paymentMethod].some((x) => (x || '').toLowerCase().includes(q)));
  }, [payments, search]);

  // ===================== VENDORS =====================

  function openVendorCreate() {
    setVendorEditing(null);
    setVendorForm(VENDOR_EMPTY);
    setVendorModalOpen(true);
  }

  function openVendorEdit(v) {
    setVendorEditing(v);
    setVendorForm({
      name: v.name || '', contactPerson: v.contactPerson || '', email: v.email || '',
      phone: v.phone || '', address: v.address || '', gstNumber: v.gstNumber || '', status: v.status || 'ACTIVE',
    });
    setVendorModalOpen(true);
  }

  async function handleVendorSave(e) {
    e.preventDefault();
    setVendorSaving(true);
    try {
      if (vendorEditing) {
        const updated = await updateVendor(vendorEditing.id, vendorForm);
        setVendors((list) => list.map((x) => (x.id === vendorEditing.id ? updated : x)));
        toast.success('Vendor updated.');
      } else {
        const created = await createVendor(vendorForm);
        setVendors((list) => [...list, created]);
        toast.success('Vendor added.');
      }
      setVendorModalOpen(false);
    } catch {
      toast.error('Could not save vendor.');
    } finally {
      setVendorSaving(false);
    }
  }

  async function handleVendorDelete() {
    if (!vendorDeleteTarget) return;
    setVendorDeleting(true);
    try {
      await deleteVendor(vendorDeleteTarget.id);
      setVendors((list) => list.filter((x) => x.id !== vendorDeleteTarget.id));
      toast.success('Vendor deleted.');
      setVendorDeleteTarget(null);
    } catch {
      toast.error('Could not delete vendor. It may have linked orders or payments.');
    } finally {
      setVendorDeleting(false);
    }
  }

  async function openPerformance(vendor) {
    setPerformanceVendor(vendor);
    setPerformanceLoading(true);
    setPerformanceData(null);
    try {
      const data = await getVendorPerformance(vendor.id);
      setPerformanceData(data);
    } catch {
      toast.error('Could not load performance metrics.');
    } finally {
      setPerformanceLoading(false);
    }
  }

  // ===================== PURCHASE ORDERS =====================

  function openOrderCreate() {
    setOrderEditing(null);
    setOrderForm({ ...ORDER_EMPTY, orderDate: new Date().toISOString().slice(0, 10) });
    setOrderModalOpen(true);
  }

  function openOrderEdit(o) {
    setOrderEditing(o);
    setOrderForm({
      productName: o.productName || '',
      quantity: o.quantity ?? '',
      unitPrice: o.unitPrice ?? '',
      totalAmount: o.totalAmount ?? '',
      orderDate: o.orderDate || '',
      expectedDeliveryDate: o.expectedDeliveryDate || '',
      actualDeliveryDate: o.actualDeliveryDate || '',
      status: o.status || 'PENDING',
      vendorId: o.vendor?.id ?? '',
    });
    setOrderModalOpen(true);
  }

  function updateOrderField(field, value) {
    setOrderForm((f) => {
      const next = { ...f, [field]: value };
      if (field === 'quantity' || field === 'unitPrice') {
        const qty = Number(field === 'quantity' ? value : next.quantity);
        const price = Number(field === 'unitPrice' ? value : next.unitPrice);
        if (qty > 0 && price >= 0) {
          next.totalAmount = String(qty * price);
        }
      }
      return next;
    });
  }

  async function handleOrderSave(e) {
    e.preventDefault();
    setOrderSaving(true);
    try {
      if (orderEditing) {
        const updated = await updateVendorOrder(orderEditing.id, orderForm);
        setOrders((list) => list.map((x) => (x.id === orderEditing.id ? updated : x)));
        toast.success('Purchase order updated.');
      } else {
        const created = await createVendorOrder(orderForm);
        setOrders((list) => [...list, created]);
        toast.success('Purchase order created.');
      }
      setOrderModalOpen(false);
    } catch {
      toast.error('Could not save purchase order.');
    } finally {
      setOrderSaving(false);
    }
  }

  async function handleOrderDelete() {
    if (!orderDeleteTarget) return;
    setOrderDeleting(true);
    try {
      await deleteVendorOrder(orderDeleteTarget.id);
      setOrders((list) => list.filter((x) => x.id !== orderDeleteTarget.id));
      toast.success('Purchase order deleted.');
      setOrderDeleteTarget(null);
    } catch {
      toast.error('Could not delete purchase order.');
    } finally {
      setOrderDeleting(false);
    }
  }

  // ===================== PAYMENTS =====================

  const ordersForSelectedVendor = useMemo(() => {
    if (!paymentForm.vendorId) return [];
    return orders.filter((o) => String(o.vendor?.id) === String(paymentForm.vendorId));
  }, [orders, paymentForm.vendorId]);

  function openPaymentCreate() {
    setPaymentEditing(null);
    setPaymentForm({ ...PAYMENT_EMPTY, paymentDate: new Date().toISOString().slice(0, 10) });
    setPaymentModalOpen(true);
  }

  function openPaymentEdit(p) {
    setPaymentEditing(p);
    setPaymentForm({
      amount: p.amount ?? '',
      paymentDate: p.paymentDate || '',
      paymentMethod: p.paymentMethod || '',
      status: p.status || 'PENDING',
      vendorId: p.vendor?.id ?? '',
      vendorOrderId: p.vendorOrder?.id ?? '',
    });
    setPaymentModalOpen(true);
  }

  async function handlePaymentSave(e) {
    e.preventDefault();
    setPaymentSaving(true);
    try {
      if (paymentEditing) {
        const updated = await updateVendorPayment(paymentEditing.id, paymentForm);
        setPayments((list) => list.map((x) => (x.id === paymentEditing.id ? updated : x)));
        toast.success('Payment updated.');
      } else {
        const created = await createVendorPayment(paymentForm);
        setPayments((list) => [...list, created]);
        toast.success('Payment recorded.');
      }
      setPaymentModalOpen(false);
    } catch {
      toast.error('Could not save payment.');
    } finally {
      setPaymentSaving(false);
    }
  }

  async function handlePaymentDelete() {
    if (!paymentDeleteTarget) return;
    setPaymentDeleting(true);
    try {
      await deleteVendorPayment(paymentDeleteTarget.id);
      setPayments((list) => list.filter((x) => x.id !== paymentDeleteTarget.id));
      toast.success('Payment deleted.');
      setPaymentDeleteTarget(null);
    } catch {
      toast.error('Could not delete payment.');
    } finally {
      setPaymentDeleting(false);
    }
  }

  return (
    <>
      <Topbar title="Vendors" subtitle="Suppliers, purchase orders, payments, and performance." />
      <div className="content">
        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <button className={`btn btn-sm ${tab === 'vendors' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('vendors')}>
            <Building2 size={14} /> Vendors
          </button>
          <button className={`btn btn-sm ${tab === 'orders' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('orders')}>
            <Truck size={14} /> Purchase Orders
          </button>
          <button className={`btn btn-sm ${tab === 'payments' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('payments')}>
            <Wallet size={14} /> Payments
          </button>
        </div>

        <div className="page-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input
              placeholder={tab === 'vendors' ? 'Search vendors…' : tab === 'orders' ? 'Search purchase orders…' : 'Search payments…'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {isAdmin && tab === 'vendors' && <button className="btn btn-primary" onClick={openVendorCreate}><Plus size={15} /> Add vendor</button>}
          {isAdmin && tab === 'orders' && <button className="btn btn-primary" onClick={openOrderCreate}><Plus size={15} /> Create order</button>}
          {isAdmin && tab === 'payments' && <button className="btn btn-primary" onClick={openPaymentCreate}><Plus size={15} /> Record payment</button>}
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="page-loading"><span className="spinner" /></div>
          ) : tab === 'vendors' ? (
            filteredVendors.length === 0 ? (
              <EmptyState icon={Building2} title="No vendors yet" message={isAdmin ? 'Add your first vendor to get started.' : 'Vendors added by an admin will appear here.'} />
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Name</th><th>Contact</th><th>Email</th><th>Phone</th><th>GST</th><th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVendors.map((v) => (
                    <tr key={v.id}>
                      <td className="cell-strong">{v.name}</td>
                      <td>{v.contactPerson || '—'}</td>
                      <td>{v.email || '—'}</td>
                      <td className="cell-mono">{v.phone || '—'}</td>
                      <td className="cell-mono">{v.gstNumber || '—'}</td>
                      <td><span className={`badge ${statusBadgeClass(v.status)}`}>{v.status}</span></td>
                      <td>
                        <div className="row-actions">
                          <button className="icon-btn" onClick={() => openPerformance(v)} aria-label="Performance"><TrendingUp size={14} /></button>
                          {isAdmin && <button className="icon-btn" onClick={() => openVendorEdit(v)} aria-label="Edit"><Pencil size={14} /></button>}
                          {isAdmin && <button className="icon-btn danger" onClick={() => setVendorDeleteTarget(v)} aria-label="Delete"><Trash2 size={14} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : tab === 'orders' ? (
            filteredOrders.length === 0 ? (
              <EmptyState icon={Truck} title="No purchase orders yet" message={isAdmin ? 'Create your first purchase order to get started.' : 'Orders added by an admin will appear here.'} />
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Vendor</th><th>Product</th><th>Qty</th><th>Unit price</th><th>Total</th>
                    <th>Order date</th><th>Expected</th><th>Status</th>
                    {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="cell-strong">{o.vendor?.name || vendorById[o.vendor?.id]?.name || '—'}</td>
                      <td>{o.productName}</td>
                      <td>{o.quantity ?? '—'}</td>
                      <td className="cell-mono">{o.unitPrice != null ? formatCurrency(o.unitPrice) : '—'}</td>
                      <td className="cell-mono">{o.totalAmount != null ? formatCurrency(o.totalAmount) : '—'}</td>
                      <td className="cell-mono">{o.orderDate || '—'}</td>
                      <td className="cell-mono">{o.expectedDeliveryDate || '—'}</td>
                      <td><span className={`badge ${statusBadgeClass(o.status)}`}>{o.status}</span></td>
                      {isAdmin && (
                        <td>
                          <div className="row-actions">
                            <button className="icon-btn" onClick={() => openOrderEdit(o)} aria-label="Edit"><Pencil size={14} /></button>
                            <button className="icon-btn danger" onClick={() => setOrderDeleteTarget(o)} aria-label="Delete"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : (
            filteredPayments.length === 0 ? (
              <EmptyState icon={Wallet} title="No payments recorded yet" message={isAdmin ? 'Record your first vendor payment to get started.' : 'Payments added by an admin will appear here.'} />
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Vendor</th><th>Linked order</th><th>Amount</th><th>Date</th><th>Method</th><th>Status</th>
                    {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="cell-strong">{p.vendor?.name || vendorById[p.vendor?.id]?.name || '—'}</td>
                      <td>{p.vendorOrder ? `#${p.vendorOrder.id} — ${p.vendorOrder.productName || ''}` : '—'}</td>
                      <td className="cell-mono">{p.amount != null ? formatCurrency(p.amount) : '—'}</td>
                      <td className="cell-mono">{p.paymentDate || '—'}</td>
                      <td>{p.paymentMethod || '—'}</td>
                      <td><span className={`badge ${statusBadgeClass(p.status)}`}>{p.status}</span></td>
                      {isAdmin && (
                        <td>
                          <div className="row-actions">
                            <button className="icon-btn" onClick={() => openPaymentEdit(p)} aria-label="Edit"><Pencil size={14} /></button>
                            <button className="icon-btn danger" onClick={() => setPaymentDeleteTarget(p)} aria-label="Delete"><Trash2 size={14} /></button>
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

      {/* ---------- VENDOR MODAL ---------- */}
      <Modal
        open={vendorModalOpen}
        title={vendorEditing ? 'Edit vendor' : 'Add vendor'}
        onClose={() => setVendorModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setVendorModalOpen(false)} disabled={vendorSaving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleVendorSave} disabled={vendorSaving}>
              {vendorSaving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (vendorEditing ? 'Save changes' : 'Add vendor')}
            </button>
          </>
        }
      >
        <form onSubmit={handleVendorSave}>
          <div className="form-group">
            <label htmlFor="v-name">Vendor name</label>
            <input id="v-name" required value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="v-contact">Contact person</label>
              <input id="v-contact" value={vendorForm.contactPerson} onChange={(e) => setVendorForm({ ...vendorForm, contactPerson: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="v-status">Status</label>
              <select id="v-status" value={vendorForm.status} onChange={(e) => setVendorForm({ ...vendorForm, status: e.target.value })}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="v-email">Email</label>
              <input id="v-email" type="email" value={vendorForm.email} onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="v-phone">Phone</label>
              <input id="v-phone" value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="v-gst">GST number</label>
            <input id="v-gst" value={vendorForm.gstNumber} onChange={(e) => setVendorForm({ ...vendorForm, gstNumber: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="v-address">Address</label>
            <input id="v-address" value={vendorForm.address} onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })} />
          </div>
        </form>
      </Modal>

      {/* ---------- PURCHASE ORDER MODAL ---------- */}
      <Modal
        open={orderModalOpen}
        title={orderEditing ? 'Edit purchase order' : 'Create purchase order'}
        onClose={() => setOrderModalOpen(false)}
        width={520}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setOrderModalOpen(false)} disabled={orderSaving}>Cancel</button>
            <button className="btn btn-primary" onClick={handleOrderSave} disabled={orderSaving}>
              {orderSaving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (orderEditing ? 'Save changes' : 'Create order')}
            </button>
          </>
        }
      >
        <form onSubmit={handleOrderSave}>
          <div className="form-group">
            <label htmlFor="o-vendor">Vendor</label>
            <select id="o-vendor" required value={orderForm.vendorId} onChange={(e) => setOrderForm({ ...orderForm, vendorId: e.target.value })}>
              <option value="">Select a vendor</option>
              {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="o-product">Product</label>
            <input id="o-product" required value={orderForm.productName} onChange={(e) => setOrderForm({ ...orderForm, productName: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="o-qty">Quantity</label>
              <input id="o-qty" type="number" min="0" value={orderForm.quantity} onChange={(e) => updateOrderField('quantity', e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="o-price">Unit price</label>
              <input id="o-price" type="number" step="0.01" min="0" value={orderForm.unitPrice} onChange={(e) => updateOrderField('unitPrice', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="o-total">Total amount</label>
            <input id="o-total" type="number" step="0.01" min="0" value={orderForm.totalAmount} onChange={(e) => updateOrderField('totalAmount', e.target.value)} />
            <div className="helper-text">Auto-calculated from quantity × unit price — edit if needed.</div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="o-orderdate">Order date</label>
              <input id="o-orderdate" type="date" value={orderForm.orderDate} onChange={(e) => setOrderForm({ ...orderForm, orderDate: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="o-expected">Expected delivery</label>
              <input id="o-expected" type="date" value={orderForm.expectedDeliveryDate} onChange={(e) => setOrderForm({ ...orderForm, expectedDeliveryDate: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="o-actual">Actual delivery</label>
              <input id="o-actual" type="date" value={orderForm.actualDeliveryDate} onChange={(e) => setOrderForm({ ...orderForm, actualDeliveryDate: e.target.value })} />
              <div className="helper-text">Fill in once it arrives — used for the on-time rate.</div>
            </div>
            <div className="form-group">
              <label htmlFor="o-status">Status</label>
              <select id="o-status" value={orderForm.status} onChange={(e) => setOrderForm({ ...orderForm, status: e.target.value })}>
                <option value="PENDING">Pending</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* ---------- PAYMENT MODAL ---------- */}
      <Modal
        open={paymentModalOpen}
        title={paymentEditing ? 'Edit payment' : 'Record payment'}
        onClose={() => setPaymentModalOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setPaymentModalOpen(false)} disabled={paymentSaving}>Cancel</button>
            <button className="btn btn-primary" onClick={handlePaymentSave} disabled={paymentSaving}>
              {paymentSaving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (paymentEditing ? 'Save changes' : 'Record payment')}
            </button>
          </>
        }
      >
        <form onSubmit={handlePaymentSave}>
          <div className="form-group">
            <label htmlFor="p-vendor">Vendor</label>
            <select id="p-vendor" required value={paymentForm.vendorId} onChange={(e) => setPaymentForm({ ...paymentForm, vendorId: e.target.value, vendorOrderId: '' })}>
              <option value="">Select a vendor</option>
              {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="p-order">Linked purchase order (optional)</label>
            <select id="p-order" value={paymentForm.vendorOrderId} onChange={(e) => setPaymentForm({ ...paymentForm, vendorOrderId: e.target.value })} disabled={!paymentForm.vendorId}>
              <option value="">No specific order</option>
              {ordersForSelectedVendor.map((o) => (
                <option key={o.id} value={o.id}>#{o.id} — {o.productName} ({formatCurrency(o.totalAmount)})</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="p-amount">Amount</label>
              <input id="p-amount" type="number" step="0.01" min="0" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="p-date">Payment date</label>
              <input id="p-date" type="date" value={paymentForm.paymentDate} onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="p-method">Method</label>
              <select id="p-method" value={paymentForm.paymentMethod} onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}>
                <option value="">Select method</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI">UPI</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="p-status">Status</label>
              <select id="p-status" value={paymentForm.status} onChange={(e) => setPaymentForm({ ...paymentForm, status: e.target.value })}>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* ---------- PERFORMANCE MODAL ---------- */}
      {performanceVendor && (
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setPerformanceVendor(null); }}>
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>{performanceVendor.name} — performance</h3>
              <button className="icon-btn" onClick={() => setPerformanceVendor(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              {performanceLoading ? (
                <div className="page-loading" style={{ minHeight: 160 }}><span className="spinner" /></div>
              ) : performanceData ? (
                <div className="stat-grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 0 }}>
                  <div className="stat-card">
                    <div className="stat-label">Total orders</div>
                    <div className="stat-value">{performanceData.totalOrders}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Delivered</div>
                    <div className="stat-value">{performanceData.deliveredOrders}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">On-time rate</div>
                    <div className="stat-value">{performanceData.onTimeDeliveryRate}%</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Order value</div>
                    <div className="stat-value" style={{ fontSize: 20 }}>{formatCurrency(performanceData.totalOrderValue)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Paid so far</div>
                    <div className="stat-value" style={{ fontSize: 20 }}>{formatCurrency(performanceData.totalPaid)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Outstanding</div>
                    <div className="stat-value" style={{ fontSize: 20 }}>{formatCurrency(performanceData.totalOutstanding)}</div>
                  </div>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>No data available.</p>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!vendorDeleteTarget}
        title="Delete this vendor?"
        message={vendorDeleteTarget ? `"${vendorDeleteTarget.name}" will be permanently removed.` : ''}
        onConfirm={handleVendorDelete}
        onCancel={() => setVendorDeleteTarget(null)}
        loading={vendorDeleting}
      />
      <ConfirmDialog
        open={!!orderDeleteTarget}
        title="Delete this purchase order?"
        message={orderDeleteTarget ? `The order for "${orderDeleteTarget.productName}" will be permanently removed.` : ''}
        onConfirm={handleOrderDelete}
        onCancel={() => setOrderDeleteTarget(null)}
        loading={orderDeleting}
      />
      <ConfirmDialog
        open={!!paymentDeleteTarget}
        title="Delete this payment?"
        message={paymentDeleteTarget ? 'This payment record will be permanently removed.' : ''}
        onConfirm={handlePaymentDelete}
        onCancel={() => setPaymentDeleteTarget(null)}
        loading={paymentDeleting}
      />
    </>
  );
}
