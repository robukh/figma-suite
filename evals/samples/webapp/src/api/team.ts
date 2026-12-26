import { flags, reply } from "./fake";

export interface Person { id: string; name: string; role: string; hours: number; contract: number }

const people: Person[] = [
  { id: "p1", name: "Ines Moreau", role: "Barista", hours: 32, contract: 32 },
  { id: "p2", name: "Oluwaseun Adebayo-Fitzgerald", role: "Shift lead", hours: 41, contract: 36 },
  { id: "p3", name: "Kai Brandt", role: "Barista", hours: 12, contract: 20 },
  { id: "p4", name: "Mei Tan", role: "Baker", hours: 24, contract: 24 },
];
export const getTeam = () => reply(flags.empty ? [] : people);
