export interface DailyQuestion {
  id: string;
  category: 'Frontend' | 'Backend' | 'System Architecture' | 'Behavioral (STAR)';
  difficulty: 'Standard' | 'Advanced';
  question: string;
  hint: string;
  keyPoints: string[];
}

export const DAILY_QUESTIONS: DailyQuestion[] = [
  {
    id: 'fe-01',
    category: 'Frontend',
    difficulty: 'Standard',
    question: 'How does the browser event loop coordinate microtasks (promises) vs macrotasks (setTimeout)?',
    hint: 'Focus on call stack execution order, microtask queue draining before rendering, and macrotask scheduling.',
    keyPoints: [
      'Synchronous code executes on the call stack first',
      'Microtask queue (Promise callbacks, queueMicrotask) drains completely after each task',
      'Macrotasks (setTimeout, setInterval, I/O) run on subsequent event loop ticks',
    ],
  },
  {
    id: 'be-01',
    category: 'Backend',
    difficulty: 'Advanced',
    question: 'How do database indexes improve query throughput, and when can indexing hurt performance?',
    hint: 'Discuss B-Tree search complexity vs write amplification on INSERT, UPDATE, and DELETE operations.',
    keyPoints: [
      'B-Tree indexes reduce lookup time from O(N) to O(log N)',
      'Composite indexes require leftmost prefix rule adherence',
      'Indexes add storage overhead and slow down write operations due to tree rebalancing',
    ],
  },
  {
    id: 'sys-01',
    category: 'System Architecture',
    difficulty: 'Standard',
    question: 'What is the difference between optimistic and pessimistic locking in concurrent transactions?',
    hint: 'Compare version checking at commit time vs holding locks throughout transaction execution.',
    keyPoints: [
      'Optimistic locking relies on version timestamps/numbers with rollback on conflict',
      'Pessimistic locking acquires row/table locks (SELECT FOR UPDATE) to prevent concurrency',
      'Optimistic is best for high-read low-conflict, pessimistic for high-collision critical data',
    ],
  },
  {
    id: 'star-01',
    category: 'Behavioral (STAR)',
    difficulty: 'Standard',
    question: 'Tell me about a time you encountered an unexpected technical roadblock under a tight deadline.',
    hint: 'Use Situation, Task, Action, Result. Highlight root-cause isolation and pragmatic tradeoffs.',
    keyPoints: [
      'Situation & Task: Context of the project and the blocking technical challenge',
      'Action: How you isolated the root cause, engaged teammates, or implemented a fallback',
      'Result: Concrete outcome, metrics achieved, and long-term fix implemented',
    ],
  },
  {
    id: 'fe-02',
    category: 'Frontend',
    difficulty: 'Advanced',
    question: 'Explain the mechanism behind React Server Components (RSC) and how they differ from traditional SSR.',
    hint: 'Clarify that RSCs execute strictly on the server with zero client bundle impact, while SSR sends initial HTML hydrated by client JS.',
    keyPoints: [
      'RSC code never ships to the browser bundle, saving JavaScript payload',
      'SSR renders HTML for fast first paint but requires full client hydration',
      'RSC seamlessly streams serialized JSX slots directly to client component islands',
    ],
  },
  {
    id: 'be-02',
    category: 'Backend',
    difficulty: 'Standard',
    question: 'What is API idempotency and how do you implement it in a distributed payment system?',
    hint: 'Explain why network retries require unique idempotency keys stored with atomic state locks.',
    keyPoints: [
      'An idempotent request can be executed multiple times with identical end results',
      'Client sends unique Idempotency-Key header on mutation requests',
      'Server checks Redis/DB lock; returns cached response on duplicate attempts',
    ],
  },
];

export function getTodayQuestion(candidateSkills: string[] = []): DailyQuestion {
  // Use day of year as deterministic index
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);

  // Preference match if candidate has frontend or backend skills
  const normSkills = candidateSkills.map((s) => s.toLowerCase());
  const hasFrontend = normSkills.some((s) => ['react', 'next.js', 'typescript', 'css', 'javascript', 'vue'].includes(s));
  const hasBackend = normSkills.some((s) => ['node', 'python', 'go', 'sql', 'postgresql', 'java', 'docker'].includes(s));

  let pool = DAILY_QUESTIONS;
  if (hasFrontend && !hasBackend) {
    pool = DAILY_QUESTIONS.filter((q) => q.category === 'Frontend' || q.category === 'Behavioral (STAR)');
  } else if (hasBackend && !hasFrontend) {
    pool = DAILY_QUESTIONS.filter((q) => q.category === 'Backend' || q.category === 'System Architecture' || q.category === 'Behavioral (STAR)');
  }

  return pool[dayOfYear % pool.length];
}
