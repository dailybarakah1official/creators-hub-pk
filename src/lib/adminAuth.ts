export const ADMIN_EMAIL = "dailybarakah1official@gmail.com";

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL);
}
