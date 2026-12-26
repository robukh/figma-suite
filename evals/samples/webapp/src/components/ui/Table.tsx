import type { ReactNode } from "react";

export interface Column<T> { head: string; cell: (row: T) => ReactNode; num?: boolean }

export function Table<T extends { id: string }>({ caption, columns, rows }: { caption: string; columns: Column<T>[]; rows: T[] }) {
  return (
    <table className="table" aria-label={caption}>
      <thead><tr>{columns.map((c) => <th key={c.head} className={c.num ? "num" : undefined}>{c.head}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}>{columns.map((c) => <td key={c.head} className={c.num ? "num" : undefined}>{c.cell(r)}</td>)}</tr>)}</tbody>
    </table>
  );
}
