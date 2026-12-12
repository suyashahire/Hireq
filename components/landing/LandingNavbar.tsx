'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, Menu, X, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface NavItem {
    label: string;
    href: string;
}

const navItems: NavItem[] = [
    {
        label: 'Platform',
        href: '#platform',
    },
    {
        label: 'Candidates',
        href: '#candidates',
    },
    {
        label: 'AI Engines',
        href: '#models',
    },
    {
        label: 'Workspaces',
        href: '#portals',
    },
];

export default function LandingNavbar() {
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <header
            className={`sticky top-0 z-40 w-full transition-all duration-200 ${
                scrolled
                    ? 'bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] shadow-[0_1px_3px_0_rgba(0,0,0,0.04)]'
                    : 'bg-white/90 backdrop-blur-sm border-b border-[#E5E7EB]/80'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 h-[68px] flex items-center justify-between gap-4">
                
                {/* Brand / Logo */}
                <Link href="/" className="flex items-center gap-2 group shrink-0">
                    <div className="w-8 h-8 rounded-lg bg-[#18181B] flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
                        <Brain className="h-4 w-4 text-white" />
                    </div>
                    <span className="text-[20px] font-bold text-[#18181B] tracking-tight">
                        hireq
                    </span>
                </Link>

                {/* Desktop Navigation Links */}
                <nav className="hidden lg:flex items-center gap-2">
                    {navItems.map((item) => (
                        <Link
                            key={item.label}
                            href={item.href}
                            className="flex items-center gap-1 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-[#52525B] hover:text-[#18181B] hover:bg-black/5 transition-all whitespace-nowrap"
                        >
                            <span>{item.label}</span>
                        </Link>
                    ))}
                </nav>

                {/* Right Action Cluster */}
                <div className="hidden lg:flex items-center gap-2.5 shrink-0">
                    <Link
                        href="/login"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium text-white bg-[#18181B] hover:bg-[#27272A] shadow-sm transition-all hover:shadow active:scale-[0.98] whitespace-nowrap"
                    >
                        <span>Recruiter Portal</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                        href="/candidate/login"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium text-[#18181B] bg-white border border-[#E5E7EB] hover:border-[#3559E0] hover:text-[#3559E0] transition-all shadow-2xs active:scale-[0.98] whitespace-nowrap"
                    >
                        <span>Candidate Portal</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                </div>

                {/* Mobile & Tablet Menu Button */}
                <button
                    onClick={() => setMobileOpen(!mobileOpen)}
                    className="lg:hidden p-2 text-[#18181B] rounded-lg hover:bg-black/5 transition-colors"
                    aria-label="Toggle Menu"
                >
                    {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
            </div>

            {/* Mobile & Tablet Dropdown Panel */}
            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="lg:hidden bg-white border-b border-[#E5E7EB] px-6 py-5 shadow-lg overflow-hidden"
                    >
                        <div className="flex flex-col space-y-3">
                            {navItems.map((item) => (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className="text-[15px] font-medium text-[#18181B] py-1.5 hover:text-[#3559E0]"
                                >
                                    {item.label}
                                </Link>
                            ))}
                            <div className="pt-4 border-t border-[#E5E7EB] flex flex-col gap-2.5">
                                <Link
                                    href="/login"
                                    onClick={() => setMobileOpen(false)}
                                    className="w-full text-center py-2.5 rounded-full text-[14px] font-medium text-white bg-[#18181B]"
                                >
                                    Recruiter Portal →
                                </Link>
                                <Link
                                    href="/candidate/login"
                                    onClick={() => setMobileOpen(false)}
                                    className="w-full text-center py-2.5 rounded-full text-[14px] font-medium text-[#18181B] bg-white border border-[#E5E7EB]"
                                >
                                    Candidate Portal →
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
}