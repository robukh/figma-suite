import { ChartNoAxesColumn, ListChecks, Settings } from "lucide-react";
import { useState } from "react";
import { History } from "./screens/History";
import { Today } from "./screens/Today";

const tabs = [["today", "Today", ListChecks], ["history", "History", ChartNoAxesColumn], ["settings", "Settings", Settings]] as const;

export function App() {
  const [tab, setTab] = useState<string>("today");
  return (
    <div className="app">
      <main className="screen">
        {tab === "today" && <Today />}
        {tab === "history" && <History />}
        {tab === "settings" && <h1 className="title">Settings</h1>}
      </main>
      <nav className="tabs" aria-label="Main">
        {tabs.map(([id, label, Icon]) => (
          <button key={id} className="tab" aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}><Icon size={24} aria-hidden />{label}</button>
        ))}
      </nav>
    </div>
  );
}
