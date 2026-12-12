'use client';

import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { Check, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import SectionContainer from '@/components/landing/SectionContainer';

export default function PortalsSection() {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: '160px 0px' });

    return (
        <section id="portals" className="py-12 md:py-16 relative bg-[#F8F9FD] border-y border-[#EEF2F6] overflow-hidden scroll-mt-24">
            <SectionContainer>
                <div ref={ref}>

                    {/* Section Header */}
                    <div className="text-center max-w-3xl mx-auto mb-8 md:mb-10">
                        <motion.h2
                            initial={{ opacity: 0.96, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28 }}
                            className="font-editorial-serif text-[34px] sm:text-[44px] md:text-[52px] font-normal text-[#18181B] tracking-tight mb-4 leading-[1.08]"
                        >
                            Two unified portals.
                            <br className="hidden sm:inline" />
                            One intelligent pipeline.
                        </motion.h2>

                        <motion.p
                            initial={{ opacity: 0.96, y: 10 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28 }}
                            className="text-[15px] sm:text-[17px] text-[#71717A] leading-relaxed max-w-2xl mx-auto"
                        >
                            Purpose-built workspaces for hiring teams and candidates. Calibrated, frictionless, and connected from day one.
                        </motion.p>
                    </div>

                    {/* 2-Card Grid (Matching Sarvam Out-of-the-Box Architectural Layout) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-6xl mx-auto">

                        {/* Left Card: Recruiter Workspace */}
                        <motion.div
                            initial={{ opacity: 0.98, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28 }}
                            className="relative rounded-[24px] sm:rounded-[28px] bg-white border border-[#E5E7EB] hover:border-[#D5E2FF] p-8 sm:p-10 flex flex-col justify-between shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_36px_-8px_rgba(53,89,224,0.08)] transition-all duration-300"
                        >
                            <div>
                                <span className="inline-block text-[11px] font-mono uppercase tracking-[0.16em] text-[#3559E0] bg-[#EFF4FF] border border-[#D5E2FF] px-3 py-1 rounded-full mb-5 font-medium">
                                    For Hiring Teams
                                </span>

                                <h3 className="text-[22px] sm:text-[24px] font-semibold text-[#18181B] tracking-tight mb-3">
                                    Autonomous Talent Orchestration
                                </h3>

                                <p className="text-[14px] sm:text-[15px] text-[#71717A] leading-relaxed mb-8">
                                    End-to-end recruiter cockpit designed to turn thousands of unstructured applications into calibrated, audit-ready talent cohorts with zero manual data entry.
                                </p>

                                <ul className="space-y-4">
                                    {[
                                        'Automated resume ingestion & 40+ industrial entity extraction',
                                        'Sentence-BERT contextual semantic matching beyond keywords',
                                        'Whisper acoustic interview transcription & tone intelligence',
                                        'Calibrated cohort ranking with explainable scoring telemetry',
                                    ].map((feature, i) => (
                                        <li key={i} className="flex items-start gap-3 text-[14px] text-[#3F3F46] leading-snug">
                                            <div className="w-4 h-4 rounded-full bg-[#3559E0] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-2xs">
                                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                                            </div>
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="mt-9 pt-6 border-t border-[#F1F3F5] flex flex-wrap items-center justify-between gap-3">
                                <Link
                                    href="/login"
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-[13.5px] font-medium text-white bg-[#18181B] hover:bg-[#3559E0] transition-colors shadow-sm active:scale-[0.98] whitespace-nowrap"
                                >
                                    <span>Recruiter Workspace</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                                <span className="text-[12px] text-[#71717A] font-mono whitespace-nowrap">
                                    Live Sandbox
                                </span>
                            </div>
                        </motion.div>

                        {/* Right Card: Job Seeker Portal */}
                        <motion.div
                            initial={{ opacity: 0.98, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28, delay: 0.03 }}
                            className="relative rounded-[24px] sm:rounded-[28px] bg-white border border-[#E5E7EB] hover:border-[#D5E2FF] p-8 sm:p-10 flex flex-col justify-between shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_36px_-8px_rgba(53,89,224,0.08)] transition-all duration-300"
                        >
                            <div>
                                <span className="inline-block text-[11px] font-mono uppercase tracking-[0.16em] text-[#3559E0] bg-[#EFF4FF] border border-[#D5E2FF] px-3 py-1 rounded-full mb-5 font-medium">
                                    For Candidates &amp; Applicants
                                </span>

                                <h3 className="text-[22px] sm:text-[24px] font-semibold text-[#18181B] tracking-tight mb-3">
                                    Transparent Candidate Experience
                                </h3>

                                <p className="text-[14px] sm:text-[15px] text-[#71717A] leading-relaxed mb-8">
                                    A respectful, frictionless application environment where your skills and experience are evaluated on genuine competence, not ATS keyword optimization.
                                </p>

                                <ul className="space-y-4">
                                    {[
                                        'Real-time CV parsing & skill normalization preview',
                                        'Transparent role alignment & calibrated skill-gap feedback',
                                        'Zero-install in-browser audio & video interview environment',
                                        'Live application status tracking with instant feedback loops',
                                    ].map((feature, i) => (
                                        <li key={i} className="flex items-start gap-3 text-[14px] text-[#3F3F46] leading-snug">
                                            <div className="w-4 h-4 rounded-full bg-[#3559E0] flex items-center justify-center text-white shrink-0 mt-0.5 shadow-2xs">
                                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                                            </div>
                                            <span>{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="mt-9 pt-6 border-t border-[#F1F3F5] flex flex-wrap items-center justify-between gap-3">
                                <Link
                                    href="/candidate/login"
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-[13.5px] font-medium text-[#18181B] bg-white border border-[#E5E7EB] hover:border-[#3559E0] hover:text-[#3559E0] transition-all shadow-xs active:scale-[0.98] whitespace-nowrap"
                                >
                                    <span>Job Seeker Portal</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                                <span className="text-[12px] text-[#71717A] font-mono whitespace-nowrap">
                                    Open Access
                                </span>
                            </div>
                        </motion.div>

                    </div>

                </div>
            </SectionContainer>
        </section>
    );
}
