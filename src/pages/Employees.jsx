import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import EmployeeModal from "../components/EmployeeModal";
import EditEmployeeModal from "../components/EditEmployeeModal";
import api from "../api/axiosConfig";

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");

  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const [selectedId, setSelectedId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    department: "",
    salary: "",
  });

  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    department: "",
    salary: "",
  });

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const res = await api.get("/employees");
      setEmployees(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.log(err);
      setEmployees([]);
    }
  };

  const addEmployee = async () => {
    try {
      await api.post("/employees", form);

      setForm({ name: "", email: "", department: "", salary: "" });
      setShowAdd(false);
      fetchEmployees();
    } catch (err) {
      console.log(err);
    }
  };

  const openEdit = (emp) => {
    setSelectedId(emp.id);
    setEditForm({
      name: emp.name,
      email: emp.email,
      department: emp.department,
      salary: emp.salary,
    });
    setShowEdit(true);
  };

  const updateEmployee = async () => {
    try {
      await api.put(`/employees/${selectedId}`, editForm);

      setShowEdit(false);
      setSelectedId(null);
      fetchEmployees();
    } catch (err) {
      console.log(err);
    }
  };

  const deleteEmployee = async (id) => {
    try {
      await api.delete(`/employees/${id}`);
      fetchEmployees();
    } catch (err) {
      console.log(err);
    }
  };

  const filtered = employees.filter((e) =>
    e.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />

      <div style={{ flex: 1, padding: "30px" }}>
        <h1>Employee Management</h1>

        <button onClick={() => setShowAdd(true)} style={btn}>
          + Add Employee
        </button>

        <input
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={input}
        />

        <h3>Total Employees: {employees.length}</h3>

        <table style={table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Salary</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((emp) => (
              <tr key={emp.id}>
                <td>{emp.id}</td>
                <td>{emp.name}</td>
                <td>{emp.email}</td>
                <td>{emp.department}</td>
                <td>{emp.salary}</td>
                <td>
                  <button onClick={() => openEdit(emp)}>Edit</button>
                  <button onClick={() => deleteEmployee(emp.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <EmployeeModal
          show={showAdd}
          onClose={() => setShowAdd(false)}
          onSubmit={addEmployee}
          form={form}
          setForm={setForm}
        />

        <EditEmployeeModal
          show={showEdit}
          onClose={() => setShowEdit(false)}
          onUpdate={updateEmployee}
          form={editForm}
          setForm={setEditForm}
        />
      </div>
    </div>
  );
}

const btn = {
  background: "#2563eb",
  color: "white",
  padding: "10px",
  border: "none",
  marginBottom: "10px",
};

const input = {
  padding: "10px",
  marginLeft: "10px",
};

const table = {
  width: "100%",
  marginTop: "20px",
  borderCollapse: "collapse",
};

export default Employees;