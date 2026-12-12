'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Cpu, Mic, Award, Share2, CheckCircle2, ArrowRight, Sparkles, Terminal, Database, Check } from 'lucide-react';
import Link from 'next/link';
import SectionContainer from '@/components/landing/SectionContainer';

interface AccordionSlice {
    id: string;
    number: string;
    label: string;
    title: string;
    description: string;
    glowGradient: string;
    mockupType: 'resume' | 'matrix' | 'interview' | 'ranking' | 'integration';
}

const accordionSlices: AccordionSlice[] = [
    {
        id: 'ingestion',
        number: '01',
        label: 'Resume Ingestion',
        title: 'Resume Ingestion',
        description: 'Pulls raw candidate files from your portals and extracts structured career timelines, education, and verified skills with zero data loss.',
        glowGradient: 'radial-gradient(ellipse at 50% 60%, rgba(249, 115, 22, 0.15) 0%, rgba(254, 215, 170, 0.1) 40%, transparent 70%)',
        mockupType: 'resume',
    },
    {
        id: 'matching',
        number: '02',
        label: 'Semantic Matching',
        title: 'Semantic Matching',
        description: 'Projects applicant credentials and job specifications into a shared vector space, ranking candidates on genuine technical competency.',
        glowGradient: 'radial-gradient(ellipse at 50% 60%, rgba(16, 185, 129, 0.15) 0%, rgba(167, 243, 208, 0.1) 40%, transparent 70%)',
        mockupType: 'matrix',
    },
    {
        id: 'interview',
        number: '03',
        label: 'Interview Intelligence',
        title: 'Interview Intelligence',
        description: 'Transcribes recorded candidate responses on-premise, generating real-time articulation scores and objective discussion signals.',
        glowGradient: 'radial-gradient(ellipse at 50% 60%, rgba(99, 102, 241, 0.15) 0%, rgba(199, 210, 254, 0.1) 40%, transparent 70%)',
        mockupType: 'interview',
    },
    {
        id: 'ranking',
        number: '04',
        label: 'Cohort Ranking',
        title: 'Cohort Ranking',
        description: 'Aggregates parsing accuracy, semantic fit, and interview signals into an unbiased, auditable shortlist for your hiring panel.',
        glowGradient: 'radial-gradient(ellipse at 50% 60%, rgba(245, 158, 11, 0.15) 0%, rgba(253, 230, 138, 0.1) 40%, transparent 70%)',
        mockupType: 'ranking',
    },
    {
        id: 'integrations',
        number: '05',
        label: 'ATS Integrations',
        title: 'ATS Integrations',
        description: 'Synchronizes evaluation scorecards and candidate statuses bi-directionally with Greenhouse, Lever, Workday, and Slack.',
        glowGradient: 'radial-gradient(ellipse at 50% 60%, rgba(139, 92, 246, 0.15) 0%, rgba(221, 214, 254, 0.1) 40%, transparent 70%)',
        mockupType: 'integration',
    },
];

