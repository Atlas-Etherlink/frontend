import { HeroSection } from "@/components/hero/HeroSection";
import { VaultsExplorer } from "@/features/vaults";

export default function Home() {
  return (
    <div className="space-y-8">
      <HeroSection />
      <VaultsExplorer />
    </div>
  );
}
