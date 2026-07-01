import client from './client';

// Mirrors the Sale pattern: the backend's VendorOrder has a @ManyToOne
// Vendor, so the JSON body needs a nested { vendor: { id } }.
function toOrderPayload({ productName, quantity, unitPrice, totalAmount, orderDate, expectedDeliveryDate, actualDeliveryDate, status, vendorId }) {
  return {
    productName,
    quantity: quantity === '' ? null : Number(quantity),
    unitPrice: unitPrice === '' ? null : Number(unitPrice),
    totalAmount: totalAmount === '' ? null : Number(totalAmount),
    orderDate,
    expectedDeliveryDate,
    actualDeliveryDate: actualDeliveryDate || null,
    status,
    vendor: vendorId ? { id: Number(vendorId) } : null,
  };
}

export async function getVendorOrders() {
  const res = await client.get('/vendor-orders');
  return res.data;
}

export async function getVendorOrdersByVendor(vendorId) {
  const res = await client.get(`/vendor-orders/vendor/${vendorId}`);
  return res.data;
}

export async function createVendorOrder(formValues) {
  const res = await client.post('/vendor-orders', toOrderPayload(formValues));
  return res.data;
}

export async function updateVendorOrder(id, formValues) {
  const res = await client.put(`/vendor-orders/${id}`, toOrderPayload(formValues));
  return res.data;
}

export async function deleteVendorOrder(id) {
  const res = await client.delete(`/vendor-orders/${id}`);
  return res.data;
}
