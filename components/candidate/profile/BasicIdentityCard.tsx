'use client';

import { User, Phone, MapPin, Mail, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface BasicIdentityCardProps {
  name: string;
  email: string;
  phone: string;
  location: string;
  onNameChange: (val: string) => void;
  onPhoneChange: (val: string) => void;
  onLocationChange: (val: string) => void;
}

export default function BasicIdentityCard({
  name,
  email,
  phone,
  location,
  onNameChange,
  onPhoneChange,
  onLocationChange,
}: BasicIdentityCardProps) {
  return (
    <motion.div
      id="section-identity"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[#E5E7EB] dark:border-[#363636] bg-white dark:bg-[#262626] shadow-xs p-6 space-y-4"
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] flex items-center justify-center text-[#18181B] dark:text-[#EDEDED]">
          <User className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-serif text-base font-normal text-[#18181B] dark:text-[#EDEDED]">
            Contact & Personal Info
          </h3>
          <p className="text-[11px] text-[#71717A] dark:text-[#9F9F9F]">
            Contact details shared with hiring teams when you apply
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Full Name */}
        <div className="space-y-1.5">
          <label htmlFor="identity-full-name" className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1">
            Full Name
            <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A] pointer-events-none" />
            <input
              id="identity-full-name"
              type="text"
              required
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="e.g. Alex Rivera"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors"
            />
          </div>
        </div>

        {/* Account Email (Read-Only) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="identity-primary-email" className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1">
              Primary Email
            </label>
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#A1A1AA] bg-[#F4F4F5] dark:bg-[#18181B] px-1.5 py-0.5 rounded border border-[#E5E7EB] dark:border-[#363636]">
              Account Login
            </span>
          </div>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A1A1AA] pointer-events-none" />
            <input
              id="identity-primary-email"
              type="email"
              disabled
              value={email}
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F4F4F5] dark:bg-[#18181B]/50 border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#71717A] font-mono cursor-not-allowed"
            />
          </div>
        </div>

        {/* Direct Phone */}
        <div className="space-y-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1">
            Phone Number
          </label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A] pointer-events-none" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="+1 (555) 019-2834"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs font-mono text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors"
            />
          </div>
        </div>

        {/* Location */}
        <div className="space-y-1.5">
          <label className="font-mono text-[11px] uppercase tracking-wider text-[#71717A] dark:text-[#9F9F9F] flex items-center gap-1">
            Location
          </label>
          <div className="relative">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#71717A] pointer-events-none" />
            <input
              type="text"
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
              placeholder="e.g. San Francisco, CA (PST)"
              className="w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#363636] rounded-xl text-xs text-[#18181B] dark:text-[#EDEDED] placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-[#FAFAFA] transition-colors"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
