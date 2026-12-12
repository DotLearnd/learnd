// Courses: every subject module read as a course. Its sections are the chapters, its
// articles the lessons in order, its Python exercises (lib/py-exercises.ts, `module`) the
// practice, and a final test drawn from all its lesson quizzes closes it. Finishing every
// lesson and passing the final test completes the course and earns its badge.
import { moduleArticles, moduleContent, moduleKey, MODULE_CONTENT } from './modules';
import { PY_EXERCISES, pyKey, type PyExercise } from './py-exercises';
import type { DoneEntry } from './progress';

/** The final test is stored like a quiz, under this reserved slug: q:<module>/final-test. */
export const FINAL_SLUG = 'final-test';
/** Share of correct answers needed to pass the final test. */
export const PASS_SHARE = 0.7;
/** The most questions a final test asks. */
export const FINAL_MAX = 15;

export const finalKey = (id: string) => moduleKey.quiz(id, FINAL_SLUG);

/** How many questions the module's final test asks (0 when its lessons have no quizzes). */
export function finalLength(id: string): number {
  const pool = moduleArticles(id).reduce((n, a) => n + a.quiz, 0);
  return Math.min(FINAL_MAX, pool);
}

export function passMark(length: number): number {
  return Math.ceil(length * PASS_SHARE);
}

export function courseExercises(id: string): PyExercise[] {
  return PY_EXERCISES.filter(e => e.module === id);
}

export interface CourseStatus {
  chapters: number;
  lessons: number;
  read: number;
  quizzes: number;
  quizzesTaken: number;
  exercises: number;
  solved: number;
  testLength: number;
  best: number | null;
  passed: boolean;
  /** Every lesson read and the final test passed. */
  complete: boolean;
  /** Share of the course done, 0 to 100: lessons, practice and the final test. */
  percent: number;
}

export function courseStatus(done: Record<string, DoneEntry>, id: string): CourseStatus {
  const content = moduleContent(id);
  const lessons = moduleArticles(id);
  const read = lessons.filter(a => done[moduleKey.article(id, a.slug)]).length;
  const withQuiz = lessons.filter(a => a.quiz > 0);
  const quizzesTaken = withQuiz.filter(a => done[moduleKey.quiz(id, a.slug)]).length;
  const ex = courseExercises(id);
  const solved = ex.filter(e => done[pyKey(e.id)]).length;
  const testLength = finalLength(id);
  const entry = done[finalKey(id)];
  const best = entry ? entry.score ?? 0 : null;
  const passed = testLength > 0 && best !== null && best >= passMark(testLength);
  const complete = lessons.length > 0 && read === lessons.length && (testLength === 0 || passed);
  const units = lessons.length + ex.length + (testLength ? 1 : 0);
  const percent = units ? Math.round(((read + solved + (passed ? 1 : 0)) / units) * 100) : 0;
  return {
    chapters: content?.sections.length ?? 0,
    lessons: lessons.length,
    read,
    quizzes: withQuiz.length,
    quizzesTaken,
    exercises: ex.length,
    solved,
    testLength,
    best,
    passed,
    complete,
    percent,
  };
}

/** Ids of every course the learner has completed. */
export function completedCourses(done: Record<string, DoneEntry>): string[] {
  return MODULE_CONTENT.filter(m => courseStatus(done, m.id).complete).map(m => m.id);
}

export interface TestQuestion<Q> { from: string; q: Q }

/**
 * Picks the final test's questions from each lesson's quiz: lessons take turns, so every
 * lesson is covered before any gives a second question. `rand` returns 0 <= x < 1.
 */
export function pickFinal<Q>(pools: { slug: string; questions: Q[] }[], length: number, rand: () => number = Math.random): TestQuestion<Q>[] {
  const shuffled = pools
    .filter(p => p.questions.length)
    .map(p => ({ slug: p.slug, left: shuffle(p.questions, rand) }));
  const order = shuffle(shuffled, rand);
  const out: TestQuestion<Q>[] = [];
  while (out.length < length && order.some(p => p.left.length)) {
    for (const p of order) {
      if (out.length >= length) break;
      const q = p.left.shift();
      if (q !== undefined) out.push({ from: p.slug, q });
    }
  }
  return out;
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
