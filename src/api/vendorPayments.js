import client from './client';

function toPaymentPayload({ amount, paymentDate, paymentMethod, status, vendorId, vendorOrderId }) {
  return {
    amount: amount === '' ? null : Number(amount),
    paymentDate,
    paymentMethod,
    status,
    vendor: vendorId ? { id: Number(vendorId) } : null,
    vendorOrder: vendorOrderId ? { id: Number(vendorOrderId) } : null,
  };
}

export async function getVendorPayments() {
  const res = await client.get('/vendor-payments');
  return res.data;
}

export async function getVendorPaymentsByVendor(vendorId) {
  const res = await client.get(`/vendor-payments/vendor/${vendorId}`);
  return res.data;
}

export async function createVendorPayment(formValues) {
  const res = await client.post('/vendor-payments', toPaymentPayload(formValues));
  return res.data;
}

export async function updateVendorPayment(id, formValues) {
  const res = await client.put(`/vendor-payments/${id}`, toPaymentPayload(formValues));
  return res.data;
}

export async function deleteVendorPayment(id) {
  const res = await client.delete(`/vendor-payments/${id}`);
  return res.data;
}
