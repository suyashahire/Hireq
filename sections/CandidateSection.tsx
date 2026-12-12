'use client';

import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { ArrowRight, FileText, CheckCircle2, Clock, Bell, MessageSquare, Calendar, Shield, Sparkles } from 'lucide-react';
import Link from 'next/link';
import SectionContainer from '@/components/landing/SectionContainer';

export default function CandidateSection() {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: '160px 0px' });

    return (
        <section id="candidates" className="py-12 md:py-16 relative bg-white overflow-hidden scroll-mt-24">
            <SectionContainer>
                <div ref={ref}>
                    
                    {/* Centered Heading */}
                    <div className="text-center max-w-3xl mx-auto mb-8 md:mb-10">
                        <motion.h2
                            initial={{ opacity: 0.96, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28 }}
                            className="font-editorial-serif text-[34px] sm:text-[44px] md:text-[52px] font-normal text-[#18181B] tracking-tight mb-4 leading-[1.08]"
                        >
                            A Candidate Experience Built on Transparency
                        </motion.h2>

                        <motion.p
                            initial={{ opacity: 0.96, y: 10 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28 }}
                            className="text-[16px] md:text-[18px] text-[#52525B] leading-relaxed max-w-2xl mx-auto"
                        >
                            Empowering applicants with instant resume feedback, real-time stage tracking, and sovereign control over their career credentials.
                        </motion.p>
                    </div>

                    {/* 3 Columns Grid (Matching Sarvam's Exact Layout from Screenshot) */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto mb-10 md:mb-12">
                        
                        {/* CARD 1: Instant Resume Health & Feedback (Refined Glass Studio Viewport) */}
                        <motion.div
                            initial={{ opacity: 0.98, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28 }}
                            className="flex flex-col justify-between h-full"
                        >
                            <div>
                                {/* Top Visual Banner: Luminous Periwinkle Glass Document Viewport */}
                                <div
                                    className="relative w-full aspect-[16/9] rounded-[22px] overflow-hidden mb-6 p-4 sm:p-5 flex flex-col items-center justify-center border border-[#E0E7FF] select-none shadow-[0_2px_12px_-4px_rgba(53,89,224,0.06)]"
                                    style={{
                                        background: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 45%, #EDE9FE 100%)',
                                    }}
                                >
                                    {/* Specular Ambient White Halo Bloom */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background: 'radial-gradient(ellipse 70% 60% at 50% 35%, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0) 70%)',
                                        }}
                                    />

                                    {/* Precision Architectural Vector Lines */}
                                    <svg className="absolute inset-0 w-full h-full text-[#3559E0]/15 pointer-events-none" viewBox="0 0 400 225" fill="none">
                                        <circle cx="200" cy="112" r="130" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
                                        <circle cx="200" cy="112" r="95" stroke="currentColor" strokeWidth="0.75" />
                                        <path d="M200 15v195M60 112h280" stroke="currentColor" strokeWidth="0.5" opacity="0.4" />
                                    </svg>

                                    {/* Centered Floating Glass Document Chassis */}
                                    <div className="relative z-10 w-full max-w-[270px] rounded-2xl bg-white/85 backdrop-blur-md border border-white/95 p-3.5 shadow-[0_12px_32px_-8px_rgba(53,89,224,0.12),inset_0_1px_1px_rgba(255,255,255,0.95)]">
                                        {/* Top File Meta */}
                                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E2E8F0]/70">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-lg bg-[#3559E0]/10 border border-[#3559E0]/20 flex items-center justify-center text-[#3559E0]">
                                                    <FileText className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[11px] font-mono font-medium text-[#1E293B]">cv_parsed.pdf</span>
                                            </div>
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EFF4FF] text-[#3559E0] border border-[#D5E2FF]">
                                                <span className="w-1.5 h-1.5 rounded-full bg-[#3559E0] animate-pulse" />
                                                98% Fit
                                            </span>
                                        </div>

                                        {/* Skill Pills */}
                                        <div className="flex items-center justify-between gap-1.5">
                                            <span className="px-2 py-0.5 rounded-md bg-white border border-[#E2E8F0] text-[10px] font-medium text-[#475569] shadow-2xs">
                                                FastAPI
                                            </span>
                                            <span className="px-2 py-0.5 rounded-md bg-white border border-[#E2E8F0] text-[10px] font-medium text-[#475569] shadow-2xs">
                                                Distributed
                                            </span>
                                            <span className="px-2 py-0.5 rounded-md bg-[#EFF4FF] border border-[#D5E2FF] text-[10px] font-semibold text-[#3559E0]">
                                                +40 Skills ✓
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Title & Subtitle */}
                                <h3 className="text-[19px] font-semibold text-[#18181B] tracking-tight mb-2">
                                    Instant Resume Health &amp; Feedback
                                </h3>
                                <p className="text-[14px] text-[#52525B] leading-relaxed mb-6 font-normal">
                                    Upload your CV once and immediately see what the AI extracts. Review your parsed skills, timeline accuracy, and formatting health before submitting.
                                </p>
                            </div>

                            {/* Hairline Sub-Items List with Trailing Arrows */}
                            <div className="border-t border-[#E5E7EB]">
                                {[
                                    { label: 'Deterministic Skills Parsing', icon: FileText },
                                    { label: 'Timeline & Experience Normalization', icon: Clock },
                                    { label: 'Formatting & Readability Score', icon: Sparkles },
                                    { label: 'Actionable Profile Optimization', icon: CheckCircle2 },
                                ].map((item) => (
                                    <Link
                                        key={item.label}
                                        href="/candidate/login"
                                        className="group py-3.5 border-b border-[#E5E7EB] flex items-center justify-between text-[14px] font-medium text-[#18181B] hover:text-[#3559E0] transition-colors"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <item.icon className="w-4 h-4 text-[#71717A] group-hover:text-[#3559E0] transition-colors" />
                                            <span>{item.label}</span>
                                        </div>
                                        <ArrowRight className="w-3.5 h-3.5 text-[#71717A] group-hover:text-[#3559E0] group-hover:translate-x-1 transition-all" />
                                    </Link>
                                ))}
                            </div>
                        </motion.div>

                        {/* CARD 2: Live Application Stepper (Refined Glass Studio Viewport) */}
                        <motion.div
                            initial={{ opacity: 0.98, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28, delay: 0.03 }}
                            className="flex flex-col justify-between h-full"
                        >
                            <div>
                                {/* Top Visual Banner: Luminous Apricot Glass Stepper Viewport */}
                                <div
                                    className="relative w-full aspect-[16/9] rounded-[22px] overflow-hidden mb-6 p-4 sm:p-5 flex flex-col items-center justify-center border border-[#FDE6D2] select-none shadow-[0_2px_12px_-4px_rgba(234,88,12,0.06)]"
                                    style={{
                                        background: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 45%, #FEF3C7 100%)',
                                    }}
                                >
                                    {/* Specular Ambient Warm Halo Bloom */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background: 'radial-gradient(ellipse 70% 60% at 50% 35%, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0) 70%)',
                                        }}
                                    />

                                    {/* Precision Architectural Vector Lines */}
                                    <svg className="absolute inset-0 w-full h-full text-[#EA580C]/15 pointer-events-none" viewBox="0 0 400 225" fill="none">
                                        <circle cx="200" cy="112" r="125" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
                                        <circle cx="200" cy="112" r="85" stroke="currentColor" strokeWidth="0.75" />
                                        <path d="M200 15v195M60 112h280" stroke="currentColor" strokeWidth="0.5" opacity="0.4" />
                                    </svg>

                                    {/* Centered Floating Glass Stepper Capsule */}
                                    <div className="relative z-10 w-full max-w-[270px] rounded-2xl bg-white/85 backdrop-blur-md border border-white/95 p-3.5 shadow-[0_12px_32px_-8px_rgba(234,88,12,0.12),inset_0_1px_1px_rgba(255,255,255,0.95)]">
                                        {/* Top Status Strip */}
                                        <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#FED7AA]/50">
                                            <div className="flex items-center gap-1.5">
                                                <span className="w-2 h-2 rounded-full bg-[#EA580C]" />
                                                <span className="text-[11px] font-semibold text-[#18181B]">Stage Tracker</span>
                                            </div>
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFF7ED] text-[#C2410C] border border-[#FFEDD5]">
                                                <Clock className="w-3 h-3 text-[#EA580C]" />
                                                Live: 2m ago
                                            </span>
                                        </div>

                                        {/* 4-Node Stepper Track */}
                                        <div className="relative flex items-center justify-between px-1">
                                            <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-[2px] bg-[#FED7AA]/60 z-0">
                                                <div className="h-full w-2/3 bg-[#18181B]" />
                                            </div>

                                            <div className="relative z-10 flex flex-col items-center gap-1">
                                                <div className="w-5 h-5 rounded-full bg-[#18181B] text-white flex items-center justify-center text-[10px] shadow-xs">
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[9px] font-medium text-[#71717A]">Sent</span>
                                            </div>

                                            <div className="relative z-10 flex flex-col items-center gap-1">
                                                <div className="w-5 h-5 rounded-full bg-[#18181B] text-white flex items-center justify-center text-[10px] shadow-xs">
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[9px] font-medium text-[#71717A]">Passed</span>
                                            </div>

                                            <div className="relative z-10 flex flex-col items-center gap-1">
                                                <div className="w-5 h-5 rounded-full bg-[#3559E0] text-white flex items-center justify-center text-[10px] ring-4 ring-[#D5E2FF] shadow-xs">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                                </div>
                                                <span className="text-[9px] font-bold text-[#18181B]">Shortlist</span>
                                            </div>

                                            <div className="relative z-10 flex flex-col items-center gap-1">
                                                <div className="w-5 h-5 rounded-full bg-white border border-[#FED7AA] text-[#A1A1AA] flex items-center justify-center text-[10px]">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#FED7AA]" />
                                                </div>
                                                <span className="text-[9px] font-medium text-[#A1A1AA]">Panel</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Title & Subtitle */}
                                <h3 className="text-[19px] font-semibold text-[#18181B] tracking-tight mb-2">
                                    Live Application Stepper (Zero Ghosting)
                                </h3>
                                <p className="text-[14px] text-[#52525B] leading-relaxed mb-6 font-normal">
                                    No more black holes or silent rejection emails. Get real-time milestone notifications as your profile is screened, evaluated, and shortlisted.
                                </p>
                            </div>

                            {/* Hairline Sub-Items List with Trailing Arrows */}
                            <div className="border-t border-[#E5E7EB]">
                                {[
                                    { label: 'Real-Time Stage Notifications', icon: Bell },
                                    { label: 'Screening Feedback Transparency', icon: FileText },
                                    { label: 'Direct Recruiter Communication', icon: MessageSquare },
                                    { label: 'Automated Interview Scheduling', icon: Calendar },
                                ].map((item) => (
                                    <Link
                                        key={item.label}
                                        href="/candidate/login"
                                        className="group py-3.5 border-b border-[#E5E7EB] flex items-center justify-between text-[14px] font-medium text-[#18181B] hover:text-[#3559E0] transition-colors"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <item.icon className="w-4 h-4 text-[#71717A] group-hover:text-[#3559E0] transition-colors" />
                                            <span>{item.label}</span>
                                        </div>
                                        <ArrowRight className="w-3.5 h-3.5 text-[#71717A] group-hover:text-[#3559E0] group-hover:translate-x-1 transition-all" />
                                    </Link>
                                ))}
                            </div>
                        </motion.div>

                        {/* CARD 3: Universal Profile Portability & Privacy (Refined Glass Studio Viewport) */}
                        <motion.div
                            initial={{ opacity: 0.98, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28, delay: 0.06 }}
                            className="flex flex-col justify-between h-full"
                        >
                            <div>
                                {/* Top Visual Banner: Luminous Sage Glass Vault Viewport */}
                                <div
                                    className="relative w-full aspect-[16/9] rounded-[22px] overflow-hidden mb-6 p-4 sm:p-5 flex flex-col items-center justify-center border border-[#A7F3D0] select-none shadow-[0_2px_12px_-4px_rgba(16,185,129,0.06)]"
                                    style={{
                                        background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 45%, #E0F2FE 100%)',
                                    }}
                                >
                                    {/* Specular Ambient Sage Halo Bloom */}
                                    <div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background: 'radial-gradient(ellipse 70% 60% at 50% 35%, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0) 70%)',
                                        }}
                                    />

                                    {/* Precision Architectural Vector Lines */}
                                    <svg className="absolute inset-0 w-full h-full text-[#10B981]/15 pointer-events-none" viewBox="0 0 400 225" fill="none">
                                        <rect x="80" y="32" width="240" height="160" rx="36" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
                                        <circle cx="200" cy="112" r="75" stroke="currentColor" strokeWidth="0.75" />
                                    </svg>

                                    {/* Centered Floating Glass Sovereign Vault Chassis */}
                                    <div className="relative z-10 w-full max-w-[270px] rounded-2xl bg-white/85 backdrop-blur-md border border-white/95 p-3.5 shadow-[0_12px_32px_-8px_rgba(16,185,129,0.12),inset_0_1px_1px_rgba(255,255,255,0.95)]">
                                        {/* Top Vault Strip */}
                                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#A7F3D0]/60">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-lg bg-[#10B981]/10 border border-[#10B981]/20 flex items-center justify-center text-[#059669]">
                                                    <Shield className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[11px] font-mono font-medium text-[#18181B]">CAND_ID #9182</span>
                                            </div>
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                                                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                                                Sovereign
                                            </span>
                                        </div>

                                        {/* Security Attributes */}
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between text-[10px]">
                                                <span className="text-[#334155] font-medium flex items-center gap-1.5">
                                                    <CheckCircle2 className="w-3 h-3 text-[#10B981]" /> Zero AI Model Training
                                                </span>
                                                <span className="px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#64748B] font-mono text-[9px] font-medium">
                                                    Strict
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-[10px]">
                                                <span className="text-[#334155] font-medium flex items-center gap-1.5">
                                                    <CheckCircle2 className="w-3 h-3 text-[#10B981]" /> Candidate Data Resale
                                                </span>
                                                <span className="px-1.5 py-0.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] font-mono text-[9px] font-bold">
                                                    0%
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Title & Subtitle */}
                                <h3 className="text-[19px] font-semibold text-[#18181B] tracking-tight mb-2">
                                    Universal Profile Portability &amp; Privacy
                                </h3>
                                <p className="text-[14px] text-[#52525B] leading-relaxed mb-6 font-normal">
                                    Build your verified profile once and apply to multiple matching positions across enterprise teams with complete control over your private data.
                                </p>
                            </div>

                            {/* Clean Metrics Rows (Matching Exact Sarvam Metrics on Right Card) */}
                            <div className="border-t border-[#E5E7EB]">
                                {[
                                    { label: 'application black holes', value: '0' },
                                    { label: 'profile verification time', value: '<2s' },
                                    { label: 'candidate data sold', value: '0%' },
                                    { label: 'stage update delivery', value: 'Real-time' },
                                ].map((metric) => (
                                    <div
                                        key={metric.label}
                                        className="py-3.5 border-b border-[#E5E7EB] flex items-center justify-between text-[14px]"
                                    >
                                        <span className="text-[#52525B] font-normal">{metric.label}</span>
                                        <span className="font-semibold text-[#18181B]">{metric.value}</span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                    </div>

                    {/* Centered Obsidian Pill Button (Matching Exact Sarvam Footer CTA) */}
                    <div className="text-center">
                        <Link
                            href="/candidate/login"
                            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-[14px] font-medium text-white bg-[#18181B] hover:bg-[#27272A] shadow-sm transition-all hover:shadow"
                        >
                            <span>Explore the Candidate Portal</span>
                        </Link>
                    </div>

                </div>
            </SectionContainer>
        </section>
    );
}