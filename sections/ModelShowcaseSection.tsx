'use client';

import { useState, useRef } from 'react';
import { motion, useInView, AnimatePresence } from 'motion/react';
import { Sparkles, ArrowRight, Cpu, Mic, FileText, CheckCircle2, Copy, Check } from 'lucide-react';
import Link from 'next/link';
import SectionContainer from '@/components/landing/SectionContainer';

interface ModelFeature {
    id: string;
    name: string;
    subtitle: string;
    highlight: string;
    headline: string;
    icon: typeof FileText;
    recruiterInsight: {
        title: string;
        metrics: { label: string; value: string }[];
        tags: string[];
        note: string;
    };
    candidateInsight: {
        heading: string;
        summary: string;
        badge: string;
    };
    schemaData: string;
}

const models: ModelFeature[] = [
    {
        id: 'spacy',
        name: 'spaCy Industrial NER',
        subtitle: 'Deterministic entity parsing across 40+ career attributes',
        highlight: 'spaCy Industrial NER',
        headline: 'Automate screening with spaCy Industrial NER',
        icon: FileText,
        recruiterInsight: {
            title: 'Elena Rostova • Staff Systems Lead',
            metrics: [
                { label: 'Entities Validated', value: '42 Verified' },
                { label: 'Timeline Accuracy', value: '100% Normal' },
                { label: 'Inference Speed', value: '14.8ms' },
            ],
            tags: ['FastAPI', 'Go', 'Distributed Systems', 'PostgreSQL', 'Docker', 'Kubernetes'],
            note: 'Zero hallucinated credentials. Deterministic taxonomy extraction.',
        },
        candidateInsight: {
            heading: 'Verified Profile Generated',
            summary: 'Your uploaded CV was accurately extracted into 42 structured competencies with 0 formatting anomalies detected.',
            badge: '42 Entities Verified',
        },
        schemaData: JSON.stringify(
            {
                candidate: 'Elena Rostova',
                experience_years: 7.5,
                verified_roles: [
                    { company: 'Stripe', tenure: '4.0 yrs' },
                    { company: 'FinTech Systems', tenure: '3.5 yrs' },
                ],
                skills: ['FastAPI', 'Go', 'Distributed Systems'],
                parsing_error_rate: 0.0,
            },
            null,
            2
        ),
    },
    {
        id: 'whisper',
        name: 'Whisper Audio Pipeline',
        subtitle: 'High-accuracy acoustic interview speech transcription',
        highlight: 'Whisper Audio Pipeline',
        headline: 'Transcribe & evaluate interviews with Whisper Audio Pipeline',
        icon: Mic,
        recruiterInsight: {
            title: 'Acoustic Transcription Stream',
            metrics: [
                { label: 'Word Error Rate', value: '0.6% WER' },
                { label: 'Audio Duration', value: '34m 12s' },
                { label: 'Dialogue Turns', value: '22 Speaker Turns' },
            ],
            tags: ['Accent Invariant', 'Local On-Prem Execution', 'Zero Cloud Egress'],
            note: 'Runs strictly on private local compute with zero external audio egress.',
        },
        candidateInsight: {
            heading: 'Private Audio Execution',
            summary: 'Your technical interview recording is transcribed locally and deleted after verification. Never used for public model training.',
            badge: 'Zero Cloud Data Egress',
        },
        schemaData: JSON.stringify(
            {
                audio_channel: 'Stereo 48kHz',
                wer_score: 0.006,
                turn_count: 22,
                cloud_egress_bytes: 0,
                dialogue_sample: 'We implemented distributed raft consensus across five geodistributed nodes...',
            },
            null,
            2
        ),
    },
    {
        id: 'sentence-bert',
        name: 'Sentence-BERT Embeddings',
        subtitle: 'Context-aware 384-dim vector similarity beyond keywords',
        highlight: 'Sentence-BERT Embeddings',
        headline: 'Score candidate-job fit contextually with Sentence-BERT',
        icon: Cpu,
        recruiterInsight: {
            title: 'Candidate-Job Vector Projection',
            metrics: [
                { label: 'Cosine Similarity', value: '0.942 Fit' },
                { label: 'Embedding Space', value: '384-dim BGE' },
                { label: 'Cosine Distance', value: '0.058' },
            ],
            tags: ['Cross-Domain Skill Recognition', 'Calibrated Thresholds', 'Contextual Relevance'],
            note: 'Captures transferable distributed systems competence even if job title differs.',
        },
        candidateInsight: {
            heading: 'Contextual Skill Match',
            summary: 'You scored in the top 3% for this opening based on genuine technical alignment, avoiding keyword stuffing biases.',
            badge: 'Top 3% Vector Match',
        },
        schemaData: JSON.stringify(
            {
                target_role: 'Staff Distributed Systems Engineer',
                vector_model: 'BAAI/bge-small-en-v1.5',
                cosine_similarity: 0.942,
                distance_metric: 0.058,
                domain_transfer_confidence: 0.96,
                recommendation: 'Strong Shortlist',
            },
            null,
            2
        ),
    },
    {
        id: 'distilbert',
        name: 'DistilBERT Sentiment',
        subtitle: 'Transformer classification for interview coherence & tone',
        highlight: 'DistilBERT Sentiment',
        headline: 'Measure articulation & clarity with DistilBERT Sentiment',
        icon: Sparkles,
        recruiterInsight: {
            title: 'Communication & Coherence Meter',
            metrics: [
                { label: 'Clarity Score', value: '96%' },
                { label: 'Coherence Index', value: '94%' },
                { label: 'Bias Variance', value: '0.0%' },
            ],
            tags: ['Objective Talking Points', 'Multi-Question Stability', 'Structured Panel Prompts'],
            note: 'Provides objective discussion prompts for the hiring panel rather than subjective impressions.',
        },
        candidateInsight: {
            heading: 'Structured Evaluation Signal',
            summary: 'Your responses demonstrated exceptional technical coherence and structural consistency across all panel questions.',
            badge: '96% Articulation Clarity',
        },
        schemaData: JSON.stringify(
            {
                clarity_rating: 0.96,
                coherence_index: 0.94,
                tone_variance: 0.0,
                panel_summary: [
                    'Precise explanation of distributed locking tradeoffs',
                    'High consistency across failure mode scenarios',
                ],
            },
            null,
            2
        ),
    },
];

