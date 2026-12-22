import { llmsTxt, mdResponse } from "@/lib/markdown";

export const dynamic = "force-static";
export const GET = () => mdResponse(llmsTxt());
