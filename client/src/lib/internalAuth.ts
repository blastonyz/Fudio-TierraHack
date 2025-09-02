interface InternalAuthResponse {
  user: {
    id: string;
    email: string;
  };
  token: string;
}

interface InternalAuthError {
  message: string;
}

// Store token in localStorage
export function setAuthToken(token: string) {
  localStorage.setItem('fudio_auth_token', token);
}

// Get token from localStorage
export function getAuthToken(): string | null {
  return localStorage.getItem('fudio_auth_token');
}

// Remove token from localStorage
export function clearAuthToken() {
  localStorage.removeItem('fudio_auth_token');
}

// Register with internal system
export async function internalRegister(email: string, password: string): Promise<InternalAuthResponse> {
  const response = await fetch('/api/internal/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error: InternalAuthError = await response.json();
    throw new Error(error.message);
  }

  const data: InternalAuthResponse = await response.json();
  setAuthToken(data.token);
  return data;
}

// Login with internal system
export async function internalLogin(email: string, password: string): Promise<InternalAuthResponse> {
  const response = await fetch('/api/internal/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error: InternalAuthError = await response.json();
    throw new Error(error.message);
  }

  const data: InternalAuthResponse = await response.json();
  setAuthToken(data.token);
  return data;
}

// Logout
export function internalLogout() {
  clearAuthToken();
  window.location.reload();
}