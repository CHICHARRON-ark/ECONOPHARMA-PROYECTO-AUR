import { looksLikeInjection, sanitizeText } from '../utils/security';
import { apiRequest, clearApiToken, getApiToken, setApiToken } from './apiClient';

const SESSION_META_KEY = 'econopharma_session_meta_v4';
const LOCK_KEY = 'econopharma_login_lock_v2';
const LEGACY_SESSION_KEYS = [
  'econopharma_session_v1',
  'econopharma_session_v2',
  'econopharma_session_v3',
  'econopharma_session_meta_v3',
  'econopharma_startup_home_boot',
];

/**
 * Solo fuerza Inicio si NO hay sesión.
 * Si hay token, se respeta la ruta (p. ej. inventario tras recargar).
 */
export function ensureStartupHome() {
  try {
    if (getApiToken()) return;
  } catch {
    /* ignore */
  }

  const hash = window.location.hash;
  if (hash && hash !== '#' && hash !== '#/') {
    window.location.replace(`${window.location.pathname}${window.location.search}#/`);
  }
}

function clearLegacySessions() {
  LEGACY_SESSION_KEYS.forEach((key) => {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  });
}

export const AUTH_LIMITS = {
  usernameMin: 3,
  usernameMax: 40,
  passwordMin: 6,
  passwordMax: 64,
  nameMax: 60,
  maxAttempts: 5,
  lockMs: 90_000,
};

function isValidUsername(username) {
  return /^[a-z0-9._-]{3,40}$/.test(username);
}

export function validateLoginInput({ username, password }) {
  const errors = {};
  const cleanUsername = sanitizeText(username, AUTH_LIMITS.usernameMax).toLowerCase();
  const cleanPassword =
    typeof password === 'string' ? password.slice(0, AUTH_LIMITS.passwordMax) : '';

  if (!cleanUsername) {
    errors.username = 'El usuario es obligatorio.';
  } else if (cleanUsername.length < AUTH_LIMITS.usernameMin) {
    errors.username = `Mínimo ${AUTH_LIMITS.usernameMin} caracteres.`;
  } else if (!isValidUsername(cleanUsername)) {
    errors.username = 'Usa solo letras, números, punto, guion o guion bajo.';
  } else if (looksLikeInjection(cleanUsername)) {
    errors.username = 'Usuario no válido.';
  }

  if (!cleanPassword) {
    errors.password = 'La contraseña es obligatoria.';
  } else if (cleanPassword.length < AUTH_LIMITS.passwordMin) {
    errors.password = `Mínimo ${AUTH_LIMITS.passwordMin} caracteres.`;
  } else if (cleanPassword.length > AUTH_LIMITS.passwordMax) {
    errors.password = `Máximo ${AUTH_LIMITS.passwordMax} caracteres.`;
  } else if (/\s/.test(cleanPassword)) {
    errors.password = 'La contraseña no debe contener espacios.';
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    values: { username: cleanUsername, password: cleanPassword },
  };
}

function readLock() {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw);
    return {
      attempts: Number(parsed.attempts) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function writeLock(lock) {
  localStorage.setItem(LOCK_KEY, JSON.stringify(lock));
}

function clearLock() {
  localStorage.removeItem(LOCK_KEY);
}

export function getLoginLockStatus() {
  const lock = readLock();
  const now = Date.now();
  if (lock.lockedUntil && lock.lockedUntil > now) {
    return {
      locked: true,
      remainingMs: lock.lockedUntil - now,
      attempts: lock.attempts,
    };
  }
  if (lock.lockedUntil && lock.lockedUntil <= now) {
    clearLock();
    return { locked: false, remainingMs: 0, attempts: 0 };
  }
  return { locked: false, remainingMs: 0, attempts: lock.attempts };
}

function writeSessionMeta(user, serverBootId) {
  sessionStorage.setItem(
    SESSION_META_KEY,
    JSON.stringify({
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      serverBootId: serverBootId || null,
      loggedAt: new Date().toISOString(),
    }),
  );
}

function readSessionMeta() {
  try {
    const raw = sessionStorage.getItem(SESSION_META_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function clearSession() {
  clearApiToken();
  try {
    sessionStorage.removeItem(SESSION_META_KEY);
  } catch {
    /* ignore */
  }
  clearLegacySessions();
}

/** El seed de usuarios lo hace el servidor MySQL al arrancar. */
export async function seedUsersIfNeeded() {
  return [];
}

export function getSession() {
  clearLegacySessions();

  const token = getApiToken();
  const meta = readSessionMeta();
  if (!token || !meta?.userId || !meta?.username) {
    return null;
  }

  return {
    id: meta.userId,
    name: meta.name,
    username: meta.username,
    role: meta.role,
  };
}

/**
 * Confirma sesión con la API.
 * Si el servidor está apagado o se reinició (bootId distinto), se rompe la sesión.
 */
export async function restoreSession() {
  clearLegacySessions();
  const token = getApiToken();
  const meta = readSessionMeta();

  if (!token || !meta?.userId) {
    clearSession();
    return null;
  }

  const result = await apiRequest('/auth/me');
  if (!result.ok || !result.user) {
    clearSession();
    return null;
  }

  writeSessionMeta(result.user, result.bootId);
  return result.user;
}

export function logoutUser() {
  const token = getApiToken();
  if (token) {
    apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
  }
  clearSession();
}

export async function loginUser({ username, password }) {
  const lockStatus = getLoginLockStatus();
  if (lockStatus.locked) {
    const seconds = Math.ceil(lockStatus.remainingMs / 1000);
    return {
      ok: false,
      error: `Demasiados intentos. Espera ${seconds}s e inténtalo de nuevo.`,
      locked: true,
      remainingMs: lockStatus.remainingMs,
    };
  }

  const validation = validateLoginInput({ username, password });
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }

  const result = await apiRequest('/auth/login', {
    method: 'POST',
    auth: false,
    body: validation.values,
  });

  if (!result.ok) {
    if (result.locked && result.remainingMs) {
      writeLock({ attempts: 0, lockedUntil: Date.now() + result.remainingMs });
    } else if (typeof result.attemptsLeft === 'number') {
      const attempts = AUTH_LIMITS.maxAttempts - result.attemptsLeft;
      writeLock({ attempts, lockedUntil: 0 });
    }
    return result;
  }

  clearLock();
  setApiToken(result.token);
  writeSessionMeta(result.user, result.bootId);
  return { ok: true, user: result.user };
}
