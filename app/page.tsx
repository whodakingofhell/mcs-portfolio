import { Orrery } from "@/components/orrery/Orrery";
import { Hello } from "@/components/home/Hello";
import { Finale } from "@/components/home/Finale";
import { Morning } from "@/components/morning/Morning";
import { HomeMotion } from "@/components/home/HomeMotion";
import { Titles } from "@/components/home/Titles.tsx";
import "@/components/home/home.css";

/** Four beats, two minutes: the galaxy with one planet for each project, who built it, the letter, the sunrise. Everything else is on /about. */
export default function HomePage() {
  return (
    <>
      <Orrery />
      <Hello />
      <div className="op-after home">
        <div className="home-back" aria-hidden="true" />
        <Finale />
        <Morning />
        <HomeMotion />
        <Titles />
      </div>
    </>
  );
}
