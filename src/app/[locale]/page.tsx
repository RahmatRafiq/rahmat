import { setRequestLocale } from 'next-intl/server';
import Hero from "../../components/sections/Hero";
import Experience from "../../components/sections/Experience";
import Projects from "../../components/sections/Projects";
import Skills from "../../components/sections/Skills";
import Architecture from "../../components/sections/Architecture";
import Stats from "../../components/sections/Stats";
import Contact from "../../components/sections/Contact";
import World from "../../components/world/World";

// Sections render at their real height (no viewport-lazy placeholders), so
// anchor jumps and the particle morph both measure stable section tops.
// Each section root carries data-world-section for the morph.
export default async function Home({
  params
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="flex flex-col">
      <World />
      <Hero />
      <Experience />
      <Projects />
      <Skills />
      <Architecture />
      <Stats />
      <Contact />
    </div>
  );
}
