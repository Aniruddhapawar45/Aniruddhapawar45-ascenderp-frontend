import client from './client';

function toPayrollPayload({ baseSalary, deductions, benefits, payPeriodMonth, payPeriodYear, status, paymentDate, employeeId }) {
  return {
    baseSalary: baseSalary === '' ? null : Number(baseSalary),
    deductions: deductions === '' ? 0 : Number(deductions),
    benefits: benefits === '' ? 0 : Number(benefits),
    payPeriodMonth: payPeriodMonth === '' ? null : Number(payPeriodMonth),
    payPeriodYear: payPeriodYear === '' ? null : Number(payPeriodYear),
    status,
    paymentDate: paymentDate || null,
    employee: employeeId ? { id: Number(employeeId) } : null,
  };
}

export async function getPayroll() {
  const res = await client.get('/payroll');
  return res.data;
}

export async function getPayrollByEmployee(employeeId) {
  const res = await client.get(`/payroll/employee/${employeeId}`);
  return res.data;
}

export async function createPayroll(formValues) {
  const res = await client.post('/payroll', toPayrollPayload(formValues));
  return res.data;
}

// Auto-generates payroll for every employee who doesn't already have a
// record for this month/year, pulling baseSalary from the Employee table.
export async function generatePayroll(month, year) {
  const res = await client.post('/payroll/generate', { month: Number(month), year: Number(year) });
  return res.data;
}

export async function updatePayroll(id, formValues) {
  const res = await client.put(`/payroll/${id}`, toPayrollPayload(formValues));
  return res.data;
}

export async function markPayrollPaid(id) {
  const res = await client.put(`/payroll/${id}/mark-paid`);
  return res.data;
}

export async function deletePayroll(id) {
  const res = await client.delete(`/payroll/${id}`);
  return res.data;
}
