"use client";

import { useEffect } from "react";
import { registerSW } from "@/lib/registerSW";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import Features from "@/components/Features";
import VoiceDemo from "@/components/VoiceDemo";
import HowItWorks from "@/components/HowItWorks";
import PWASection from "@/components/PWASection";
import CTA from "@/components/CTA";
import Footer from "@/components/Footer";

export default function Home() {
  useEffect(() => {
    registerSW();
  }, []);

  return (
    <main className="bg-paper text-ink-900">
      <Navbar />
      <Hero />
      <Marquee />
      <Features />
      <VoiceDemo />
      <HowItWorks />
      <PWASection />
      <CTA />
      <Footer />
    </main>
  );
}
