export const VIT_STUDENT_EMAIL_DOMAIN = 'vitstudent.ac.in';

export function isVITStudentEmail(value: unknown): value is string {
  return typeof value === 'string' &&
    /^[^@\s]+@vitstudent\.ac\.in$/i.test(value.trim());
}
