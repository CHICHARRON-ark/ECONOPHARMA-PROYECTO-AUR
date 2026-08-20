const TOKEN_KEY = 'econopharma_api_token';

export function getApiToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setApiToken(token) {
  if (!token) {
    clearApiToken();
    return;
  }
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearApiToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

function apiPrefix() {
  const base = import.meta.env.BASE_URL || '/';
  const trimmed = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${trimmed}/api`;
}

/**
 * Cliente HTTP hacia la API Express (/api vía proxy de Vite en desarrollo).
 */
export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getApiToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${apiPrefix()}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    return {
      ok: false,
      error: 'No se pudo conectar con el servidor. ¿Está MySQL y la API en marcha?',
      networkError: true,
    };
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    // No borrar token en fallos de login (401 de credenciales).
    const isLoginAttempt = path === '/auth/login';
    if (response.status === 401 && !isLoginAttempt) {
      clearApiToken();
    }
    return {
      ok: false,
      status: response.status,
      error: data?.error || 'Error en la solicitud.',
      errors: data?.errors,
      locked: data?.locked,
      remainingMs: data?.remainingMs,
      attemptsLeft: data?.attemptsLeft,
      serverRestarted: data?.serverRestarted,
    };
  }

  return data && typeof data === 'object' ? { ...data, ok: data.ok !== false } : { ok: true };
}
