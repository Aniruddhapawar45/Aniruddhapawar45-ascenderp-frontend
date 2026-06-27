import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../api/axiosConfig";

function Dashboard() {
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const res = await api.get("/employees");
      setEmployees(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const totalEmployees = employees.length;

  const totalSalary = employees.reduce(
    (sum, emp) => sum + Number(emp.salary || 0),
    0
  );

  const averageSalary =
    totalEmployees > 0 ? totalSalary / totalEmployees : 0;

  const departments = [
    ...new Set(employees.map((e) => e.department)),
  ];

  return (
    <div style={{ display: "flex" }}>
      <Sidebar />

      <div style={container}>
        <h1 style={{ marginBottom: "20px" }}>
          Dashboard Overview 🚀
        </h1>

        {/* CARDS */}
        <div style={grid}>
          <div style={card}>
            <h3>Total Employees</h3>
            <h1>{totalEmployees}</h1>
          </div>

          <div style={card}>
            <h3>Total Salary</h3>
            <h1>₹ {totalSalary.toLocaleString()}</h1>
          </div>

          <div style={card}>
            <h3>Average Salary</h3>
            <h1>₹ {averageSalary.toFixed(0)}</h1>
          </div>

          <div style={card}>
            <h3>Departments</h3>
            <h1>{departments.length}</h1>
          </div>
        </div>

        {/* TABLE PREVIEW */}
        <div style={tableBox}>
          <h2>Recent Employees</h2>

          <table style={table}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Salary</th>
              </tr>
            </thead>

            <tbody>
              {employees.slice(0, 5).map((emp) => (
                <tr key={emp.id}>
                  <td>{emp.id}</td>
                  <td>{emp.name}</td>
                  <td>{emp.department}</td>
                  <td>₹ {emp.salary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

/* STYLES */

const container = {
  flex: 1,
  padding: "30px",
  background: "#f4f6f9",
  minHeight: "100vh",
};

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(4, 1fr)",
  gap: "20px",
};

const card = {
  background: "white",
  padding: "20px",
  borderRadius: "12px",
  boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
};

const tableBox = {
  marginTop: "30px",
  background: "white",
  padding: "20px",
  borderRadius: "12px",
};

const table = {
  width: "100%",
  marginTop: "10px",
  borderCollapse: "collapse",
};