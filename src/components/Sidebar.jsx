import { useNavigate, useLocation } from "react-router-dom";

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div style={sidebarStyle}>
      <h2 style={{ marginBottom: "20px" }}>AscendERP 🚀</h2>

      <button
        style={{
          ...btnStyle,
          background: isActive("/dashboard") ? "#2563eb" : "transparent",
        }}
        onClick={() => navigate("/dashboard")}
      >
        Dashboard
      </button>

      <button
        style={{
          ...btnStyle,
          background: isActive("/employees") ? "#2563eb" : "transparent",
        }}
        onClick={() => navigate("/employees")}
      >
        Employees
      </button>

      <div style={{ marginTop: "auto" }}>
        <button style={logoutBtn} onClick={logout}>
          Logout
        </button>
      </div>
    </div>
  );
}

const sidebarStyle = {
  width: "220px",
  height: "100vh",
  background: "#1e293b",
  color: "white",
  padding: "20px",
  display: "flex",
  flexDirection: "column",
};

const btnStyle = {
  color: "white",
  border: "none",
  padding: "12px",
  textAlign: "left",
  cursor: "pointer",
  borderRadius: "6px",
  marginBottom: "10px",
  fontSize: "15px",
};

const logoutBtn = {
  background: "#dc2626",
  color: "white",
  border: "none",
  padding: "12px",
  width: "100%",
  borderRadius: "6px",
  cursor: "pointer",
};

export default Sidebar;