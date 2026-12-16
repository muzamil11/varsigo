/** Where the undergraduate scale below comes from. */
export const GRADING_SOURCE = {
  title: 'Semester System of Examinations Regulations 2024, clause 4.1',
  url: 'https://reg.neduet.edu.pk/sites/default/files/Registrar/Regulations/Notification-Exam%20Regulations.pdf',
};

export interface GradeOption {
  code: string;
  /** null = has no grade points, so it is left out of the GPA altogether. F is
   *  different: worth 0, and its credit hours count. */
  gradePoint: number | null;
  /** Marks under the undergraduate regulations, or what a marker means. */
  detail: string;
}

export const GRADE_OPTIONS: GradeOption[] = [
  { code: 'A+', gradePoint: 4.0, detail: '94 to 100' },
  { code: 'A', gradePoint: 4.0, detail: '85 to 93' },
  { code: 'A-', gradePoint: 3.7, detail: '80 to 84' },
  { code: 'B+', gradePoint: 3.4, detail: '75 to 79' },
  { code: 'B', gradePoint: 3.0, detail: '70 to 74' },
  { code: 'B-', gradePoint: 2.7, detail: '67 to 69' },
  { code: 'C+', gradePoint: 2.4, detail: '64 to 66' },
  { code: 'C', gradePoint: 2.0, detail: '60 to 63' },
  { code: 'C-', gradePoint: 1.7, detail: '57 to 59' },
  { code: 'D+', gradePoint: 1.4, detail: '54 to 56' },
  { code: 'D', gradePoint: 1.0, detail: '50 to 53' },
  { code: 'F', gradePoint: 0.0, detail: 'Below 50' },
  { code: 'P', gradePoint: null, detail: 'Pass in a non-credit course' },
  { code: 'S', gradePoint: null, detail: 'Satisfactory (thesis)' },
  { code: 'U', gradePoint: null, detail: 'Unsatisfactory (thesis)' },
  { code: 'X', gradePoint: null, detail: 'Exempted' },
  { code: 'I', gradePoint: null, detail: 'Incomplete' },
  { code: 'IP', gradePoint: null, detail: 'In progress' },
  { code: 'W', gradePoint: null, detail: 'Withdrawal' },
  { code: 'WU', gradePoint: null, detail: 'Unofficial withdrawal' },
];

export interface CourseRow {
  id: string;
  name: string;
  creditHours: string;
  /** '' until chosen. */
  grade: string;
}

export function emptyCourseRow(id: string): CourseRow {
  return { id, name: '', creditHours: '3', grade: '' };
}

function positiveNumber(value: string): number | null {
  const number = Number(value);
  return value.trim() && Number.isFinite(number) && number > 0 ? number : null;
}

export interface SemesterResult {
  countedCreditHours: number;
  qualityPoints: number;
  gpa: number | null;
}

/** Σ(credit hours × grade point) / Σ credit hours, over graded courses. */
export function calculateSemester(courses: CourseRow[]): SemesterResult {
  let countedCreditHours = 0;
  let qualityPoints = 0;
  for (const course of courses) {
    const hours = positiveNumber(course.creditHours);
    const gradePoint = GRADE_OPTIONS.find((g) => g.code === course.grade)?.gradePoint ?? null;
    if (hours === null || gradePoint === null) continue;
    countedCreditHours += hours;
    qualityPoints += hours * gradePoint;
  }
  return {
    countedCreditHours,
    qualityPoints,
    gpa: countedCreditHours > 0 ? qualityPoints / countedCreditHours : null,
  };
}

/** New CGPA once this semester is added, or null if there is nothing to add or
 *  the previous figures aren't usable. */
export function calculateCumulativeGpa(
  semester: SemesterResult,
  previousCgpa: string,
  previousCreditHours: string,
): number | null {
  const hours = positiveNumber(previousCreditHours);
  if (semester.gpa === null || hours === null || !previousCgpa.trim() || cgpaError(previousCgpa)) {
    return null;
  }
  return (
    (Number(previousCgpa) * hours + semester.qualityPoints) / (hours + semester.countedCreditHours)
  );
}

export function cgpaError(value: string): string | null {
  if (!value.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= 4
    ? null
    : 'Enter a CGPA between 0 and 4.';
}

export function creditHoursError(value: string): string | null {
  return !value.trim() || positiveNumber(value) !== null ? null : 'Enter a number above 0.';
}

export interface SavedGpa {
  courses: CourseRow[];
  previousCgpa: string;
  previousCreditHours: string;
}

/** Reads what was saved on this device, including rows from earlier versions
 *  of this page (whose ids could repeat). Returns null if unusable. */
export function parseSavedGpa(raw: string | null): SavedGpa | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as Partial<SavedGpa> | null;
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    const courses = (Array.isArray(saved?.courses) ? saved.courses : [])
      .filter((row) => row && typeof row === 'object')
      .map((row, index) => ({
        id: `saved-${index}`,
        name: text(row.name),
        creditHours: text(row.creditHours),
        grade: GRADE_OPTIONS.some((g) => g.code === row.grade) ? row.grade : '',
      }));
    if (courses.length === 0) return null;
    return {
      courses,
      previousCgpa: text(saved?.previousCgpa),
      previousCreditHours: text(saved?.previousCreditHours),
    };
  } catch {
    return null;
  }
}
