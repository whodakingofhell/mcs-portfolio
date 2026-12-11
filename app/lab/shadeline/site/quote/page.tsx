import type { Metadata } from "next";
import { QuoteFlow } from "@/components/lab/shadeline/QuoteFlow";

export const metadata: Metadata = { title: "Get a quote", alternates: { canonical: "/lab/shadeline/site/quote" } };

export default function QuotePage() {
  return (
    <div id="sl-main">
      <QuoteFlow />
    </div>
  );
}
