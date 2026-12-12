import Link from "next/link";

/** Floating way home on full-screen concept demos, where the portfolio nav is hidden. */
export function DemoBack() {
  return (
    <Link href="/#concepts" className="demo-back">
      <span aria-hidden="true">←</span> Back to portfolio
    </Link>
  );
}
