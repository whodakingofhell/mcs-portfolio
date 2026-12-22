import { Opening } from "@/components/opening/Opening";
import { Shot } from "@/components/shot/Shot";
import { shots } from "@/content/opening";
import { Hello } from "@/components/home/Hello";
import { Work } from "@/components/home/Work";
import { About } from "@/components/home/About";
import { Offers } from "@/components/home/Offers";
import { Services } from "@/components/home/Services";
import { Faq } from "@/components/home/Faq";
import { Ring } from "@/components/home/Ring";
import { Finale } from "@/components/home/Finale";
import { HomeMotion } from "@/components/home/HomeMotion";
import { Titles } from "@/components/home/Titles";
import "@/components/home/home.css";

/** The opening, the introduction, the project shots, then the work. The backdrop is shared: white, night, galaxy, white again. */
export default function HomePage() {
  return (
    <>
      <Opening />
      <Hello />
      {shots.map((s) => <Shot key={s.id} shot={s} />)}
      <div className="op-after home">
        <div className="home-back" aria-hidden="true">
          <i className="hb-white" />
          <i className="hb-night" />
          <i className="hb-flare" />
        </div>
        <Work />
        <About />
        <Offers />
        <Services />
        <Faq />
        <Ring />
        <Finale />
        <HomeMotion />
        <Titles />
      </div>
    </>
  );
}
