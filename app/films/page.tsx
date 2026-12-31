import { pageMeta } from "@/lib/seo";
import { Film } from "./Film";
import "./films.css";

export const metadata = pageMeta("/films", "Product films", "Three motion design studies by Chester Santos. Explore the lighting, packaging and camera work in three studio commercials.");

export default function FilmsPage() {
  return <Film />;
}
