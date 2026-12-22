import { Opening } from "@/components/opening/Opening";
import { Shot } from "@/components/shot/Shot";
import { closing, shots } from "@/content/opening";
import { Hello } from "@/components/home/Hello";
import { Work } from "@/components/home/Work";
import { About } from "@/components/home/About";
import { Offers } from "@/components/home/Offers";
import { Services } from "@/components/home/Services";
import { Faq } from "@/components/home/Faq";
import { Ring } from "@/components/home/Ring";
import { End } from "@/components/home/End";
import { Finale } from "@/components/home/Finale";
import { HomeMotion } from "@/components/home/HomeMotion";
import { Titles } from "@/components/home/Titles";
import "@/components/home/home.css";

/** The opening, the introduction, the project shots, then the work. Everything stands on one black sheet that opens onto the galaxy. */
export default function HomePage() {
  return (
    <>
      <Opening />
      <Hello />
      {shots.map((s) => <Shot key={s.id} shot={s} />)}
      <div className="op-after home">
        <div className="home-back" aria-hidden="true" />
        <Work />
        <About />
        <Offers />
        <Services />
        <Faq />
        <Ring />
        <Shot shot={closing} />
        <Finale />
        <End />
        <HomeMotion />
        <Titles />
      </div>
    </>
  );
}
