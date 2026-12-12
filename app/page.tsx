'use client';

import AnnouncementBar from '@/components/landing/AnnouncementBar';
import LandingNavbar from '@/components/landing/LandingNavbar';
import HeroSection from '@/sections/HeroSection';
import AIIntroSection from '@/sections/AIIntroSection';
import CandidateSection from '@/sections/CandidateSection';
import ModelShowcaseSection from '@/sections/ModelShowcaseSection';
import PortalsSection from '@/sections/PortalsSection';
import CTASection from '@/sections/CTASection';
import FooterSection from '@/sections/FooterSection';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#18181B] [color-scheme:light] selection:bg-[#EFF4FF] selection:text-[#3559E0]">
      <AnnouncementBar />
      <LandingNavbar />
      <HeroSection />
      <AIIntroSection />
      <CandidateSection />
      <ModelShowcaseSection />
      <PortalsSection />
      <CTASection />
      <FooterSection />
    </div>
  );
}