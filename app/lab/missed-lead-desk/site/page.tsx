import { LeadDesk } from "@/components/lab/leaddesk/LeadDesk";

export const metadata = { title: "Lead board" };

export default function LeadDeskPage() {
  return (
    <>
      <h1 className="ld-sr">Shadeline Lead Desk: missed-call rescue board</h1>
      <LeadDesk />
    </>
  );
}
