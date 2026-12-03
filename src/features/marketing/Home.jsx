import CallToActionSection from './components/CallToActionSection';
import FeatureHighlights from './components/FeatureHighlights';
import HeroSection from './components/HeroSection';
import HowItWorks from './components/HowItWorks';
import TemplateShowcase from './components/TemplateShowcase';

export default function Home() {
  return (
    <main>
      <HeroSection />
      <TemplateShowcase />
      <HowItWorks />
      <FeatureHighlights />
      <CallToActionSection />
    </main>
  );
}
