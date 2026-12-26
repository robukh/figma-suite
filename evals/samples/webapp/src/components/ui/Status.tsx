import { CircleAlert, CircleCheck, Clock } from "lucide-react";

const kinds = { ok: ["badge-ok", CircleCheck], warn: ["badge-warn", Clock], bad: ["badge-bad", CircleAlert] } as const;

/** A status in words, with an icon so it never relies on color. */
export function Status({ kind, children }: { kind: keyof typeof kinds; children: string }) {
  const [cls, Icon] = kinds[kind];
  return <span className={`badge ${cls}`} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><Icon size={16} aria-hidden />{children}</span>;
}
