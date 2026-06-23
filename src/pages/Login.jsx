import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
        const res = await axios.post(
            "http://localhost:8080/auth/login",
            {
              username,
              password,
            }
        );

      // store JWT token
      localStorage.setItem("token", res.data.token);

      alert("Login Successful 🚀");
      navigate("/dashboard");
    } catch (err) {
      alert("Invalid credentials ❌");
    }
  };

  return (
    <div style={{ padding: 50 }}>
      <h2>AscendERP Login</h2>

      <form onSubmit={handleLogin}>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <br /><br />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <br /><br />

        <button type="submit">Login</button>
      </form>
    </div>
  );
}

export default Login;