import client from './client';

export async function getVendors() {
  const res = await client.get('/vendors');
  return res.data;
}

export async function getVendor(id) {
  const res = await client.get(`/vendors/${id}`);
  return res.data;
}

export async function getVendorPerformance(id) {
  const res = await client.get(`/vendors/${id}/performance`);
  return res.data;
}

export async function createVendor(payload) {
  const res = await client.post('/vendors', payload);
  return res.data;
}

export async function updateVendor(id, payload) {
  const res = await client.put(`/vendors/${id}`, payload);
  return res.data;
}

export async function deleteVendor(id) {
  const res = await client.delete(`/vendors/${id}`);
  return res.data;
}
