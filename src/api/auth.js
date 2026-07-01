import client from './client';

// IMPORTANT: this endpoint does NOT return JSON. It returns the raw JWT
// string on success, or the literal text "Invalid Credentials" on
// failure — with an HTTP 200 either way. Callers must check the value.
export async function loginRequest(username, password) {
  const res = await client.post('/auth/login', { username, password });
  return res.data;
}

// Public self-registration. role should be "USER" or "ADMIN".
export async function registerRequest(user) {
  const res = await client.post('/auth/register', user);
  return res.data;
}
