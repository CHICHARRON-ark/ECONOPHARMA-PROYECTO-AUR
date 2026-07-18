import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  AUTH_LIMITS,
  getLoginLockStatus,
  validateLoginInput,
} from '../services/authService';
import { BRAND } from '../constants/brand';

function useLockCountdown(active) {
  const [remainingSec, setRemainingSec] = useState(0);
  const untilRef = useRef(0);

  useEffect(() => {
    if (!active) return undefined;

    const lock = getLoginLockStatus();
    untilRef.current = lock.locked ? performance.now() + lock.remainingMs : 0;

    const tick = () => {
      if (!untilRef.current) {
        setRemainingSec(0);
        return;
      }
      const left = Math.max(0, Math.ceil((untilRef.current - performance.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) untilRef.current = 0;
    };

    const startId = setTimeout(tick, 0);
    const id = setInterval(tick, 500);
    return () => {
      clearTimeout(startId);
      clearInterval(id);
    };
  }, [active]);

  const applyLock = (remainingMs) => {
    untilRef.current = performance.now() + remainingMs;
    setRemainingSec(Math.ceil(remainingMs / 1000));
  };

  return {
    locked: remainingSec > 0,
    remainingSec,
    applyLock,
  };
}

export default function Login() {
  const { login, authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const usernameRef = useRef(null);
  const { locked, remainingSec, applyLock } = useLockCountdown(true);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [logoutNotice, setLogoutNotice] = useState(
    () => Boolean(location.state?.loggedOut),
  );

  const from = location.state?.from || '/inventario/todo';

  useEffect(() => {
    if (!location.state?.loggedOut) return undefined;
    navigate(location.pathname, { replace: true, state: {} });
    return undefined;
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const t = setTimeout(() => usernameRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSuccess('');
    setLogoutNotice(false);

    if (locked) {
      setFormError(`Espera ${remainingSec}s antes de intentarlo de nuevo.`);
      return;
    }

    const validation = validateLoginInput({ username, password });
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const result = await login(validation.values);

    if (result.ok) {
      setSuccess(`Bienvenido, ${result.user.name}.`);
      setPassword('');
      setTimeout(() => navigate(from, { replace: true }), 700);
      return;
    }

    if (result.errors) {
      setErrors(result.errors);
      return;
    }

    if (result.locked && result.remainingMs) {
      applyLock(result.remainingMs);
    }

    setFormError(result.error || 'No se pudo iniciar sesión.');
  }

  return (
    <div className="login-screen">
      <section className="login-screen__panel">
        <div className="login-screen__panel-inner">
          <p className="login-screen__brand-name">{BRAND.shortName}</p>
          <h1 className="login-screen__welcome">¡Bienvenido de nuevo!</h1>
          <p className="login-screen__subtitle">
            Ingresa con tu usuario autorizado para continuar al inventario.
          </p>

          <form
            className="login-screen__form"
            onSubmit={handleSubmit}
            noValidate
            autoComplete="on"
            spellCheck={false}
          >
            {logoutNotice && (
              <div className="form-success-banner" role="status">
                Sesión cerrada correctamente. Inicia sesión de nuevo para continuar.
              </div>
            )}
            {formError && (
              <div className="form-error-banner" role="alert">
                {formError}
              </div>
            )}
            {success && (
              <div className="form-success-banner" role="status">
                {success}
              </div>
            )}
            {locked && (
              <div className="form-error-banner" role="alert">
                Acceso temporalmente bloqueado. Reintento en {remainingSec}s.
              </div>
            )}

            <div
              className={`login-screen__field${errors.username ? ' login-screen__field--error' : ''}`}
            >
              <label htmlFor="login-username" className="sr-only">
                Usuario
              </label>
              <input
                ref={usernameRef}
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                maxLength={AUTH_LIMITS.usernameMax}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.slice(0, AUTH_LIMITS.usernameMax));
                  if (errors.username) setErrors((prev) => ({ ...prev, username: undefined }));
                }}
                placeholder="Usuario"
                disabled={authLoading || locked}
                required
                aria-invalid={!!errors.username}
              />
              {errors.username && (
                <span className="login-screen__meta">{errors.username}</span>
              )}
            </div>

            <div
              className={`login-screen__field login-screen__field--password${
                errors.password ? ' login-screen__field--error' : ''
              }`}
            >
              <label htmlFor="login-password" className="sr-only">
                Contraseña
              </label>
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={AUTH_LIMITS.passwordMax}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value.slice(0, AUTH_LIMITS.passwordMax));
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
                placeholder="Contraseña"
                disabled={authLoading || locked}
                required
                aria-invalid={!!errors.password}
              />
              <button
                type="button"
                className="login-screen__toggle-pass"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
              >
                {showPassword ? 'Ocultar' : 'Mostrar'}
              </button>
              {errors.password && (
                <span className="login-screen__meta">{errors.password}</span>
              )}
            </div>

            <button
              type="submit"
              className="login-screen__submit"
              disabled={authLoading || locked}
            >
              {authLoading ? 'Verificando…' : 'Iniciar sesión'}
            </button>
          </form>

          <p className="login-screen__back">
            <Link to="/">← Volver al inicio</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
