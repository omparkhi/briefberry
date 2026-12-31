import HeroBackdrop from "../components/home/HeroBackdrop.jsx";
import { Navbar } from "../components/layout/Navbar.jsx";
import { HeroSection } from "../components/home/HeroSection.jsx";
import { ProductVideoSection } from "../components/home/ProductVideoSection.jsx";
import { GlobalDiscoverySection } from "../components/home/GlobalDiscoverySection.jsx";

export function HomePage({ onNavigate }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background font-body text-primary">
      <HeroBackdrop />
      <Navbar onNavigate={onNavigate} />
      <HeroSection />
      <ProductVideoSection />
      <GlobalDiscoverySection />
    </main>
  );
}

export default HomePage;
