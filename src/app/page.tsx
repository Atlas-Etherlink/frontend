import { HeroSection } from "@/components/hero/HeroSection";
import { HomeVaults } from "@/components/network/HomeVaults";

export default function Home() {
  return (
    <div className="space-y-8">
      <HeroSection />
      <HomeVaults />
    </div>
  );
}
