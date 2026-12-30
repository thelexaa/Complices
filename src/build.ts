/** Build constants shared by modules that must stay DOM-free (see vite.config.ts `define`). */

/** Real store purchases: the native app only; the web and artifact builds simulate them. */
export const STORE = __NET__ === 'native';
