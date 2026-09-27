import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { ReportIssueButton } from "@/components/reporte/report-issue-button";
import { SessionControls } from "@/components/auth/session-controls";
import { getBetaAccess } from "@/lib/auth/session";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const access = await getBetaAccess();
  if (!access.authorized)
    redirect(access.status === 403 ? "/login?reason=denied" : "/login");

  return (
    <>
      <SessionControls />
      {children}
      <footer className="border-t bg-card py-4 print:hidden">
        <div className="page-container flex justify-end">
          <ReportIssueButton variant="outline" />
        </div>
      </footer>
    </>
  );
}
