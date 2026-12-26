const days = [["Mon 21 Dec", 6, 6], ["Tue 22 Dec", 6, 6], ["Wed 23 Dec", 7, 6], ["Thu 24 Dec", 8, 5], ["Sat 26 Dec", 9, 9], ["Sun 27 Dec", 7, 7]] as const;

export function Week() {
  return (
    <>
      <header className="page-head"><h1>This week</h1></header>
      <div className="stack">
        {days.map(([day, need, have]) => (
          <div key={day} className="notice"><strong>{day}</strong><span className={have < need ? "badge badge-bad" : "muted"}>{have < need ? `${need - have} shifts open` : `${have} shifts covered`}</span></div>
        ))}
      </div>
    </>
  );
}
