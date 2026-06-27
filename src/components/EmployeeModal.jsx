function EmployeeModal({
    show,
    onClose,
    onSubmit,
    name,
    setName,
    email,
    setEmail,
    department,
    setDepartment,
    salary,
    setSalary,
  }) {
    if (!show) return null;
  
    return (
      <div style={overlay}>
        <div style={modal}>
          <h2>Add Employee</h2>
  
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
  
          <select value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">Department</option>
            <option>IT</option>
            <option>HR</option>
            <option>Finance</option>
          </select>
  
          <input placeholder="Salary" value={salary} onChange={(e) => setSalary(e.target.value)} />
  
          <div>
            <button onClick={onSubmit}>Save</button>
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
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  };
  
  const modal = {
    background: "white",
    padding: "20px",
    borderRadius: "10px",
    width: "400px",
  };
  
  export default EmployeeModal;