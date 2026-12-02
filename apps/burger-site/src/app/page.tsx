import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { MenuPreview } from "@/components/MenuPreview";
import { Showcase } from "@/components/Showcase";
import { StoryBand } from "@/components/StoryBand";
import { Visit } from "@/components/Visit";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Showcase />
      <MenuPreview />
      <StoryBand />
      <Visit />
      <Footer />
    </>
  );
}
