function EditEmployeeModal({ show, onClose, onUpdate, form, setForm }) {
    if (!show) return null;
  
    const handleChange = (e) => {
      setForm({ ...form, [e.target.name]: e.target.value });
    };
  
    return (
      <div style={overlay}>
        <div style={box}>
          <h2>Edit Employee</h2>
  
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Name"
          />
  
          <input
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Email"
          />
  
          <input
            name="department"
            value={form.department}
            onChange={handleChange}
            placeholder="Department"
          />
  
          <input
            name="salary"
            value={form.salary}
            onChange={handleChange}
            placeholder="Salary"
          />
  
          <div style={{ marginTop: 10 }}>
            <button onClick={onUpdate}>Update</button>
            <button onClick={onClose}>Cancel</button>
          </div>
        </div>
      </div>
    );
  }
  
  const overlay = {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  };
  
  const box = {
    background: "white",
    padding: 20,
    width: 400,
  };
  
  export default EditEmployeeModal;