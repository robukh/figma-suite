export interface Habit {
  id: string;
  name: string;
  /** times per day */
  goal: number;
  done: number;
  /** "07:30", or null for any time */
  time: string | null;
  /** days in a row, today not included */
  streak: number;
}

const sample: Habit[] = [
  { id: "h1", name: "Stretch", goal: 1, done: 1, time: "07:00", streak: 12 },
  { id: "h2", name: "Vitamin D", goal: 1, done: 0, time: "08:00", streak: 41 },
  { id: "h3", name: "Drink a glass of water", goal: 8, done: 5, time: null, streak: 3 },
  { id: "h4", name: "Call or write to someone in the family", goal: 1, done: 0, time: null, streak: 0 },
  { id: "h5", name: "Walk", goal: 1, done: 1, time: "12:30", streak: 6 },
  { id: "h6", name: "Read ten pages", goal: 1, done: 0, time: "21:30", streak: 18 },
  { id: "h7", name: "No phone in bed", goal: 1, done: 0, time: "22:30", streak: 1 },
];
const q = new URLSearchParams(location.search);
export const start: Habit[] = q.has("new") ? [] : q.has("done") ? sample.map((h) => ({ ...h, done: h.goal })) : sample;
/** Fixed, so every run shows the same day. */
export const now = new Date("2026-12-22T15:40:00");
