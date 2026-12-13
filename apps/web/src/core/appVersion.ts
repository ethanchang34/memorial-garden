const EDITING_PATHS = [/\/edit$/, /^\/memorials\/new$/, /^\/settings\//, /^\/contact$/];

export function isNewerBuild(current: string, latest: unknown): boolean {
  if (typeof latest !== 'object' || latest === null) return false;
  const id = (latest as { id?: unknown }).id;
  return typeof id === 'string' && id !== '' && id !== current;
}

export function safeToReload(path: string, busy: boolean): boolean {
  return !busy && !EDITING_PATHS.some((pattern) => pattern.test(path));
}
