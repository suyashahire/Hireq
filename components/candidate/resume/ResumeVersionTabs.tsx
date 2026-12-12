'use client';

import { motion } from 'motion/react';
import { Plus, Star, FileText, MoreVertical, Edit2, Trash2 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { ResumeVersion } from '@/lib/api';

interface ResumeVersionTabsProps {
  versions: ResumeVersion[];
  activeVersionId: string | null;
  onSelect: (versionId: string) => void;
  onAddVersion: () => void;
  onSetPrimary: (versionId: string) => void;
  onRename: (versionId: string, newLabel: string) => void;
  onDelete: (versionId: string) => void;
  maxVersions?: number;
}

export default function ResumeVersionTabs({
  versions,
  activeVersionId,
  onSelect,
  onAddVersion,
  onSetPrimary,
  onRename,
  onDelete,
  maxVersions = 3,
}: ResumeVersionTabsProps) {
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const openContainerRef = useRef<HTMLDivElement>(null);
  const renameSubmittedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close menu on outside click or Escape key
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (openContainerRef.current && !openContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(null);
        setConfirmDeleteId(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(null);
        setConfirmDeleteId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Focus input when editing
  useEffect(() => {
    if (editingLabel && inputRef.current) {
      renameSubmittedRef.current = false;
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingLabel]);

  const handleStartRename = (version: ResumeVersion) => {
    setEditingLabel(version.id);
    setEditValue(version.version_label || `Version ${version.version_number}`);
    setMenuOpen(null);
    setConfirmDeleteId(null);
  };

  const handleSaveRename = (versionId: string) => {
    if (renameSubmittedRef.current) return;
    renameSubmittedRef.current = true;
    const trimmed = editValue.trim();
    const existing = versions.find((v) => v.id === versionId);
    const currentLabel = existing?.version_label || `Version ${existing?.version_number ?? ''}`;
    if (trimmed && trimmed !== currentLabel) {
      onRename(versionId, trimmed);
    }
    setEditingLabel(null);
  };

  const getVersionLabel = (v: ResumeVersion) => {
    return v.version_label || `Version ${v.version_number}`;
  };

  return (
    <div role="tablist" aria-label="Resume versions" className="flex flex-wrap items-center gap-2 mb-6 pb-2">
      {versions.map((version) => {
        const isActive = version.id === activeVersionId;
        const isPrimary = version.is_primary;
        const isMenuOpen = menuOpen === version.id;

        return (
          <div
            key={version.id}
            ref={isMenuOpen ? openContainerRef : undefined}
            className="relative flex-shrink-0"
          >
            {editingLabel === version.id ? (
              <div className="flex items-center gap-1">
                <input
                  ref={inputRef}
                  type="text"
                  aria-label="Resume version label"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={() => handleSaveRename(version.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveRename(version.id);
                    } else if (e.key === 'Escape') {
                      renameSubmittedRef.current = true;
                      setEditingLabel(null);
                    }
                  }}
                  className="px-3 py-2 text-xs font-mono rounded-xl border border-[#18181B] dark:border-[#FAFAFA] bg-white dark:bg-[#18181B] text-[#18181B] dark:text-[#EDEDED] focus:outline-none w-36"
                />
              </div>
            ) : (
              <motion.div
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={`
                  relative flex items-center rounded-xl text-xs font-medium transition-all duration-150 overflow-hidden
                  ${isActive
                    ? 'bg-[#18181B] text-white dark:bg-[#FAFAFA] dark:text-[#18181B] shadow-sm'
                    : 'bg-white dark:bg-[#262626] text-[#71717A] dark:text-[#9F9F9F] border border-[#E5E7EB] dark:border-[#363636] hover:text-[#18181B] dark:hover:text-[#FAFAFA] hover:border-[#18181B]/30 dark:hover:border-[#FAFAFA]/30'
                  }
                `}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelect(version.id)}
                  className="flex items-center gap-2 pl-3.5 pr-1.5 py-2 focus:outline-none"
                >
                  <FileText className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="max-w-[120px] truncate">{getVersionLabel(version)}</span>
                  {isPrimary && (
                    <span className={`
                      flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono
                      ${isActive
                        ? 'bg-white/20 text-white dark:bg-black/10 dark:text-[#18181B]'
                        : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                      }
                    `}>
                      <Star className="h-2.5 w-2.5 fill-current" />
                      PRIMARY
                    </span>
                  )}
                </button>

                {/* Menu trigger */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDeleteId(null);
                    setMenuOpen(isMenuOpen ? null : version.id);
                  }}
                  aria-expanded={isMenuOpen}
                  aria-label="Version options"
                  className={`
                    p-1 mr-1.5 rounded-md transition-colors focus:outline-none
                    ${isActive
                      ? 'hover:bg-white/20 text-white/80 hover:text-white dark:hover:bg-black/10 dark:text-[#18181B]/80 dark:hover:text-[#18181B]'
                      : 'hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] text-[#71717A] hover:text-[#18181B] dark:text-[#9F9F9F] dark:hover:text-[#FAFAFA]'
                    }
                  `}
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            )}

            {/* Dropdown menu */}
            {isMenuOpen && (
              <div
                className="absolute top-full left-0 mt-1 w-44 bg-white dark:bg-[#262626] rounded-xl shadow-lg border border-[#E5E7EB] dark:border-[#363636] py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
              >
                {!isPrimary && (
                  <button
                    type="button"
                    onClick={() => {
                      onSetPrimary(version.id);
                      setMenuOpen(null);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[#18181B] dark:text-[#EDEDED] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                  >
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    Set as Primary
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleStartRename(version)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-[#18181B] dark:text-[#EDEDED] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                >
                  <Edit2 className="h-3.5 w-3.5 text-[#71717A] dark:text-[#9F9F9F]" />
                  Rename Version
                </button>
                {versions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDeleteId === version.id) {
                        onDelete(version.id);
                        setMenuOpen(null);
                        setConfirmDeleteId(null);
                      } else {
                        setConfirmDeleteId(version.id);
                      }
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors ${
                      confirmDeleteId === version.id
                        ? 'bg-rose-600 text-white font-semibold'
                        : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {confirmDeleteId === version.id ? 'Confirm Delete' : 'Delete Version'}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Add Version Button */}
      {versions.length < maxVersions && (
        <motion.button
          type="button"
          onClick={onAddVersion}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-dashed border-[#E5E7EB] dark:border-[#363636] text-[#71717A] dark:text-[#9F9F9F] hover:border-[#18181B] hover:text-[#18181B] dark:hover:border-[#FAFAFA] dark:hover:text-[#FAFAFA] transition-colors"
        >
          <Plus className="h-3 w-3" />
          Add Version
        </motion.button>
      )}
    </div>
  );
}
