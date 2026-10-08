export const STUDENT_VIEW_COOKIE = 'student_view';

export function isStudentViewCookie(value: string | undefined | null): boolean {
  return value === '1';
}
