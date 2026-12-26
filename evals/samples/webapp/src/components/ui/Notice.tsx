import type { ReactNode } from "react";

/** Loading, empty and error messages inside a page. */
export function Notice({ children, action, role = "status" }: { children: ReactNode; action?: ReactNode; role?: "status" | "alert" }) {
  return <div className="notice" role={role}><span>{children}</span>{action}</div>;
}