function SliceMockup({ type }: { type: AccordionSlice['mockupType'] }) {
    if (type === 'resume') {
        return (
            <div className="w-full max-w-2xl mx-auto rounded-xl bg-white border border-[#E5E7EB] shadow-md p-4 sm:p-5 text-left">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB] mb-3 text-[11px] font-mono text-[#71717A]">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-[#EA580C] shrink-0" />
                        <span className="truncate">candidate_profile_stream.pdf</span>
                    </div>
                    <span className="text-[#10B981] font-semibold whitespace-nowrap shrink-0">42 Entities Verified ✓</span>
                </div>

                {/* Candidate Info */}
                <div className="flex flex-wrap items-start sm:items-center justify-between gap-2 mb-3">
                    <div>
                        <h4 className="text-[15px] font-bold text-[#18181B]">Elena Rostova</h4>
                        <p className="text-[12px] text-[#52525B]">Staff Full Stack Engineer • 7.5 Yrs Experience</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#FFF7ED] text-[#EA580C] border border-[#FFEDD5] whitespace-nowrap shrink-0">
                        Auto-Parsed in 1.2s
                    </span>
                </div>

                {/* Extracted Skills */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                    {['FastAPI', 'Distributed Systems', 'PostgreSQL', 'Docker', 'Redis', 'Python 3.12'].map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded-md bg-[#F8F9FD] border border-[#E5E7EB] text-[11px] font-medium text-[#18181B]">
                            {s}
                        </span>
                    ))}
                </div>

                {/* Verified Milestones */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E7EB] text-[11px] text-[#71717A]">
                    <span>Experience: Stripe (4 yrs) → FinTech (3.5 yrs)</span>
                    <span className="text-[#10B981] font-medium whitespace-nowrap">Validation: 0 Errors</span>
                </div>
            </div>
        );
    }

    if (type === 'matrix') {
        return (
            <div className="w-full max-w-2xl mx-auto rounded-xl bg-white border border-[#E5E7EB] shadow-md p-4 sm:p-5 text-left">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] mb-3 text-[11px] font-mono text-[#71717A]">
                    <span>Semantic Evaluation Matrix</span>
                    <span className="text-[#3559E0]">Sentence-BERT Vector Model</span>
                </div>

                <div className="space-y-2">
                    {[
                        { name: 'Elena Rostova', role: 'Staff Systems', score: '94.2%', dist: '0.18', status: 'Strong Match' },
                        { name: 'Marcus Vance', role: 'Infrastructure', score: '88.5%', dist: '0.24', status: 'Recommended' },
                        { name: 'Sophia Lin', role: 'Architecture', score: '86.0%', dist: '0.27', status: 'Review' },
                    ].map((row, i) => (
                        <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F9FD] border border-[#E5E7EB] text-[12px]">
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-[10px] text-[#71717A]">#{i + 1}</span>
                                <span className="font-semibold text-[#18181B]">{row.name}</span>
                                <span className="text-[#71717A] hidden sm:inline">• {row.role}</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="font-mono font-bold text-[#10B981]">{row.score}</span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#EFF4FF] text-[#3559E0]">
                                    {row.status}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (type === 'interview') {
        return (
            <div className="w-full max-w-2xl mx-auto rounded-xl bg-white border border-[#E5E7EB] shadow-md p-4 sm:p-5 text-left">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] mb-3 text-[11px] font-mono text-[#71717A]">
                    <span>OpenAI Whisper (On-Premise Pipeline)</span>
                    <span className="text-[#10B981]">0 KB Cloud Egress</span>
                </div>

                {/* Prompt Bubble */}
                <div className="p-3 rounded-lg bg-[#F8F9FD] border border-[#E5E7EB] mb-3 text-[13px] text-[#18181B]">
                    <span className="text-[11px] font-mono text-[#6366F1] font-semibold block mb-0.5">QUESTION 02</span>
                    &ldquo;Describe how you optimized write amplification in your distributed storage layer.&rdquo;
                </div>

                {/* Candidate Speech Feedback */}
                <div className="p-3 rounded-lg bg-[#EFF4FF] border border-[#D5E2FF] text-[12px] text-[#192468]">
                    <div className="flex items-center justify-between mb-1 font-semibold">
                        <span>Acoustic Analysis: High Confidence</span>
                        <span className="text-[#3559E0]">Score: 91/100</span>
                    </div>
                    <p className="text-[11px] text-[#52525B]">
                        Clear technical articulation, referenced LSM-trees and compaction scheduling directly.
                    </p>
                </div>
            </div>
        );
    }

    if (type === 'ranking') {
        return (
            <div className="w-full max-w-2xl mx-auto rounded-xl bg-white border border-[#E5E7EB] shadow-md p-4 sm:p-5 text-left">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] mb-3 text-[11px] font-mono text-[#71717A]">
                    <span>Automated Shortlist Dossier</span>
                    <span className="text-[#F59E0B]">Batch Complete</span>
                </div>

                <div className="p-4 rounded-lg bg-[#FEF3C7]/40 border border-[#FDE68A] mb-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-[11px] font-mono text-[#B45309] font-bold">TOP CANDIDATE RECOMMENDATION</span>
                            <h4 className="text-[16px] font-bold text-[#18181B] mt-0.5">Elena Rostova</h4>
                        </div>
                        <span className="text-[20px] font-bold text-[#D97706]">#1 of 48</span>
                    </div>
                    <p className="text-[12px] text-[#52525B] mt-2">
                        Exceeds seniority requirements across distributed architecture, high-throughput systems, and team leadership.
                    </p>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-[#71717A] pt-2 border-t border-[#E5E7EB]">
                    <span>Scorecard: Fully Auditable</span>
                    <span className="text-[#10B981]">Panel Ready ✓</span>
                </div>
            </div>
        );
    }

    // Integrations
    return (
        <div className="w-full max-w-2xl mx-auto rounded-xl bg-white border border-[#E5E7EB] shadow-md p-4 sm:p-5 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] mb-3 text-[11px] font-mono text-[#71717A]">
                <span>Bi-Directional ATS Connectors</span>
                <span className="text-[#8B5CF6]">Active Sync</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
                {[
                    { name: 'Greenhouse ATS', status: 'Connected', ping: '12ms' },
                    { name: 'Lever Recruiter', status: 'Synced', ping: '18ms' },
                    { name: 'Workday HRIS', status: 'Active', ping: '22ms' },
                    { name: 'Slack Alerts', status: 'Live Webhook', ping: '<5ms' },
                ].map((app) => (
                    <div key={app.name} className="p-3 rounded-lg bg-[#F8F9FD] border border-[#E5E7EB] flex items-center justify-between">
                        <div>
                            <h5 className="text-[12px] font-bold text-[#18181B]">{app.name}</h5>
                            <span className="text-[10px] text-[#10B981] font-medium flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                                {app.status}
                            </span>
                        </div>
                        <span className="text-[10px] font-mono text-[#71717A]">{app.ping}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function AIIntroSection() {
    const [activeTab, setActiveTab] = useState(0);
    const activeSlice = accordionSlices[activeTab];

    return (
        <section id="platform" className="relative overflow-hidden py-12 md:py-16 bg-white scroll-mt-24">
            <SectionContainer>
                {/* Header (Matching Sarvam's "Intelligence, built around you.") */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 md:mb-10 max-w-6xl mx-auto">
                    <div className="max-w-2xl">
                        <div className="text-[12px] font-mono uppercase tracking-[0.2em] text-[#71717A] mb-3">
                            HIREQ TALENT SUITE
                        </div>
                        <h2 className="font-editorial-serif text-[34px] sm:text-[44px] md:text-[52px] font-normal text-[#18181B] tracking-tight leading-[1.08] mb-4">
                            Intelligence, built around your hiring.
                        </h2>
                        <p className="text-[16px] text-[#52525B] leading-relaxed font-normal">
                            HireQ connects your candidate pipelines, evaluation models, and hiring panels so teams can screen, interview, and close roles faster.
                        </p>
                    </div>

                    <Link
                        href="/login"
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-[14px] font-medium text-[#18181B] bg-[#F8F9FD] hover:bg-gray-100 border border-[#E5E7EB] shadow-sm transition-all self-start md:self-end shrink-0"
                    >
                        <span>Explore HireQ Suite</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>

                {/* Desktop: Horizontal Expanding Accordion (Sarvam Indus Cowork Style) */}
                <div className="hidden md:block max-w-6xl mx-auto">
                    <div className="sarvam-card sarvam-double-frame p-2.5 bg-[#FAFAFC] h-[580px] flex gap-2 overflow-hidden">
                        {accordionSlices.map((slice, i) => {
                            const isActive = activeTab === i;

                            if (isActive) {
                                return (
                                    <motion.div
                                        key={slice.id}
                                        layout
                                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                                        className="flex-1 bg-white rounded-[22px] border border-[#E5E7EB] p-8 md:p-10 flex flex-col justify-between overflow-hidden relative shadow-sm"
                                        style={{ background: slice.glowGradient }}
                                    >
                                        {/* Luminous Specular Flash Sweep upon Card Expansion */}
                                        <motion.div
                                            key={`flash-${slice.id}`}
                                            initial={{ x: '-100%', opacity: 0.9 }}
                                            animate={{ x: '250%', opacity: 0 }}
                                            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                                            className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/80 to-transparent pointer-events-none z-30 skew-x-[-25deg]"
                                        />

                                        {/* Top text block */}
                                        <div className="relative z-10">
                                            <span className="text-[12px] font-mono text-[#71717A] block mb-2 font-medium">
                                                {slice.number}
                                            </span>
                                            <h3 className="font-editorial-serif text-[28px] md:text-[34px] font-normal text-[#18181B] tracking-tight leading-tight mb-2">
                                                {slice.title}
                                            </h3>
                                            <p className="text-[14px] text-[#52525B] max-w-xl leading-relaxed">
                                                {slice.description}
                                            </p>
                                        </div>

                                        {/* Embedded UI Mockup on ambient glow */}
                                        <div className="relative z-10 my-auto py-4">
                                            <SliceMockup type={slice.mockupType} />
                                        </div>

                                        {/* Bottom indicator */}
                                        <div className="relative z-10 flex items-center justify-between pt-4 border-t border-[#E5E7EB]/80 text-[11px] font-mono text-[#71717A]">
                                            <span>HIREQ AUTONOMOUS PIPELINE</span>
                                            <span className="text-[#3559E0]">STAGE {slice.number} OF 05</span>
                                        </div>
                                    </motion.div>
                                );
                            }

                            // Collapsed Vertical Slice
                            return (
                                <motion.button
                                    key={slice.id}
                                    layout
                                    onMouseEnter={() => setActiveTab(i)}
                                    onClick={() => setActiveTab(i)}
                                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                                    className="relative w-[68px] bg-white hover:bg-[#EFF4FF] rounded-[20px] border border-[#E5E7EB] hover:border-[#3559E0] hover:shadow-[0_0_22px_rgba(53,89,224,0.32)] flex flex-col items-center justify-between py-6 transition-all shrink-0 group cursor-pointer overflow-hidden"
                                >
                                    {/* Luminous Specular Flash Streak on Hover */}
                                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/90 to-transparent -translate-y-full group-hover:translate-y-full transition-transform duration-700 ease-in-out pointer-events-none" />

                                    {/* Number at top */}
                                    <span className="relative z-10 text-[13px] font-mono font-medium text-[#71717A] group-hover:text-[#3559E0] transition-colors">
                                        {slice.number}
                                    </span>

                                    {/* Vertical text running bottom-to-top */}
                                    <div className="relative z-10 [writing-mode:vertical-rl] rotate-180 flex items-center gap-1.5 text-[13px] font-medium text-[#52525B] group-hover:text-[#18181B] tracking-wide whitespace-nowrap transition-colors">
                                        <span className="text-[#3559E0] font-bold text-[14px] group-hover:scale-125 transition-transform">+</span>
                                        <span>{slice.label}</span>
                                    </div>

                                    {/* Placeholder spacer */}
                                    <div className="relative z-10 w-1.5 h-1.5 rounded-full bg-[#E5E7EB] group-hover:bg-[#3559E0] group-hover:scale-125 transition-all" />
                                </motion.button>
                            );
                        })}
                    </div>
                </div>

                {/* Mobile: Vertical Accordion */}
                <div className="md:hidden space-y-3 max-w-xl mx-auto">
                    {accordionSlices.map((slice, i) => {
                        const isActive = activeTab === i;
                        return (
                            <div
                                key={slice.id}
                                className="sarvam-card bg-white border border-[#E5E7EB] overflow-hidden"
                            >
                                <button
                                    onClick={() => setActiveTab(i)}
                                    className="w-full flex items-center justify-between p-5 text-left"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="text-[12px] font-mono font-medium text-[#71717A]">
                                            {slice.number}
                                        </span>
                                        <span className="text-[16px] font-bold text-[#18181B]">
                                            {slice.title}
                                        </span>
                                    </div>
                                    <span className="text-[#3559E0] font-bold text-[18px]">
                                        {isActive ? '−' : '+'}
                                    </span>
                                </button>

                                <AnimatePresence>
                                    {isActive && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.3 }}
                                            className="px-5 pb-6 overflow-hidden"
                                        >
                                            <p className="text-[13px] text-[#52525B] mb-4">
                                                {slice.description}
                                            </p>
                                            <SliceMockup type={slice.mockupType} />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>

            </SectionContainer>
        </section>
    );
}