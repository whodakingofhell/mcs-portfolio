import { pageMeta } from "@/lib/seo";
import { Film } from "./Film";
import "./films.css";

export const metadata = pageMeta("/films", "Product films", "Three motion design studies by Chester Santos. Watch the packaging move from a close detail to a planet in orbit.");

export default function FilmsPage() {
  return <Film />;
}
