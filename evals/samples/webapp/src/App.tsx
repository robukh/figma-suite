import { CalendarDays, Settings, Users } from "lucide-react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { Profile } from "./pages/Profile";
import { Team } from "./pages/Team";
import { Week } from "./pages/Week";

const nav = [
  { to: "/week", label: "This week", icon: CalendarDays },
  { to: "/team", label: "Team", icon: Users },
  { to: "/profile", label: "Profile", icon: Settings },
];

export function App() {
  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Main">
        <p className="brand">Roster</p>
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className="nav-item"><Icon size={18} aria-hidden />{label}</NavLink>
        ))}
      </nav>
      <main className="main">
        <Routes>
          <Route path="/" element={<Navigate to="/week" replace />} />
          <Route path="/week" element={<Week />} />
          <Route path="/team" element={<Team />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </main>
    </div>
  );
}
