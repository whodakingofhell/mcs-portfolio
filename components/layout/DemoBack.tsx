import Link from "next/link";

/** Floating way home on full-screen concept demos, where the portfolio nav is hidden. */
export function DemoBack() {
  return (
    <Link href="/lab" className="demo-back">
      Back to the Lab
    </Link>
  );
}
