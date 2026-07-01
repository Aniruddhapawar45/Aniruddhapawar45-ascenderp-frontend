import client from './client';

export async function getEmployees() {
  const res = await client.get('/employees');
  return res.data;
}

export async function getEmployee(id) {
  const res = await client.get(`/employees/${id}`);
  return res.data;
}

export async function createEmployee(payload) {
  const res = await client.post('/employees', payload);
  return res.data;
}

export async function updateEmployee(id, payload) {
  const res = await client.put(`/employees/${id}`, payload);
  return res.data;
}

export async function deleteEmployee(id) {
  const res = await client.delete(`/employees/${id}`);
  return res.data;
}
