import type { Habit } from "../data/habits";
import { Check } from "./Check";

export function HabitRow({ habit, onToggle }: { habit: Habit; onToggle: () => void }) {
  return (
    <li className="card">
      <Check on={habit.done >= habit.goal} label={habit.name} onToggle={onToggle} />
      <span>{habit.name}</span>
    </li>
  );
}
