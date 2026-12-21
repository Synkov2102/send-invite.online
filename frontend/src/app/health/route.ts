export const dynamic = "force-dynamic";

export function GET() {
  const runId = process.env.INVITE_E2E === "1" ? process.env.E2E_RUN : undefined;
  return Response.json({ status: "ok", runId });
}
