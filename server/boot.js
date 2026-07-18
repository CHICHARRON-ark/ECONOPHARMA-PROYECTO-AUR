import crypto from 'crypto';

/** Cambia en cada arranque de la API → invalida sesiones JWT anteriores. */
export const SERVER_BOOT_ID =
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `boot-${Date.now()}-${Math.random().toString(36).slice(2)}`;
