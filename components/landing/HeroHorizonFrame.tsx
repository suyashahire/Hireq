'use client';

import { motion } from 'motion/react';
import { CheckCircle2, Clock, Calendar } from 'lucide-react';

interface CandidateRow {
  id: string;
  name: string;
  role: string;
  experience: string;
  skills: string[];
  statusLabel: string;
  statusType: 'interview' | 'screening' | 'applied';
  initials: string;
}

const CANDIDATES: CandidateRow[] = [
  {
    id: 'elena',
    name: 'Elena Rostova',
    role: 'Staff Full Stack Engineer',
    experience: '7+ yrs experience • ex-Stripe',
    skills: ['Python', 'FastAPI', 'React', 'PostgreSQL'],
    statusLabel: 'Interview Scheduled',
    statusType: 'interview',
    initials: 'ER',
  },
  {
    id: 'marcus',
    name: 'Marcus Vance',
    role: 'AI Infrastructure Engineer',
    experience: '5+ yrs experience • ML Systems',
    skills: ['PyTorch', 'spaCy', 'Docker', 'Distributed Systems'],
    statusLabel: 'Screening Complete',
    statusType: 'screening',
    initials: 'MV',
  },
  {
    id: 'sophia',
    name: 'Sophia Lin',
    role: 'Frontend Systems Architect',
    experience: '4+ yrs experience • Design Systems',
    skills: ['TypeScript', 'Next.js', 'Tailwind', 'Zustand'],
    statusLabel: 'Application Received',
    statusType: 'applied',
    initials: 'SL',
  },
];

export default function HeroHorizonFrame() {
  return (
    <div className="w-full text-left">
      {/* Sarvam Clean Chassis */}
      <div className="bg-white rounded-[22px] sm:rounded-[26px] p-4 sm:p-6 md:p-7 overflow-hidden relative">
        
        {/* Chassis Window Header */}
        <div className="flex items-center justify-between pb-4 sm:pb-5 border-b border-[#E5E7EB] mb-5">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-[#E5E7EB]" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#E5E7EB]" />
            <div className="w-2.5 h-2.5 rounded-full bg-[#E5E7EB]" />
            <span className="text-[12px] md:text-[13px] font-medium text-[#71717A] ml-2 font-mono">
              Workspace / Active Candidate Cohort
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            <span className="text-[11px] md:text-[12px] font-medium text-[#52525B]">
              Active Evaluation
            </span>
          </div>
        </div>

        {/* Clean, Authentic Candidate Channel Rows */}
        <div className="space-y-3">
          {CANDIDATES.map((candidate, i) => (
            <motion.div
              key={candidate.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 + i * 0.1 }}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl bg-[#F8F9FD] hover:bg-[#EFF4FF] border border-[#E5E7EB] hover:border-[#C7D7FE] transition-all duration-200"
            >
              {/* Candidate Info */}
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#f5f0eb] border border-[#ede5db] text-gray-800 flex items-center justify-center font-bold text-[13px] shrink-0">
                  {candidate.initials}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-[14px] sm:text-[15px] font-bold text-gray-900 tracking-tight">
                      {candidate.name}
                    </h4>
                    <span className="text-[12px] text-gray-400 font-normal hidden sm:inline">•</span>
                    <span className="text-[12px] text-gray-500 font-medium hidden sm:inline">
                      {candidate.role}
                    </span>
                  </div>
                  <p className="text-[12px] text-gray-400">
                    {candidate.experience}
                  </p>
                </div>
              </div>

              {/* Skills Tags & Status Lozenge */}
              <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                {/* Skills tags (desktop) */}
                <div className="hidden md:flex items-center gap-1.5">
                  {candidate.skills.slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 rounded-lg text-[11px] font-medium bg-[#faf8f5] text-gray-600 border border-[#ede5db]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                {/* Status Lozenge Pill */}
                <div>
                  {candidate.statusType === 'interview' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <Calendar className="w-3 h-3 text-emerald-600" />
                      <span>{candidate.statusLabel}</span>
                    </span>
                  )}
                  {candidate.statusType === 'screening' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                      <CheckCircle2 className="w-3 h-3 text-blue-600" />
                      <span>{candidate.statusLabel}</span>
                    </span>
                  )}
                  {candidate.statusType === 'applied' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>{candidate.statusLabel}</span>
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Horizon Peek Bottom Fade Vignette */}
        <div
          className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
          style={{
            background: 'linear-gradient(to top, rgba(250, 248, 245, 0.95), transparent)',
          }}
        />
      </div>
    </div>
  );
}
