import Sidebar from "../components/Sidebar";

function AppLayout({ children, onLogout }) {
  return (
    <div style={{ display: "flex" }}>
      <Sidebar onLogout={onLogout} />
      <div style={{ flex: 1, padding: "20px", background: "#f8fafc" }}>
        {children}
      </div>
    </div>
  );
}

export default AppLayout;