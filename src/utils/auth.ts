
const ADMIN_EMAIL = 'kevh11311@gmail.com';

export const isAdmin = (email?: string): boolean => {
  if (email) return email === ADMIN_EMAIL;
  const auth = getStoredAuth();
  return auth?.isAdmin === true;
};

export const validateAdminLogin = (email: string, password: string): boolean => {
  if (email !== ADMIN_EMAIL) return false;
  return password === 'Cinemium2024!Admin';
};

export const getStoredAuth = (): { email: string; isAdmin: boolean } | null => {
  const authData = localStorage.getItem('cinemium_auth');
  if (!authData) return null;
  try {
    return JSON.parse(authData);
  } catch {
    return null;
  }
};

export const setStoredAuth = (email: string, isAdmin: boolean): void => {
  localStorage.setItem('cinemium_auth', JSON.stringify({ email, isAdmin }));
};

export const clearStoredAuth = (): void => {
  localStorage.removeItem('cinemium_auth');
};

export const logout = (): void => {
  clearStoredAuth();
};
