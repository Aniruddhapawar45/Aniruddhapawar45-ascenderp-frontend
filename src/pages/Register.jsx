import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { registerRequest } from '../api/auth';
import { useToast } from '../context/ToastContext';

export default function Register() {
  const [form, setForm] = useState({ username: '', password: '', confirm: '', role: 'USER' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const navigate = useNavigate();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await registerRequest({
        username: form.username.trim(),
        password: form.password,
        role: form.role,
      });
      toast.success('Account created. You can sign in now.');
      navigate('/login', { replace: true });
    } catch (err) {
      const status = err.response?.status;
      setError(status ? `Registration failed (server returned ${status}).` : "Couldn't reach the server.");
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
          <h2>Set up access for your team, one account at a time.</h2>
          <p>Admin accounts can manage every module. User accounts can view records without editing them.</p>
        </div>
        <div className="auth-hero-foot">AscendERP &middot; Internal operations console</div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="brand" style={{ color: 'var(--text)' }}>
            <span className="ascend-mark"><span></span><span></span><span></span></span>
            AscendERP
          </div>
          <h2>Create an account</h2>
          <p className="auth-card-sub">Set up sign-in credentials for the console.</p>

          {error && <div className="form-error-banner">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input id="username" value={form.username} onChange={(e) => update('username', e.target.value)} required autoFocus />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input id="password" type="password" value={form.password} onChange={(e) => update('password', e.target.value)} required />
              </div>
              <div className="form-group">
                <label htmlFor="confirm">Confirm password</label>
                <input id="confirm" type="password" value={form.confirm} onChange={(e) => update('confirm', e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="role">Account type</label>
              <select id="role" value={form.role} onChange={(e) => update('role', e.target.value)}>
                <option value="USER">User — view only</option>
                <option value="ADMIN">Admin — full access</option>
              </select>
              <div className="helper-text">For a real deployment, restrict who can choose Admin. This demo backend allows self-selection.</div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={submitting} style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}>
              {submitting ? <span className="spinner spinner-light" /> : <UserPlus size={15} />}
              {submitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <div className="auth-foot">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
