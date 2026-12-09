import Link from "next/link";

interface ButtonLinkProps {
  href: string;
  children: React.ReactNode;
}

/** The site's single primary button style, rendered as a link. */
export function ButtonLink({ href, children }: ButtonLinkProps) {
  return (
    <Link href={href} className="btn-primary">
      {children}
    </Link>
  );
}
