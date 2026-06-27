import { useState } from "react";
import api from "../api/axiosConfig";
import { useNavigate } from "react-router-dom";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      const res = await api.post("/auth/login", {
        username,
        password,
      });

      console.log("LOGIN RESPONSE:", res.data);

      // ✅ STRICT VALIDATION (THIS FIXES YOUR ISSUE)
      if (!res.data || !res.data.token) {
        alert("Invalid Credentials ❌");
        return;
      }

      // save token only if valid
      localStorage.setItem("token", res.data.token);

      alert("Login Successful 🚀");
      navigate("/dashboard");

    } catch (err) {
      console.log(err);
      alert("Invalid Credentials ❌");
    }
  };

  return (
    <div style={container}>
      <div style={card}>
        <h2>AscendERP Login</h2>

        <input
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={input}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={input}
        />

        <button onClick={handleLogin} style={btn}>
          Login
        </button>
      </div>
    </div>
  );
}

export default Login;

/* STYLES */

const container = {
  height: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "#0f172a",
};

const card = {
  background: "white",
  padding: "40px",
  borderRadius: "12px",
  width: "300px",
  display: "flex",
  flexDirection: "column",
  gap: "12px",
  textAlign: "center",
};

const input = {
  padding: "10px",
  borderRadius: "8px",
  border: "1px solid #ccc",
};

const btn = {
  padding: "10px",
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
};