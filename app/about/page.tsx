import { About } from "@/components/home/About";
import { Offers } from "@/components/home/Offers";
import { Services } from "@/components/home/Services";
import { Faq } from "@/components/home/Faq";
import { Ring } from "@/components/home/Ring";
import { HomeMotion } from "@/components/home/HomeMotion";
import { Titles } from "@/components/home/Titles.tsx";
import { Sky } from "@/components/sky/Sky";
import { aboutPage } from "@/content/home";
import { pageMeta } from "@/lib/seo";
import "@/components/home/home.css";

export const metadata = pageMeta("/about", aboutPage.title, aboutPage.description);

/** The longer read for people who want more than the two minutes on the home page. */
export default function AboutPage() {
  return (
    <div className="home about-page">
      <h1 className="sr-only">About Chester Santos</h1>
      <Sky kind="river" whole />
      <About />
      <Offers />
      <Services />
      <Faq />
      <Ring />
      <HomeMotion />
      <Titles />
    </div>
  );
}
