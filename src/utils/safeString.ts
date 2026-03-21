export function safeToLowerCase(str: string | null | undefined): string {
  if (!str) return '';
  return String(str).toLowerCase();
}

export function safeIncludes(str: string | null | undefined, search: string | null | undefined): boolean {
  if (!str || !search) return false;
  return String(str).includes(String(search));
}
