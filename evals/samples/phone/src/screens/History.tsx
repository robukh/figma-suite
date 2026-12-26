const weeks = [["This week", 9, 14], ["Last week", 38, 49], ["7 to 13 December", 41, 49]] as const;

export function History() {
  return (
    <>
      <h1 className="title">History</h1>
      <ul className="list">{weeks.map(([w, d, t]) => <li key={w} className="card" style={{ justifyContent: "space-between" }}><span>{w}</span><span className="small">{d} of {t}</span></li>)}</ul>
    </>
  );
}
