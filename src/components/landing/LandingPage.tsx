import React from 'react';
import { useLenis } from '../../hooks/useLenis';
import { Architecture } from './Architecture';
import { Capabilities } from './Capabilities';
import { FinalCta } from './FinalCta';
import { Footer } from './Footer';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import { Languages } from './Languages';
import { Navbar } from './Navbar';
import { Problem } from './Problem';
import { RoiCalculator } from './RoiCalculator';
import { Trust } from './Trust';

export interface LandingPageProps {
  onOpenDemo: () => void;
}

export function LandingPage({ onOpenDemo }: LandingPageProps) {
  useLenis(true);

  return (
    <div className="min-h-screen bg-[#05070D] text-[#F4F6FB]">
      <Navbar onOpenDemo={onOpenDemo} />
      <main>
        <Hero onOpenDemo={onOpenDemo} />
        <Problem />
        <HowItWorks />
        <Capabilities />
        <Languages />
        <RoiCalculator />
        <Architecture />
        <Trust />
        <FinalCta onOpenDemo={onOpenDemo} />
      </main>
      <Footer onOpenDemo={onOpenDemo} />
    </div>
  );
}

export default LandingPage;
