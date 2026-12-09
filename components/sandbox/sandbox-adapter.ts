/**
 * Client side of the sandbox webhook slot.
 * POSTs to /api/sandbox/<workflow>. The route answers with mock data until
 * SANDBOX_WEBHOOK_URL is set in Vercel, then it forwards to the live n8n/Make workflow.
 */
export interface SandboxResponse {
  mode: "mock" | "live";
  workflow: string;
  receivedAt: string;
  result: unknown;
}

export async function runWorkflow(workflow: string, payload: unknown): Promise<SandboxResponse> {
  const res = await fetch(`/api/sandbox/${encodeURIComponent(workflow)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Workflow returned ${res.status}`);
  return res.json();
}
