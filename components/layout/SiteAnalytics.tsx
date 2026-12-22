"use client";
import { Analytics } from "@vercel/analytics/next";

/** Page counts, without anything after the # in an address: a private link carries a company name there. */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split("#")[0] })} />;
}
