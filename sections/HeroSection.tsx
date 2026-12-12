'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, Sparkles } from 'lucide-react';
import Link from 'next/link';
import MagneticButton from '@/components/landing/MagneticButton';
import HeroHorizonFrame from '@/components/landing/HeroHorizonFrame';

const audienceItems = [
    'Freelancers',
    'Startups',
    'HR Teams',
    'Technical Recruiters',
    'Agencies',
    'Enterprise Platforms',
    'Hiring Leads',
    'Growth Companies',
];

export default function HeroSection() {
    const heroRef = useRef(null);
    const { scrollYProgress } = useScroll({
        target: heroRef,
        offset: ['start start', 'end start'],
    });
    const bgY = useTransform(scrollYProgress, [0, 1], [0, -60]);

    return (
        <section
            ref={heroRef}
            className="relative flex flex-col items-center justify-start overflow-hidden pt-8 sm:pt-12 pb-8 sm:pb-10 bg-white"
        >
            {/* Sarvam.ai Signature Ambient Periwinkle Radial Halo */}
            <motion.div
                className="absolute inset-0 pointer-events-none sarvam-radial-halo"
                style={{ y: bgY }}
            />

            {/* Subtle paper grain texture */}
            <div
                className="absolute inset-0 pointer-events-none opacity-[0.025]"
                style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
                }}
            />

            <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 text-center w-full">
                
                {/* Cultural / Geometric Motif Flourish */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="flex justify-center mb-4 sm:mb-5"
                >
                    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" className="text-[#3559E0]">
                        <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
                        <circle cx="20" cy="20" r="10" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
                        <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="1" opacity="0.3" />
                        <circle cx="20" cy="20" r="3" fill="currentColor" />
                    </svg>
                </motion.div>

                {/* Eyebrow Badge Flanked by Twin Hairline Gradient Dividers */}
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="flex items-center justify-center gap-3 max-w-xl mx-auto mb-4 sm:mb-5"
                >
                    <div className="hidden sm:block flex-1 sarvam-hairline-rule" />
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[12px] sm:text-[13px] font-medium text-[#192468] bg-[#EFF4FF] border border-[#D5E2FF]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3559E0] animate-pulse" />
                        <span>Autonomous AI Platform for Modern Hiring</span>
                    </div>
                    <div className="hidden sm:block flex-1 sarvam-hairline-rule" />
                </motion.div>

                {/* Headline — Sarvam High-Contrast Editorial Serif */}
                <motion.h1
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.05 }}
                    className="font-editorial-serif text-[38px] sm:text-[58px] md:text-[72px] lg:text-[80px] font-normal tracking-tight text-[#18181B] leading-[1.05] mb-4 sm:mb-5 max-w-4xl mx-auto"
                >
                    AI for modern hiring,
                    <br />
                    <span className="italic font-normal text-[#18181B]">built on sovereign precision.</span>
                </motion.h1>

                {/* Subtext — Crisp, Confident, Human */}
                <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.1 }}
                    className="text-[15.5px] sm:text-[18px] text-[#52525B] max-w-2xl mx-auto leading-relaxed mb-6 sm:mb-7 font-normal"
                >
                    Transform unstructured candidate resumes and interview recordings into structured, verified talent profiles. Deterministic, private, and unbiased.
                </motion.p>

                {/* Sarvam Action Buttons (Solid Obsidian Black + Pure White Outline) */}
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.15 }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-10 sm:mb-12"
                >
                    <MagneticButton>
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-2 px-8 py-3.5 text-[15px] font-medium text-white bg-[#18181B] hover:bg-[#27272A] rounded-full transition-all shadow-sm hover:shadow active:scale-[0.98] whitespace-nowrap"
                        >
                            <span>Experience HireQ</span>
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </MagneticButton>

                    <MagneticButton>
                        <Link
                            href="/candidate/login"
                            className="inline-flex items-center gap-2 px-8 py-3.5 text-[15px] font-medium text-[#18181B] bg-white hover:bg-[#F8F9FD] border border-[#E5E7EB] hover:border-[#D5E2FF] rounded-full transition-all active:scale-[0.98] whitespace-nowrap"
                        >
                            <span>Candidate Portal</span>
                            <ArrowRight className="h-4 w-4 text-[#71717A]" />
                        </Link>
                    </MagneticButton>
                </motion.div>

                {/* Hero Horizon Frame Mockup */}
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.65, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="relative max-w-5xl mx-auto mb-8 sm:mb-10"
                >
                    <div className="sarvam-card sarvam-double-frame p-2 sm:p-3 overflow-hidden bg-white">
                        <HeroHorizonFrame />
                    </div>
                </motion.div>

                {/* Minimalist Trust Baseline Divider & Infinite Marquee */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.25 }}
                    className="relative z-10 w-full mt-4 sm:mt-6 pb-2 overflow-hidden max-w-5xl mx-auto"
                >
                    <div className="mx-auto mb-4 h-px w-[260px] md:w-[420px]" style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(156,163,175,0.25) 50%, transparent 100%)' }} />

                    <p className="text-center text-[11px] font-semibold tracking-[0.2em] uppercase text-[#71717A] mb-3.5">
                        Trusted by
                    </p>

                    {/* Smooth Infinite Horizontal Text Marquee */}
                    <div
                        className="relative w-full max-w-4xl mx-auto overflow-hidden py-1"
                        style={{
                            WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 8%, black 92%, transparent 100%)',
                            maskImage: 'linear-gradient(90deg, transparent 0%, black 8%, black 92%, transparent 100%)',
                        }}
                    >
                        <motion.div
                            className="flex items-center gap-6 whitespace-nowrap will-change-transform"
                            animate={{ x: ['0%', '-50%'] }}
                            transition={{
                                duration: 25,
                                repeat: Infinity,
                                ease: 'linear',
                            }}
                        >
                            {/* Sequence repeated for seamless looping */}
                            <div className="flex items-center gap-6 shrink-0">
                                {audienceItems.map((item) => (
                                    <div key={item} className="flex items-center gap-6">
                                        <span className="text-[13px] md:text-[14px] font-medium text-[#52525B] hover:text-[#18181B] transition-colors cursor-default">
                                            {item}
                                        </span>
                                        <span className="text-[#A5BBFC] select-none text-[13px]">·</span>
                                    </div>
                                ))}
                            </div>
                            <div className="flex items-center gap-6 shrink-0">
                                {audienceItems.map((item, idx) => (
                                    <div key={`repeat-${idx}`} className="flex items-center gap-6">
                                        <span className="text-[13px] md:text-[14px] font-medium text-[#52525B] hover:text-[#18181B] transition-colors cursor-default">
                                            {item}
                                        </span>
                                        <span className="text-[#A5BBFC] select-none text-[13px]">·</span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                </motion.div>

            </div>
        </section>
    );
}