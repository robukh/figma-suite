import { useState } from "react";
import { HabitRow } from "../components/HabitRow";
import { start } from "../data/habits";

export function Today() {
  const [habits, setHabits] = useState(start);
  const toggle = (id: string) => setHabits(habits.map((h) => (h.id === id ? { ...h, done: h.done >= h.goal ? 0 : h.done + 1 } : h)));
  return (
    <>
      <h1 className="title">Today</h1>
      <ul className="list">{habits.map((h) => <HabitRow key={h.id} habit={h} onToggle={() => toggle(h.id)} />)}</ul>
    </>
  );
}
