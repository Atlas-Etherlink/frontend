import { HeroSection } from "@/components/hero/HeroSection";
import { MarketsExplorer } from "@/features/markets/MarketsExplorer";

export default function Home() {
  return (
    <div className="space-y-8">
      <HeroSection />
      <MarketsExplorer />
    </div>
  );
}
