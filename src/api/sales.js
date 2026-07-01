import client from './client';

export async function getSales() {
  const res = await client.get('/sales');
  return res.data;
}

export async function getSale(id) {
  const res = await client.get(`/sales/${id}`);
  return res.data;
}

// The backend's Sale entity has a @ManyToOne Customer, so the JSON body
// must send a nested { customer: { id } } rather than a flat customerId.
function toSalePayload({ productName, quantity, totalAmount, saleDate, customerId }) {
  return {
    productName,
    quantity: Number(quantity),
    totalAmount: Number(totalAmount),
    saleDate,
    customer: customerId ? { id: Number(customerId) } : null,
  };
}

export async function createSale(formValues) {
  const res = await client.post('/sales', toSalePayload(formValues));
  return res.data;
}

export async function updateSale(id, formValues) {
  const res = await client.put(`/sales/${id}`, toSalePayload(formValues));
  return res.data;
}

export async function deleteSale(id) {
  const res = await client.delete(`/sales/${id}`);
  return res.data;
}
