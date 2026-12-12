'use client';

import { Brain } from 'lucide-react';
import Link from 'next/link';

const footerColumns = {
    PLATFORM: [
        { label: 'Recruiter Workspace', href: '/login' },
        { label: 'Candidate Portal', href: '/candidate/login' },
        { label: 'HIREQ Talent Suite', href: '#platform' },
        { label: 'Unified Workspaces', href: '#portals' },
    ],
    'AI ENGINES': [
        { label: 'spaCy Industrial NER', href: '#models' },
        { label: 'Whisper Audio Pipeline', href: '#models' },
        { label: 'Sentence-BERT Embeddings', href: '#models' },
        { label: 'DistilBERT Sentiment', href: '#models' },
    ],
    RESOURCES: [
        { label: 'Hiring Pipeline', href: '#models' },
        { label: 'Candidate Sandboxes', href: '#portals' },
        { label: 'ATS Integration Sync', href: '/login' },
        { label: 'Evaluation Methodology', href: '#platform' },
    ],
    COMPANY: [
        { label: 'About HireQ', href: '#platform' },
        { label: 'Sovereign AI Principles', href: '#models' },
        { label: 'Privacy Policy', href: '/privacy' },
        { label: 'Terms of Service', href: '/terms' },
    ],
};

export default function FooterSection() {
    return (
        <footer className="relative border-t border-[#E5E7EB] bg-[#FAFAFC] overflow-hidden">
            {/* Ambient Background Watermark (Positioned strictly in the background behind all content) */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-0">
                <span className="font-editorial-serif text-[120px] sm:text-[200px] md:text-[280px] lg:text-[340px] font-normal tracking-tight text-[#18181B]/[0.03] leading-none select-none">
                    hireq
                </span>
            </div>

            <div className="max-w-7xl mx-auto px-6 lg:px-12 py-12 lg:py-16 relative z-10">
                <div className="grid grid-cols-2 md:grid-cols-6 gap-10 lg:gap-12">
                    
                    {/* Brand column (2 cols on large) */}
                    <div className="col-span-2">
                        <Link href="/" className="inline-flex items-center gap-2 mb-4 group">
                            <div className="w-8 h-8 rounded-lg bg-[#18181B] flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
                                <Brain className="h-4 w-4" />
                            </div>
                            <span className="text-[20px] font-bold text-[#18181B] tracking-tight">hireq</span>
                        </Link>
                        
                        <p className="text-[14px] text-[#52525B] max-w-sm leading-relaxed mb-6 font-normal">
                            AI-powered recruitment platform for calibrated screening, interview intelligence, and unbiased hiring.
                        </p>

                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-medium text-[#10B981] bg-[#ECFDF5] border border-[#A7F3D0]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                            <span>Systems Operational • 99.9% Uptime</span>
                        </div>
                    </div>

                    {/* Navigation Columns (4 cols on large) */}
                    <div className="col-span-2 md:col-span-4 grid grid-cols-2 sm:grid-cols-4 gap-8">
                        {Object.entries(footerColumns).map(([title, links]) => (
                            <div key={title}>
                                <h4 className="text-[11px] font-mono font-semibold tracking-wider uppercase text-[#71717A] mb-4">
                                    {title}
                                </h4>
                                <ul className="space-y-2.5">
                                    {links.map((link) => (
                                        <li key={link.label}>
                                            <Link
                                                href={link.href}
                                                className="text-[13px] text-[#52525B] hover:text-[#18181B] transition-colors"
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>

                </div>

                {/* Bottom metadata bar */}
                <div className="flex flex-col sm:flex-row items-center justify-between mt-16 pt-8 border-t border-[#E5E7EB] gap-4 text-[13px] text-[#71717A]">
                    <p>© {new Date().getFullYear()} HireQ Technologies. All rights reserved.</p>
                    <p className="font-mono text-[11px] text-[#71717A]">
                        Enterprise Sovereign AI Hiring Architecture • Zero Cloud Egress
                    </p>
                </div>
            </div>
        </footer>
    );
}
