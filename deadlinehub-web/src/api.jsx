import { getAuth } from 'firebase/auth';

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export async function authFetch(path, options = {}) {
  const currentUser = getAuth().currentUser;
  if (!currentUser) {
    throw new Error('User is not signed in');
  }

  const token = await currentUser.getIdToken();
  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${token}`,
  };

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  return fetch(`${API}${path}`, {
    ...options,
    headers,
  });
}