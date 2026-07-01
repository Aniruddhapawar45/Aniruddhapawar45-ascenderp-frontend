import client from './client';

function toLeavePayload({ leaveType, startDate, endDate, reason, status, remarks, employeeId }) {
  return {
    leaveType,
    startDate,
    endDate,
    reason,
    status,
    remarks: remarks || null,
    employee: employeeId ? { id: Number(employeeId) } : null,
  };
}

export async function getLeaves() {
  const res = await client.get('/leaves');
  return res.data;
}

// Self-service: only the requests belonging to the signed-in user's own
// linked employee record.
export async function getMyLeaves() {
  const res = await client.get('/leaves/my');
  return res.data;
}

export async function getLeavesByEmployee(employeeId) {
  const res = await client.get(`/leaves/employee/${employeeId}`);
  return res.data;
}

export async function getLeaveSummary() {
  const res = await client.get('/leaves/summary');
  return res.data;
}

export async function createLeave(formValues) {
  const res = await client.post('/leaves', toLeavePayload(formValues));
  return res.data;
}

export async function updateLeave(id, formValues) {
  const res = await client.put(`/leaves/${id}`, toLeavePayload(formValues));
  return res.data;
}

export async function approveLeave(id, remarks) {
  const res = await client.put(`/leaves/${id}/approve`, { remarks: remarks || '' });
  return res.data;
}

export async function rejectLeave(id, remarks) {
  const res = await client.put(`/leaves/${id}/reject`, { remarks: remarks || '' });
  return res.data;
}

export async function deleteLeave(id) {
  const res = await client.delete(`/leaves/${id}`);
  return res.data;
}
