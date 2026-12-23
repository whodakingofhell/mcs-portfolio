import { llmsFull, mdResponse } from "@/lib/markdown";

export const dynamic = "force-static";
export const GET = () => mdResponse(llmsFull());
