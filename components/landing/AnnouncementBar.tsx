'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function AnnouncementBar() {
    return (
        <aside aria-label="Announcement" className="relative z-50 bg-gradient-to-r from-[#EFF4FF] via-[#F8F9FD] to-[#EFF4FF] border-b border-[#E0E7FE] py-2 px-4 text-center">
            <div className="max-w-7xl mx-auto flex flex-wrap sm:flex-nowrap items-center justify-center gap-x-2 gap-y-1 text-[11.5px] sm:text-[13px] text-[#192468] font-medium tracking-wide leading-snug">
                <span>
                    <span className="text-[#3559E0] mr-1.5" aria-hidden="true">✦</span>
                    Introducing HireQ Neural Parsing 2.0 — Deterministic Entity Extraction &amp; Semantic Matching
                </span>
                <span className="hidden md:inline text-[#A5BBFC]" aria-hidden="true">|</span>
                <Link
                    href="#models"
                    className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 font-semibold text-[#3559E0] hover:text-[#192468] transition-colors group"
                >
                    <span>See How It Works</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
            </div>
        </aside>
    );
}