import client from './client';

export async function getCustomers() {
  const res = await client.get('/customers');
  return res.data;
}

export async function getCustomer(id) {
  const res = await client.get(`/customers/${id}`);
  return res.data;
}

export async function createCustomer(payload) {
  const res = await client.post('/customers', payload);
  return res.data;
}

export async function updateCustomer(id, payload) {
  const res = await client.put(`/customers/${id}`, payload);
  return res.data;
}

export async function deleteCustomer(id) {
  const res = await client.delete(`/customers/${id}`);
  return res.data;
}