export default function ModelShowcaseSection() {
    const [activeId, setActiveId] = useState<string>('spacy');
    const [activeTab, setActiveTab] = useState<'recruiter' | 'candidate' | 'schema'>('recruiter');
    const [copied, setCopied] = useState(false);
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: '160px 0px' });

    const activeModel = models.find((m) => m.id === activeId) || models[0];

    const handleCopy = () => {
        navigator.clipboard.writeText(activeModel.schemaData);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <section id="models" className="py-12 md:py-16 relative bg-white overflow-hidden scroll-mt-24">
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
                            Evaluate Talent with HireQ Engines
                        </motion.h2>

                        <motion.p
                            initial={{ opacity: 0.96, y: 10 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28 }}
                            className="text-[16px] md:text-[18px] text-[#52525B] leading-relaxed max-w-2xl mx-auto"
                        >
                            AI engines built directly into your screening pipeline for deterministic, zero-bias candidate evaluation.
                        </motion.p>
                    </div>

                    {/* Asymmetric Sarvam Split Layout */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-6xl mx-auto mb-6 md:mb-8 items-stretch">
                        
                        {/* LEFT HERO CARD: Interactive Engine Viewport (Dynamic) */}
                        <motion.div
                            initial={{ opacity: 0.98, y: 14 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{ duration: 0.28 }}
                            className="lg:col-span-6 rounded-[24px] border border-[#E5E7EB] p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden shadow-xs"
                            style={{
                                background: 'linear-gradient(180deg, #FFFFFF 0%, #F4F7FF 100%)',
                            }}
                        >
                            {/* Subtle Ambient Periwinkle Aura in bottom corner */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    background: 'radial-gradient(circle at 10% 90%, rgba(199, 215, 254, 0.45) 0%, transparent 60%)',
                                }}
                            />

                            <div className="relative z-10">
                                {/* Dynamic Headline with Sarvam Royal Blue Highlight */}
                                <h3 className="text-[22px] sm:text-[26px] font-bold text-[#18181B] tracking-tight leading-[1.2] mb-6">
                                    Automate screening with{' '}
                                    <span className="text-[#3559E0]">{activeModel.highlight}</span>
                                </h3>

                                {/* Inner White Console Box */}
                                <div className="rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_4px_16px_-4px_rgba(0,0,0,0.04)] overflow-hidden mb-6">
                                    
                                    {/* Top Perspective Tabs Bar */}
                                    <div className="flex items-center justify-between px-3 pt-2.5 pb-2 border-b border-[#F1F5F9] bg-[#FAFBFD]">
                                        <div className="flex items-center gap-1">
                                            {[
                                                { id: 'recruiter', label: 'Recruiter View' },
                                                { id: 'candidate', label: 'Candidate View' },
                                                { id: 'schema', label: 'Audit Scorecard' },
                                            ].map((tab) => (
                                                <button
                                                    key={tab.id}
                                                    onClick={() => setActiveTab(tab.id as any)}
                                                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all ${
                                                        activeTab === tab.id
                                                            ? 'bg-white text-[#18181B] shadow-2xs font-semibold'
                                                            : 'text-[#71717A] hover:text-[#18181B]'
                                                    }`}
                                                >
                                                    {tab.label}
                                                </button>
                                            ))}
                                        </div>

                                        <button
                                            onClick={handleCopy}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono text-[#71717A] hover:text-[#18181B] transition-colors"
                                            title="Copy Audit Data"
                                        >
                                            {copied ? <Check className="w-3 h-3 text-[#10B981]" /> : <Copy className="w-3 h-3" />}
                                            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
                                        </button>
                                    </div>

                                    {/* Tab View Content Area */}
                                    <div className="p-4 sm:p-5 min-h-[220px] flex flex-col justify-between">
                                        <AnimatePresence mode="wait">
                                            {activeTab === 'recruiter' && (
                                                <motion.div
                                                    key={`recruiter-${activeModel.id}`}
                                                    initial={{ opacity: 0, y: 6 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -6 }}
                                                    transition={{ duration: 0.2 }}
                                                >
                                                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#F1F5F9]">
                                                        <span className="text-[13px] font-semibold text-[#18181B]">
                                                            {activeModel.recruiterInsight.title}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EFF4FF] text-[#3559E0]">
                                                            Live Engine
                                                        </span>
                                                    </div>

                                                    {/* Key Metrics */}
                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                                                        {activeModel.recruiterInsight.metrics.map((m) => (
                                                            <div key={m.label} className="p-2.5 sm:p-2 rounded-lg bg-[#F8F9FD] border border-[#E5E7EB]/70 flex items-center justify-between sm:block">
                                                                <span className="text-[11px] sm:text-[10px] text-[#71717A] sm:block">{m.label}</span>
                                                                <span className="text-[12px] sm:text-[13px] font-bold text-[#18181B] sm:mt-0.5 sm:block whitespace-nowrap">
                                                                    {m.value}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    {/* Feature Tags */}
                                                    <div className="flex flex-wrap gap-1.5 mb-3">
                                                        {activeModel.recruiterInsight.tags.map((t) => (
                                                            <span key={t} className="px-2 py-0.5 rounded-md bg-white border border-[#E5E7EB] text-[10px] font-medium text-[#475569]">
                                                                {t}
                                                            </span>
                                                        ))}
                                                    </div>

                                                    <p className="text-[11px] text-[#71717A] font-mono">
                                                        {activeModel.recruiterInsight.note}
                                                    </p>
                                                </motion.div>
                                            )}

                                            {activeTab === 'candidate' && (
                                                <motion.div
                                                    key={`candidate-${activeModel.id}`}
                                                    initial={{ opacity: 0, y: 6 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -6 }}
                                                    transition={{ duration: 0.2 }}
                                                >
                                                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#F1F5F9]">
                                                        <span className="text-[13px] font-semibold text-[#18181B]">
                                                            {activeModel.candidateInsight.heading}
                                                        </span>
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#ECFDF5] text-[#059669]">
                                                            {activeModel.candidateInsight.badge}
                                                        </span>
                                                    </div>
                                                    <p className="text-[13px] text-[#52525B] leading-relaxed mb-4">
                                                        {activeModel.candidateInsight.summary}
                                                    </p>
                                                    <div className="p-3 rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] flex items-center gap-2 text-[11px] text-[#059669]">
                                                        <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                                                        <span>Transparent candidate scoring delivered in real time. Zero ghosting.</span>
                                                    </div>
                                                </motion.div>
                                            )}

                                            {activeTab === 'schema' && (
                                                <motion.div
                                                    key={`schema-${activeModel.id}`}
                                                    initial={{ opacity: 0, y: 6 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -6 }}
                                                    transition={{ duration: 0.2 }}
                                                >
                                                    <pre className="text-[11px] font-mono text-[#1E293B] bg-[#F8F9FD] p-3 rounded-lg border border-[#E5E7EB] overflow-x-auto max-h-[190px]">
                                                        {activeModel.schemaData}
                                                    </pre>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </div>

                            {/* Solid Obsidian Pill Button */}
                            <div className="relative z-10">
                                <Link
                                    href="/login"
                                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full text-[14px] font-medium text-white bg-[#18181B] hover:bg-[#27272A] shadow-sm transition-all hover:shadow active:scale-[0.99]"
                                >
                                    <span>Experience in Recruiter Portal</span>
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                        </motion.div>

                        {/* RIGHT SIDE: 2x2 Model Selection Tiles (Clickable) */}
                        <div className="lg:col-span-6 flex flex-col justify-between gap-4 h-full">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                                {models.map((model) => {
                                    const Icon = model.icon;
                                    const isActive = model.id === activeId;

                                    return (
                                        <button
                                            key={model.id}
                                            onClick={() => setActiveId(model.id)}
                                            className={`text-left p-5 rounded-[20px] transition-all relative overflow-hidden group cursor-pointer ${
                                                isActive
                                                    ? 'bg-white border-2 border-[#C7D7FE] shadow-[0_4px_20px_-4px_rgba(53,89,224,0.08)] ring-2 ring-[#EFF4FF]'
                                                    : 'bg-white border border-[#E5E7EB] hover:border-[#D5E2FF] shadow-2xs hover:shadow-xs'
                                            }`}
                                        >
                                            {/* Top-Right Sarvam Blossom Motif on Active Card */}
                                            {isActive && (
                                                <div className="absolute top-3.5 right-3.5 w-9 h-9 pointer-events-none opacity-85">
                                                    <svg viewBox="0 0 40 40" fill="none" className="w-full h-full">
                                                        <path
                                                            d="M20 4C23 10 30 10 36 14C32 20 36 27 30 31C24 35 22 28 17 33C12 28 13 22 8 20C13 18 10 12 16 10C18 4 17 10 20 4Z"
                                                            fill="#93C5FD"
                                                            opacity="0.65"
                                                        />
                                                        <circle cx="28" cy="12" r="7" fill="#FDBA74" opacity="0.85" />
                                                    </svg>
                                                </div>
                                            )}

                                            {/* Top Icon Badge */}
                                            <div
                                                className={`w-9 h-9 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                                                    isActive
                                                        ? 'bg-[#EFF4FF] text-[#3559E0] border border-[#D5E2FF]'
                                                        : 'bg-[#F8F9FD] text-[#71717A] border border-[#E5E7EB] group-hover:text-[#18181B]'
                                                }`}
                                            >
                                                <Icon className="w-4 h-4" />
                                            </div>

                                            {/* Title & Description */}
                                            <h4 className="text-[16px] font-semibold text-[#18181B] tracking-tight mb-1">
                                                {model.name}
                                            </h4>
                                            <p className={`text-[12px] leading-relaxed ${isActive ? 'text-[#52525B]' : 'text-[#71717A]'}`}>
                                                {model.subtitle}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Bottom 3-Column Pillar Strip (Directly beneath 2x2 grid, matching screenshot) */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {[
                                    {
                                        title: 'Zero Cloud Egress',
                                        desc: 'Models execute locally in your private VPC. Zero 3rd-party training.',
                                    },
                                    {
                                        title: 'Deterministic Match',
                                        desc: 'No hallucinations. Scored strictly on verifiable career milestones.',
                                    },
                                    {
                                        title: 'Audit-Ready Signals',
                                        desc: 'Explainable scorecards calibrated for compliance and hiring panels.',
                                    },
                                ].map((p) => (
                                    <div
                                        key={p.title}
                                        className="p-4 rounded-xl bg-white border border-[#E5E7EB] shadow-2xs hover:border-[#D5E2FF] transition-all"
                                    >
                                        <h5 className="text-[13px] font-semibold text-[#18181B] mb-1">{p.title}</h5>
                                        <p className="text-[11px] text-[#71717A] leading-relaxed">{p.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>

                </div>
            </SectionContainer>
        </section>
    );
}
