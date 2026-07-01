import client from './client';

// Returns who's signed in right now: username, role, and (if linked)
// which employee record they correspond to.
export async function getCurrentUser() {
  const res = await client.get('/users/me');
  return res.data;
}

// ADMIN only.
export async function getAllUsers() {
  const res = await client.get('/users');
  return res.data;
}

export async function getUserById(id) {
  const res = await client.get(`/users/${id}`);
  return res.data;
}

// Requires a valid Bearer token (any authenticated user), unlike /auth/register.
// employeeId is optional — links the new account to an employee record.
export async function registerUserAsAdmin({ username, password, role, employeeId }) {
  const res = await client.post('/users/register', {
    username,
    password,
    role,
    employee: employeeId ? { id: Number(employeeId) } : null,
  });
  return res.data;
}

// employeeId can be null to unlink.
export async function linkEmployeeToUser(userId, employeeId) {
  const res = await client.put(`/users/${userId}/link-employee`, {
    employeeId: employeeId ? Number(employeeId) : null,
  });
  return res.data;
}
