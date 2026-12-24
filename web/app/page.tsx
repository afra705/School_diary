import { AboutSection } from "@/components/landing/AboutSection";
import { CtaBanner } from "@/components/landing/CtaBanner";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { RolesSection } from "@/components/landing/RolesSection";
import { Footer } from "@/components/shared/Footer";
import { Navbar } from "@/components/shared/Navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFBEB]">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <RolesSection />
        <FeaturesSection />
        <HowItWorksSection />
        <AboutSection />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
