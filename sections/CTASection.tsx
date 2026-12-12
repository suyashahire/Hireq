'use client';

import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import SectionContainer from '@/components/landing/SectionContainer';

export default function CTASection() {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: '160px 0px' });

    return (
        <section className="py-12 md:py-14 relative bg-white overflow-hidden">
            <SectionContainer>
                <div ref={ref} className="relative max-w-5xl lg:max-w-6xl mx-auto">
                    {/* Ambient Glow */}
                    <div className="absolute -inset-3 bg-gradient-to-r from-[#A5BBFC]/20 via-[#3559E0]/15 to-[#A5BBFC]/20 rounded-[40px] blur-2xl pointer-events-none" />

                    {/* Sarvam Cosmic Indigo Banner Chassis */}
                    <motion.div
                        initial={{ opacity: 0.98, y: 14 }}
                        animate={isInView ? { opacity: 1, y: 0 } : {}}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="relative rounded-[28px] sm:rounded-[36px] sarvam-double-frame sarvam-cosmic-banner py-12 md:py-14 px-8 sm:px-14 md:px-16 text-center text-white overflow-hidden"
                    >
                        {/* Film grain noise texture */}
                        <div
                            className="absolute inset-0 pointer-events-none opacity-20"
                            style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
                            }}
                        />

                        {/* Geometric Vector Mandala Motif */}
                        <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[800px] h-[400px] pointer-events-none opacity-15">
                            <svg viewBox="0 0 400 200" fill="none" className="w-full h-full text-[#A5BBFC]">
                                <circle cx="200" cy="100" r="160" stroke="currentColor" strokeWidth="0.8" />
                                <circle cx="200" cy="100" r="120" stroke="currentColor" strokeWidth="0.8" strokeDasharray="4 4" />
                                <circle cx="200" cy="100" r="80" stroke="currentColor" strokeWidth="0.8" />
                                <circle cx="200" cy="100" r="40" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 2" />
                            </svg>
                        </div>

                        {/* Top Pill Badge (Dual Recruiter & Seeker Coverage) */}
                        <motion.div
                            initial={{ opacity: 0.96, y: 8 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.25 }}
                            className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-medium text-[#A5BBFC] bg-white/10 border border-white/15 backdrop-blur-md mb-4"
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#A5BBFC] animate-pulse" />
                            <span>Recruiter & Job Seeker Live Sandboxes</span>
                        </motion.div>

                        {/* Headline in Editorial Serif */}
                        <motion.h2
                            initial={{ opacity: 0.96, y: 10 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.25 }}
                            className="font-editorial-serif text-[28px] sm:text-[36px] md:text-[42px] font-normal text-white tracking-tight leading-[1.12] mb-3 max-w-2xl mx-auto"
                        >
                            Build the future of hiring
                            <br />
                            with HireQ.
                        </motion.h2>

                        {/* Subtitle */}
                        <motion.p
                            initial={{ opacity: 0.96, y: 8 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.25 }}
                            className="text-[14px] sm:text-[15px] text-[#A5BBFC]/85 max-w-xl mx-auto mb-7 leading-relaxed font-normal"
                        >
                            Transform your hiring pipeline with autonomous AI screening in minutes. Pre-configured sandboxes for both hiring teams and job seekers with zero complex setup.
                        </motion.p>

                        {/* Dual Sarvam Action Buttons */}
                        <motion.div
                            initial={{ opacity: 0.96, y: 8 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.25 }}
                            className="flex flex-col sm:flex-row items-center justify-center gap-3 relative z-10"
                        >
                            <Link
                                href="/login"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-[14px] font-medium text-[#18181B] bg-white hover:bg-gray-100 rounded-full transition-all shadow-md shadow-black/20 active:scale-[0.98]"
                            >
                                <span>Recruiter Workspace</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>

                            <Link
                                href="/candidate/login"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-[14px] font-medium text-white hover:text-white bg-white/10 hover:bg-white/15 border border-white/20 backdrop-blur-md rounded-full transition-all active:scale-[0.98]"
                            >
                                <span>Job Seeker Portal</span>
                            </Link>
                        </motion.div>

                        {/* Enterprise Friction-Killer Assurances */}
                        <motion.div
                            initial={{ opacity: 0.96, y: 8 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.25 }}
                            className="mt-7 pt-5 border-t border-white/10 flex flex-wrap items-center justify-center gap-y-2 gap-x-6 text-[11px] sm:text-[12px] text-[#A5BBFC]/80 relative z-10 max-w-3xl mx-auto"
                        >
                            <div className="flex items-center gap-1.5">
                                <Check className="w-3 h-3 text-[#34D399]" />
                                <span>Pre-loaded candidate cohorts</span>
                            </div>
                            <span className="hidden sm:inline text-white/20">•</span>
                            <div className="flex items-center gap-1.5">
                                <Check className="w-3 h-3 text-[#34D399]" />
                                <span>Zero ATS lock-in (Greenhouse & Lever sync)</span>
                            </div>
                            <span className="hidden sm:inline text-white/20">•</span>
                            <div className="flex items-center gap-1.5">
                                <Check className="w-3 h-3 text-[#34D399]" />
                                <span>Isolated sandbox VPC (Zero data retention)</span>
                            </div>
                        </motion.div>

                    </motion.div>
                </div>
            </SectionContainer>
        </section>
    );
}