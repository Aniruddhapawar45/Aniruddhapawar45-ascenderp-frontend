import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, Lock, User as UserIcon } from 'lucide-react';
import { loginRequest } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await loginRequest(username.trim(), password);
      // The backend returns plain text "Invalid Credentials" with a 200
      // status on bad login, instead of a 4xx error — so check the body.
      if (!result || result === 'Invalid Credentials') {
        setError('Incorrect username or password.');
        return;
      }
      await login(username.trim(), result);
      toast.success(`Welcome back, ${username.trim()}`);
      navigate('/', { replace: true });
    } catch (err) {
      const status = err.response?.status;
      setError(
        status
          ? `Couldn't sign in (server returned ${status}). Check the backend is running.`
          : "Couldn't reach the server. Is the backend running on the configured URL?"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-hero">
        <div className="brand">
          <span className="ascend-mark ascend-mark--light"><span></span><span></span><span></span></span>
          AscendERP
        </div>
        <div>
          <div className="auth-hero-steps">
            <span></span><span></span><span></span><span></span>
          </div>
          <h2>Customers, inventory, and sales — tracked in one ascent.</h2>
          <p>Sign in to manage your operations: customer records, staff, stock levels, and sales activity, all from a single console.</p>
        </div>
        <div className="auth-hero-foot">AscendERP &middot; Internal operations console</div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="brand" style={{ color: 'var(--text)' }}>
            <span className="ascend-mark"><span></span><span></span><span></span></span>
            AscendERP
          </div>
          <h2>Sign in</h2>
          <p className="auth-card-sub">Enter your credentials to access the console.</p>

          {error && <div className="form-error-banner">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <div style={{ position: 'relative' }}>
                <UserIcon size={15} style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-faint)' }} />
                <input
                  id="username"
                  style={{ paddingLeft: 32 }}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoFocus
                  autoComplete="username"
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-faint)' }} />
                <input
                  id="password"
                  type="password"
                  style={{ paddingLeft: 32 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={submitting} style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}>
              {submitting ? <span className="spinner spinner-light" /> : <LogIn size={15} />}
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="auth-foot">
            Don't have an account? <Link to="/register">Create one</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
