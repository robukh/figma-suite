import { Check as Tick } from "lucide-react";

export function Check({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return <button className="check" aria-pressed={on} aria-label={label} onClick={onToggle}>{on && <Tick size={22} aria-hidden />}</button>;
}
