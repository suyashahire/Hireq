'use client';

import { useRef, useState } from 'react';
import { motion, useScroll, useInView, useMotionValueEvent, AnimatePresence } from 'motion/react';
import { Upload, Brain, Users, Mic, TrendingUp, Sparkles, CheckCircle2 } from 'lucide-react';

const pipelineSteps = [
    {
        number: '01',
        icon: Upload,
        title: 'Resume Ingestion',
        tag: 'Universal Parser',
        description: 'Ingest resumes in any standard format — PDF, DOCX, or plain text. The parser sanitizes, strips formatting artifacts, and normalizes candidate inputs into clean text streams.',
        highlight: 'Zero-loss text extraction with metadata preservation',
        accent: 'from-orange-400 to-amber-500',
        glow: 'rgba(245, 158, 11, 0.25)',
    },
    {
        number: '02',
        icon: Brain,
        title: 'Neural Information Extraction',
        tag: 'spaCy NLP Pipeline',
        description: 'Our entity extraction pipeline isolates verified work history, educational milestones, and specialized skills. Experience timelines are automatically structured and reconciled.',
        highlight: 'Deterministic entity identification with high confidence scores',
        accent: 'from-blue-400 to-indigo-500',
        glow: 'rgba(59, 130, 246, 0.25)',
    },
    {
        number: '03',
        icon: Users,
        title: 'Semantic Candidate Matching',
        tag: 'Sentence-BERT Embeddings',
        description: 'Both the structured resume and role requirements are projected into a shared semantic vector space. Candidates are evaluated on genuine competency rather than keyword stuffing.',
        highlight: 'Contextual similarity evaluation beyond literal keyword matching',
        accent: 'from-emerald-400 to-teal-500',
        glow: 'rgba(16, 185, 129, 0.25)',
    },
    {
        number: '04',
        icon: Mic,
        title: 'Interview Intelligence',
        tag: 'Speech & Sentiment Analysis',
        description: 'Recorded candidate responses are transcribed and analyzed for clarity, sentiment coherence, and articulation. Objective signals provide interviewers with actionable discussion prompts.',
        highlight: 'On-premise audio transcription with sentiment clarity signals',
        accent: 'from-purple-400 to-violet-500',
        glow: 'rgba(139, 92, 246, 0.25)',
    },
    {
        number: '05',
        icon: TrendingUp,
        title: 'Decision Intelligence',
        tag: 'Rankings & Analytics',
        description: 'Recruiters receive a ranked, auditable candidate cohort with clear comparative rationales. Hiring teams make confident decisions backed by consistent criteria.',
        highlight: 'Structured scorecards and auditable evaluation trails',
        accent: 'from-rose-400 to-pink-500',
        glow: 'rgba(244, 63, 94, 0.25)',
    },
];

