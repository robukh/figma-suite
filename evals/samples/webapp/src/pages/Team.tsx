import { getTeam } from "../api/team";
import { Button } from "../components/ui/Button";
import { Notice } from "../components/ui/Notice";
import { Status } from "../components/ui/Status";
import { Table } from "../components/ui/Table";
import { useLoad } from "../lib/useLoad";

export function Team() {
  const team = useLoad(getTeam);
  return (
    <>
      <header className="page-head"><h1>Team</h1><Button variant="primary">Add person</Button></header>
      {team.state === "loading" && <Notice>Loading the team</Notice>}
      {team.state === "error" && <Notice role="alert" action={<Button onClick={team.retry}>Try again</Button>}>The team could not be loaded. Check your connection.</Notice>}
      {team.state === "ready" && team.data.length === 0 && <Notice>Nobody here yet. Add the first person to start planning shifts.</Notice>}
      {team.state === "ready" && team.data.length > 0 && (
        <Table
          caption="Team"
          rows={team.data}
          columns={[
            { head: "Name", cell: (p) => p.name },
            { head: "Role", cell: (p) => p.role },
            { head: "Planned", cell: (p) => `${p.hours} h`, num: true },
            { head: "Contract", cell: (p) => `${p.contract} h`, num: true },
            { head: "This week", cell: (p) => p.hours > p.contract ? <Status kind="bad">{`${p.hours - p.contract} h over`}</Status> : p.hours < p.contract ? <Status kind="warn">{`${p.contract - p.hours} h open`}</Status> : <Status kind="ok">Full</Status> },
          ]}
        />
      )}
    </>
  );
}
