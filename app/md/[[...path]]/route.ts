import { getPage, mdResponse, pageMd, pages } from "@/lib/markdown";

/** Markdown twins. Reached as /<page>/index.md, or by asking a page for text/markdown (see next.config.ts). */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => pages.map((p) => ({ path: p.path.split("/").filter(Boolean) }));

export async function GET(_: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const page = getPage(`/${((await params).path ?? []).join("/")}`);
  return page ? mdResponse(pageMd(page), page.path) : new Response("Not found\n", { status: 404 });
}