function PipelineVisualization({ activeStep }: { activeStep: number }) {
    return (
        <div className="relative w-full max-w-[340px] mx-auto py-6">
            {pipelineSteps.map((step, i) => {
                const Icon = step.icon;
                const isActive = i <= activeStep;
                const isCurrent = i === activeStep;

                return (
                    <div key={step.title} className="relative flex items-start gap-4 mb-2 last:mb-0">
                        {/* Connecting glass spine */}
                        {i < pipelineSteps.length - 1 && (
                            <div className="absolute left-[20px] top-[42px] w-[2px] h-[32px] bg-[#ede5db]/70 overflow-hidden">
                                <motion.div
                                    className="w-full h-full bg-gradient-to-b from-gray-800 to-gray-500"
                                    initial={{ scaleY: 0 }}
                                    animate={{ scaleY: isActive ? 1 : 0 }}
                                    transition={{ duration: 0.4, delay: i * 0.05 }}
                                    style={{ transformOrigin: 'top' }}
                                />
                            </div>
                        )}

                        {/* Step Icon Capsule */}
                        <div className="relative flex-shrink-0 z-10">
                            <motion.div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
                                    isCurrent
                                        ? 'bg-gray-900 text-white shadow-[0_8px_20px_-4px_rgba(0,0,0,0.25)] border border-gray-800'
                                        : isActive
                                        ? 'bg-white/90 text-gray-800 border border-[#ede5db] shadow-sm'
                                        : 'bg-white/40 text-gray-400 border border-[#ede5db]/60'
                                }`}
                                animate={isCurrent ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                                transition={isCurrent ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } : {}}
                            >
                                <Icon className="h-4 w-4" />
                            </motion.div>
                        </div>

                        {/* Step Label */}
                        <div className={`pt-0.5 pb-4 transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-40'}`}>
                            <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-mono font-medium ${isCurrent ? 'text-gray-900 font-semibold' : 'text-gray-400'}`}>
                                    {step.number}
                                </span>
                                <h4 className={`text-[14px] font-semibold transition-colors duration-300 ${isCurrent ? 'text-gray-950 font-bold' : isActive ? 'text-gray-800' : 'text-gray-500'}`}>
                                    {step.title}
                                </h4>
                            </div>
                            <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                                {step.tag}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function StepDetail({ activeStep }: { activeStep: number }) {
    const step = pipelineSteps[activeStep];
    const Icon = step.icon;

    return (
        <div className="relative h-full flex items-center justify-center overflow-hidden p-6 sm:p-10 lg:p-12">
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeStep}
                    initial={{ opacity: 0, y: 25 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -25 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full max-w-lg"
                >
                    {/* Top Step Counter Pill */}
                    <div className="flex items-center gap-2 mb-6">
                        <div className="liquid-glass-pill px-3 py-1 rounded-full text-[11px] font-mono font-medium text-gray-600">
                            STEP {step.number} OF 05
                        </div>
                        <span className="text-[12px] font-mono text-gray-400">•</span>
                        <span className="text-[12px] font-medium text-gray-500">{step.tag}</span>
                    </div>

                    {/* Step Icon & Title */}
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 rounded-2xl bg-gray-900 text-white flex items-center justify-center shadow-md">
                            <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-[26px] sm:text-[30px] font-bold text-gray-900 tracking-tight leading-tight">
                            {step.title}
                        </h3>
                    </div>

                    {/* Step Description */}
                    <p className="text-[15px] sm:text-[16px] text-gray-600 leading-relaxed mb-6">
                        {step.description}
                    </p>

                    {/* Feature Highlight Pill */}
                    <div className="liquid-glass-surface rounded-2xl p-4 flex items-start gap-3 border border-[#ede5db]/90">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span className="text-[13px] text-gray-700 font-medium">
                            {step.highlight}
                        </span>
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}

export default function ScrollStackSection() {
    const sectionRef = useRef(null);
    const isInView = useInView(sectionRef, { once: true, margin: '-100px' });
    const [activeStep, setActiveStep] = useState(0);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({
        target: scrollContainerRef,
        offset: ['start start', 'end end'],
    });

    useMotionValueEvent(scrollYProgress, 'change', (latest) => {
        const progress = Math.max(0, Math.min(1, (latest - 0.05) / 0.85));
        const step = Math.min(Math.floor(progress * pipelineSteps.length), pipelineSteps.length - 1);
        setActiveStep(step);
    });

    return (
        <section
            ref={scrollContainerRef}
            id="pipeline"
            className="relative"
            style={{ height: '140vh' }}
        >
            <div
                className="relative"
                style={{ background: 'linear-gradient(180deg, #faf8f5 0%, #f7f3ee 50%, #faf8f5 100%)', minHeight: '100%' }}
            >
                {/* Glow orbs */}
                <div
                    className="absolute top-[20%] left-[10%] w-[500px] h-[500px] rounded-full pointer-events-none"
                    style={{ background: 'radial-gradient(circle, rgba(245,230,216,0.3) 0%, transparent 70%)', filter: 'blur(140px)' }}
                />
                <div
                    className="absolute bottom-[20%] right-[10%] w-[400px] h-[400px] rounded-full pointer-events-none"
                    style={{ background: 'radial-gradient(circle, rgba(232,223,245,0.25) 0%, transparent 70%)', filter: 'blur(140px)' }}
                />

                <div className="relative max-w-7xl mx-auto px-6 lg:px-12">
                    {/* Section heading */}
                    <div ref={sectionRef} className="pt-24 pb-10 text-center">
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            className="liquid-glass-pill inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[12px] font-medium text-gray-600 mb-4"
                        >
                            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                            <span>Autonomous Pipeline</span>
                        </motion.div>

                        <motion.h2
                            initial={{ opacity: 0, y: 25 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.1 }}
                            className="text-[34px] md:text-[46px] font-bold text-gray-900 tracking-tight mb-4 leading-tight"
                        >
                            From upload to placement,
                            <br />
                            completely automated.
                        </motion.h2>

                        <motion.p
                            initial={{ opacity: 0, y: 15 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.6, delay: 0.2 }}
                            className="text-[16px] text-gray-600 max-w-lg mx-auto leading-relaxed"
                        >
                            A cohesive five-stage architecture engineered to eliminate repetitive screening work while preserving human judgment.
                        </motion.p>
                    </div>

                    {/* Sticky Liquid Glass Chassis */}
                    <div className="sticky top-20 pb-8">
                        <motion.div
                            initial={{ opacity: 0, y: 40 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.7, delay: 0.3 }}
                        >
                            <div
                                className="liquid-glass-surface rounded-[28px] sm:rounded-[36px] overflow-hidden shadow-[0_25px_60px_-15px_rgba(80,60,40,0.08)]"
                                style={{
                                    height: 'calc(100vh - 8rem)',
                                    maxHeight: '620px',
                                    minHeight: '460px',
                                }}
                            >
                                {/* Desktop Split */}
                                <div className="hidden lg:grid grid-cols-[0.9fr_1.1fr] h-full">
                                    <div
                                        className="flex items-center justify-center border-r border-[#ede5db]/80 px-6 overflow-y-auto"
                                        style={{ background: 'rgba(254, 252, 249, 0.45)' }}
                                    >
                                        <PipelineVisualization activeStep={activeStep} />
                                    </div>
                                    <div className="bg-white/30 backdrop-blur-md">
                                        <StepDetail activeStep={activeStep} />
                                    </div>
                                </div>

                                {/* Mobile Stack */}
                                <div className="lg:hidden flex flex-col h-full">
                                    <div className="flex-shrink-0 border-b border-[#ede5db]/80 p-4 overflow-y-auto max-h-[42%] bg-white/40">
                                        <PipelineVisualization activeStep={activeStep} />
                                    </div>
                                    <div className="flex-1 min-h-0 bg-white/20">
                                        <StepDetail activeStep={activeStep} />
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </section>
    );
}