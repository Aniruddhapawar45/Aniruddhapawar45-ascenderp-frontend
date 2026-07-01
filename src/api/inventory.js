import client from './client';

export async function getInventory() {
  const res = await client.get('/inventory');
  return res.data;
}

export async function getLowStock() {
  const res = await client.get('/inventory/low-stock');
  return res.data;
}

export async function getInventoryItem(id) {
  const res = await client.get(`/inventory/${id}`);
  return res.data;
}

export async function createInventoryItem(payload) {
  const res = await client.post('/inventory', payload);
  return res.data;
}

export async function updateInventoryItem(id, payload) {
  const res = await client.put(`/inventory/${id}`, payload);
  return res.data;
}

export async function deleteInventoryItem(id) {
  const res = await client.delete(`/inventory/${id}`);
  return res.data;
}
