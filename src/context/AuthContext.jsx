import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import client, { isTokenExpired, registerUnauthorizedHandler, TOKEN_STORAGE_KEY } from '../api/client';
import { getCurrentUser } from '../api/users';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

const USERNAME_KEY = 'ascenderp_username';
const ROLE_KEY = 'ascenderp_role';
const EMP_ID_KEY = 'ascenderp_employee_id';
const EMP_NAME_KEY = 'ascenderp_employee_name';

export function AuthProvider({ children }) {
  const toast = useToast();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [username, setUsername] = useState(() => localStorage.getItem(USERNAME_KEY));
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_KEY));
  const [employeeId, setEmployeeId] = useState(() => localStorage.getItem(EMP_ID_KEY) || null);
  const [employeeName, setEmployeeName] = useState(() => localStorage.getItem(EMP_NAME_KEY) || null);
  const [roleResolved, setRoleResolved] = useState(() => !!localStorage.getItem(ROLE_KEY));
  const [ready, setReady] = useState(false);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USERNAME_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(EMP_ID_KEY);
    localStorage.removeItem(EMP_NAME_KEY);
    setToken(null);
    setUsername(null);
    setRole(null);
    setEmployeeId(null);
    setEmployeeName(null);
    setRoleResolved(false);
  }, []);

  const logout = useCallback((message) => {
    clearSession();
    if (message) toast.info(message);
  }, [clearSession, toast]);

  // Asks the backend who's actually signed in — username, role, and (if
  // linked) which employee record they correspond to. Runs once right
  // after login.
  const detectRole = useCallback(async () => {
    try {
      const me = await getCurrentUser();
      setRole(me.role);
      setEmployeeId(me.employeeId ?? null);
      setEmployeeName(me.employeeName ?? null);
      localStorage.setItem(ROLE_KEY, me.role || '');
      localStorage.setItem(EMP_ID_KEY, me.employeeId != null ? String(me.employeeId) : '');
      localStorage.setItem(EMP_NAME_KEY, me.employeeName || '');
    } catch {
      // shouldn't normally happen for a valid token, but fall back safely
      setRole('USER');
      localStorage.setItem(ROLE_KEY, 'USER');
    } finally {
      setRoleResolved(true);
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(({ sessionExpired }) => {
      if (sessionExpired) {
        clearSession();
        toast.info('Your session expired. Please sign in again.');
      } else {
        toast.error("You don't have permission to do that.");
      }
    });
  }, [clearSession, toast]);

  useEffect(() => {
    if (token && isTokenExpired(token)) {
      clearSession();
    } else if (token && !roleResolved) {
      detectRole();
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (uname, jwt) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, jwt);
    localStorage.setItem(USERNAME_KEY, uname);
    setToken(jwt);
    setUsername(uname);
    setRoleResolved(false);
    await detectRole();
  }, [detectRole]);

  const value = {
    token,
    username,
    role,
    employeeId,
    employeeName,
    isLinkedToEmployee: employeeId != null && employeeId !== '',
    isAdmin: role === 'ADMIN',
    isAuthenticated: !!token,
    ready,
    login,
    logout: () => logout(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// exported for places that need a raw client call without a hook (rare)
export { client };
