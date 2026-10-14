export const STUDENT_LOGIN_DOMAIN = 'cx-test.local';

export function studentEmail(studentNumber: string): string {
  return `${studentNumber.toLowerCase()}@${STUDENT_LOGIN_DOMAIN}`;
}

export function initialStudentPassword(): string {
  return process.env.STUDENT_INITIAL_PASSWORD?.trim() || 'Cx@2026test';
}

const STUDENT_NUMBER_PATTERN = /^[A-Za-z0-9]{4,16}$/;

export interface RosterEntry {
  name: string;
  studentNumber: string;
}

export interface RosterInvalidLine {
  line: string;
  reason: string;
}

export function isValidStudentNumber(value: string): boolean {
  return STUDENT_NUMBER_PATTERN.test(value);
}

export function parseStudentRoster(raw: string): {
  entries: RosterEntry[];
  invalid: RosterInvalidLine[];
} {
  const entries: RosterEntry[] = [];
  const invalid: RosterInvalidLine[] = [];
  const seen = new Set<string>();

  const commit = (name: string, studentNumber: string, line: string) => {
    if (name.length < 2 || name.length > 20 || name.includes('@')) {
      invalid.push({ line, reason: '姓名格式无效' });
      return;
    }
    if (!isValidStudentNumber(studentNumber)) {
      invalid.push({ line, reason: '学号应为 4-16 位数字或字母' });
      return;
    }
    const normalized = studentNumber.toLowerCase();
    if (seen.has(normalized)) return;
    seen.add(normalized);
    entries.push({ name, studentNumber });
  };

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    // 一行内可用逗号/顿号/分号分隔多条「姓名 学号」记录。
    const segments = line
      .split(/[,，、;；]+/)
      .map((segment) => segment.trim())
      .filter(Boolean);
    let pendingName: string | null = null;

    for (const segment of segments) {
      const parts = segment.split(/\s+/).filter(Boolean);
      if (parts.length === 1) {
        const token = parts[0];
        if (isValidStudentNumber(token)) {
          if (pendingName) {
            commit(pendingName, token, line);
            pendingName = null;
          } else {
            invalid.push({ line: token, reason: '缺少姓名' });
          }
        } else {
          if (pendingName) invalid.push({ line, reason: '缺少学号' });
          pendingName = token;
        }
        continue;
      }
      if (parts.length === 2) {
        if (pendingName) {
          invalid.push({ line, reason: '缺少学号' });
          pendingName = null;
        }
        commit(parts[0], parts[1], line);
        continue;
      }
      invalid.push({ line: segment, reason: '字段过多' });
    }
    if (pendingName) invalid.push({ line, reason: '缺少学号' });
  }

  return { entries, invalid };
}
