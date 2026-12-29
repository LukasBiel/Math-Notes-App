/**
 * Dostęp do gier i plików. To jedyne miejsce w kodzie, które sprawdza plan użytkownika (plan, rozdział 6).
 * Na razie nie ma subskrypcji: każdy zalogowany ma plan "pro". Etap 7 podepnie tu prawdziwy plan.
 */
export type Plan = 'free' | 'pro';
export type Access = 'free' | 'pro';

export interface AccessUser {
  id: string;
  role: 'admin' | 'teacher';
}

export function planOf(_user: AccessUser): Plan {
  return 'pro';
}

/** Czy użytkownik może pobrać pliki / uruchomić pełną grę (wariant albo plik o danym poziomie dostępu). */
export function canAccess(user: AccessUser, item: { access: Access }): boolean {
  if (user.role === 'admin') return true;
  return item.access === 'free' || planOf(user) === 'pro';
}
