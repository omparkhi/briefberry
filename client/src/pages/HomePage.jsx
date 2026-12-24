import HeroBackdrop from "../components/home/HeroBackdrop.jsx";
import { Navbar } from "../components/layout/Navbar.jsx";
import { HeroSection } from "../components/home/HeroSection.jsx";

export function HomePage({ onNavigate }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background font-body text-primary">
      <HeroBackdrop />
      <Navbar onNavigate={onNavigate} />
      <HeroSection />
    </main>
  );
}

export default HomePage;
