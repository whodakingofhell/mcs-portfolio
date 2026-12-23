"use client";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

/** Drops everything after the # in an address: a private link carries a company name there. */
function withoutHash<T extends { url: string }>(event: T): T {
  return { ...event, url: event.url.split("#")[0] };
}

/** Page counts and loading speed, both sent without the # part. */
export function SiteAnalytics() {
  return (
    <>
      <Analytics beforeSend={withoutHash} />
      <SpeedInsights beforeSend={withoutHash} />
    </>
  );
}
