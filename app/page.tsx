import { Orrery } from "@/components/orrery/Orrery";
import { Shot } from "@/components/shot/Shot";
import { closing } from "@/content/opening";
import { Hello } from "@/components/home/Hello";
import { About } from "@/components/home/About";
import { Offers } from "@/components/home/Offers";
import { Services } from "@/components/home/Services";
import { Faq } from "@/components/home/Faq";
import { Ring } from "@/components/home/Ring";
import { Finale } from "@/components/home/Finale";
import { HomeMotion } from "@/components/home/HomeMotion";
import { Titles } from "@/components/home/Titles";
import "@/components/home/home.css";

/** The opening with one planet for each project, the introduction, then the rest. Everything stands on one black sheet that opens onto the galaxy. */
export default function HomePage() {
  return (
    <>
      <Orrery />
      <Hello />
      <div className="op-after home">
        <div className="home-back" aria-hidden="true" />
        <About />
        <Offers />
        <Services />
        <Faq />
        <Ring />
        <Shot shot={closing} />
        <Finale />
        <HomeMotion />
        <Titles />
      </div>
    </>
  );
}
