'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  Bell,
  Trash2,
  Edit2,
  FileText,
  Briefcase,
  Users,
  Star,
  Sparkles,
  Sun,
  Moon,
  CalendarDays,
} from 'lucide-react';
import * as api from '@/lib/api';

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  type: 'interview' | 'reminder' | 'note' | 'task';
  description?: string;
  color: string;
}

interface CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  variant?: 'candidate' | 'hr';
}

const STORAGE_KEY_PREFIX = 'hireq_calendar_events';

const eventTypes = [
  { id: 'interview', label: 'Interview', icon: Users, color: 'bg-[#18181B] dark:bg-white', gradient: 'from-[#18181B] to-[#27272A] dark:from-white dark:to-neutral-200', textColor: 'text-[#18181B] dark:text-white', bgLight: 'bg-[#F4F4F5] dark:bg-[#1E202E]' },
  { id: 'reminder', label: 'Reminder', icon: Bell, color: 'bg-amber-600', gradient: 'from-amber-600 to-amber-700', textColor: 'text-amber-700 dark:text-amber-400', bgLight: 'bg-amber-50 dark:bg-amber-950/40' },
  { id: 'note', label: 'Note', icon: FileText, color: 'bg-emerald-600', gradient: 'from-emerald-600 to-emerald-700', textColor: 'text-emerald-700 dark:text-emerald-400', bgLight: 'bg-emerald-50 dark:bg-emerald-950/40' },
  { id: 'task', label: 'Task', icon: Briefcase, color: 'bg-[#71717A]', gradient: 'from-[#71717A] to-[#52525B]', textColor: 'text-[#71717A] dark:text-[#A1A1AA]', bgLight: 'bg-[#F8F9FD] dark:bg-[#18181B]' },
];

const eventColorMap: Record<string, string> = {
  'bg-purple-500': 'bg-[#18181B] dark:bg-white',
  'bg-violet-500': 'bg-[#18181B] dark:bg-white',
  'bg-[#18181B] dark:bg-white': 'bg-[#18181B] dark:bg-white',
  'bg-orange-500': 'bg-amber-600',
  'bg-amber-500': 'bg-amber-600',
  'bg-amber-600': 'bg-amber-600',
  'bg-blue-500': 'bg-emerald-600',
  'bg-sky-500': 'bg-emerald-600',
  'bg-green-500': 'bg-emerald-600',
  'bg-emerald-500': 'bg-emerald-600',
  'bg-emerald-600': 'bg-emerald-600',
  'bg-[#71717A]': 'bg-[#71717A]',
};

export default function CalendarModal({ isOpen, onClose, variant = 'candidate' }: CalendarModalProps) {
  const { user } = useStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [newEvent, setNewEvent] = useState({
    title: '',
    time: '',
    type: 'reminder' as CalendarEvent['type'],
    description: '',
  });
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const loadedStorageKeyRef = useRef<string | null>(null);

  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Build a user-specific storage key so each user's events are isolated
  const storageKey = useMemo(() => {
    if (user?.id) {
      return `${STORAGE_KEY_PREFIX}_${user.id}`;
    }
    return `${STORAGE_KEY_PREFIX}_guest`;
  }, [user?.id]);

  // Load events from localStorage (per-user) cleanly before allowing writes
  useEffect(() => {
    setHasLoaded(false);
    loadedStorageKeyRef.current = null;
    try {
      const stored = typeof window !== 'undefined' ? localStorage.getItem(storageKey) : null;
      if (stored) {
        setEvents(JSON.parse(stored));
      } else {
        setEvents([]);
      }
    } catch {
      setEvents([]);
    }
    loadedStorageKeyRef.current = storageKey;
    setHasLoaded(true);
  }, [storageKey]);

  // Save events to localStorage (per-user) only after the current storageKey has loaded
  useEffect(() => {
    if (hasLoaded && loadedStorageKeyRef.current === storageKey) {
      try {
        const userEvents = events.filter(e => !e.id.startsWith('auto-interview-'));
        localStorage.setItem(storageKey, JSON.stringify(userEvents));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [events, storageKey, hasLoaded]);

  // Auto-populate interview-stage applications from backend
  useEffect(() => {
    if (!isOpen || !hasLoaded) return;
    let active = true;

    const fetchInterviewApplications = async () => {
      try {
        if (variant === 'candidate') {
          const stats = await api.getCandidateDashboardStats();
          if (!active) return;
          const autoEvents: CalendarEvent[] = (stats?.upcoming_interviews || []).map(
            (interview: api.CandidateDashboardStats['upcoming_interviews'][number]) => {
              const dateStr = interview.updated_at || interview.applied_at || new Date().toISOString();
              const parsed = new Date(dateStr);
              const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
              const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
              return {
                id: `auto-interview-${interview.application_id}`,
                title: `Interview: ${interview.job_title}`,
                date: dateKey,
                time: undefined,
                type: 'interview' as const,
                description: interview.company ? `${interview.company} — Interview Stage` : 'Interview Stage',
                color: 'bg-[#18181B] dark:bg-white',
              };
            }
          );
          setEvents(prev => {
            const userEvents = prev.filter(e => !e.id.startsWith('auto-interview-'));
            return [...userEvents, ...autoEvents];
          });
        } else {
          try {
            const appsData = await api.getApplicationsByStatus('interview');
            if (!active) return;
            const autoEvents: CalendarEvent[] = (appsData || []).map((app: api.CandidateApplication) => {
              const dateStr = app.updated_at || app.applied_at || new Date().toISOString();
              const parsed = new Date(dateStr);
              const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
              const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
              return {
                id: `auto-interview-${app.id}`,
                title: `Interview: ${app.candidate_name || 'Candidate'}`,
                date: dateKey,
                time: undefined,
                type: 'interview' as const,
                description: app.job_title ? `${app.job_title}` : 'Interview Stage',
                color: 'bg-[#18181B] dark:bg-white',
              };
            });
            setEvents(prev => {
              const userEvents = prev.filter(e => !e.id.startsWith('auto-interview-'));
              return [...userEvents, ...autoEvents];
            });
          } catch {
            // HR endpoint unavailable
          }
        }
      } catch (err) {
        console.debug('Calendar auto-populate failed:', err);
      }
    };

    fetchInterviewApplications();
    return () => {
      active = false;
    };
  }, [isOpen, hasLoaded, variant]);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    return { daysInMonth, startingDay };
  };

  const { daysInMonth, startingDay } = getDaysInMonth(currentDate);

  // Previous month trailing days
  const prevMonthDays = useMemo(() => {
    const prevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
    const prevDays = prevMonth.getDate();
    return Array.from({ length: startingDay }, (_, i) => prevDays - startingDay + 1 + i);
  }, [currentDate, startingDay]);

  // Next month leading days
  const nextMonthDays = useMemo(() => {
    const totalCells = startingDay + daysInMonth;
    const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    return Array.from({ length: remaining }, (_, i) => i + 1);
  }, [startingDay, daysInMonth]);

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const formatDateKey = (date: Date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const getEventsForDate = (day: number) => {
    const dateKey = formatDateKey(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));
    return events.filter(event => event.date === dateKey);
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const isSelected = (day: number) => {
    if (!selectedDate) return false;
    return (
      day === selectedDate.getDate() &&
      currentDate.getMonth() === selectedDate.getMonth() &&
      currentDate.getFullYear() === selectedDate.getFullYear()
    );
  };

  const isWeekend = (day: number) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 || dayOfWeek === 6;
  };

  const handleDayClick = (day: number) => {
    setSelectedDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));
    setShowAddEvent(false);
    setEditingEvent(null);
  };

  const handleAddEvent = () => {
    if (!selectedDate || !newEvent.title.trim()) return;

    const eventType = eventTypes.find(t => t.id === newEvent.type);
    const event: CalendarEvent = {
      id: Date.now().toString(),
      title: newEvent.title,
      date: formatDateKey(selectedDate),
      time: newEvent.time || undefined,
      type: newEvent.type,
      description: newEvent.description || undefined,
      color: eventType?.color || 'bg-gray-500',
    };

    if (editingEvent) {
      setEvents(prev => prev.map(e => (e.id === editingEvent.id ? { ...event, id: editingEvent.id } : e)));
      setEditingEvent(null);
    } else {
      setEvents(prev => [...prev, event]);
    }

    setNewEvent({ title: '', time: '', type: 'reminder', description: '' });
    setShowAddEvent(false);
  };

  const handleDeleteEvent = (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setNewEvent({
      title: event.title,
      time: event.time || '',
      type: event.type,
      description: event.description || '',
    });
    setShowAddEvent(true);
  };

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate.getDate()) : [];

  // Get upcoming events (next 7 days)
  const getUpcomingEvents = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    return events.filter(event => {
      const eventDate = new Date(event.date + 'T00:00:00');
      return eventDate >= today && eventDate <= nextWeek;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const upcomingEvents = getUpcomingEvents();

  // Total events in current month
  const monthEventCount = useMemo(() => {
    return events.filter(event => {
      const d = new Date(event.date + 'T00:00:00');
      return d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear();
    }).length;
  }, [events, currentDate]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: 'Good Morning', icon: Sun };
    if (hour < 18) return { text: 'Good Afternoon', icon: Sun };
    return { text: 'Good Evening', icon: Moon };
  };

  const greeting = getGreeting();
  const GreetingIcon = greeting.icon;

  return (
    <AnimatePresence>
      {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="calendar-modal-title"
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ type: 'spring', damping: 28, stiffness: 350 }}
          className="bg-white dark:bg-[#12131A] rounded-2xl shadow-2xl w-full max-w-[920px] max-h-[88vh] overflow-hidden border border-[#E5E7EB] dark:border-[#27272A]"
          onClick={e => e.stopPropagation()}
        >
          {/* ─── Header ─── */}
          <div className="bg-white dark:bg-[#12131A] border-b border-[#E5E7EB] dark:border-[#27272A] px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] rounded-xl flex items-center justify-center shadow-xs">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <h2 id="calendar-modal-title" className="text-base font-bold text-[#18181B] dark:text-white tracking-tight">Hiring & Interview Calendar</h2>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5 flex items-center gap-1.5">
                  <GreetingIcon className="h-3 w-3" />
                  <span>{greeting.text} &middot; {monthEventCount} event{monthEventCount !== 1 ? 's' : ''} scheduled this month</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close calendar"
              className="p-2 rounded-lg hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA] transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col lg:flex-row" style={{ height: 'calc(88vh - 74px)' }}>
            {/* ─── Calendar Grid ─── */}
            <div className="flex-1 p-5 overflow-y-auto">
              {/* Month Navigation */}
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-base font-bold text-[#18181B] dark:text-white tracking-tight">
                    {monthNames[currentDate.getMonth()]}
                    <span className="text-[#71717A] dark:text-[#A1A1AA] font-normal ml-2">{currentDate.getFullYear()}</span>
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={prevMonth}
                    className="w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white transition-all"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      setCurrentDate(new Date());
                      setSelectedDate(new Date());
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                      isToday(new Date().getDate()) && currentDate.getMonth() === new Date().getMonth()
                        ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] border-transparent'
                        : 'bg-[#F8F9FD] dark:bg-[#18181B] text-[#18181B] dark:text-white border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    onClick={nextMonth}
                    className="w-8 h-8 rounded-lg bg-[#F8F9FD] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white transition-all"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Day Headers */}
              <div className="grid grid-cols-7 mb-1">
                {dayNames.map((day, i) => (
                  <div
                    key={day}
                    className={`text-center text-[11px] font-mono font-semibold uppercase tracking-wider py-1.5 ${
                      i === 0 || i === 6
                        ? 'text-[#A1A1AA] dark:text-[#71717A]'
                        : 'text-[#71717A] dark:text-[#A1A1AA]'
                    }`}
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1">
                {/* Previous month trailing days */}
                {prevMonthDays.map(day => (
                  <div
                    key={`prev-${day}`}
                    className="aspect-square rounded-xl flex flex-col items-center justify-start pt-2 opacity-30"
                  >
                    <span className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
                      {day}
                    </span>
                  </div>
                ))}

                {/* Current month days */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const dayEvents = getEventsForDate(day);
                  const today = isToday(day);
                  const selected = isSelected(day);
                  const weekend = isWeekend(day);
                  const hovered = hoveredDay === day;

                  return (
                    <motion.button
                      key={day}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleDayClick(day)}
                      onMouseEnter={() => setHoveredDay(day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className={`aspect-square rounded-xl p-1 flex flex-col items-center justify-start pt-2 transition-all relative border ${
                        selected
                          ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] border-transparent shadow-xs'
                          : today
                            ? 'ring-1 ring-[#18181B] dark:ring-white bg-[#F8F9FD] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#27272A]'
                            : weekend
                              ? 'bg-[#F8F9FD]/40 dark:bg-[#161722]/40 border-transparent hover:border-[#E5E7EB] dark:hover:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                              : 'bg-transparent border-transparent hover:border-[#E5E7EB] dark:hover:border-[#27272A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                      }`}
                    >
                      <span
                        className={`text-xs font-semibold leading-none transition-colors ${
                          selected
                            ? 'text-white dark:text-[#18181B]'
                            : today
                              ? 'text-[#18181B] dark:text-white font-bold'
                              : weekend
                                ? 'text-[#A1A1AA] dark:text-[#71717A]'
                                : 'text-[#18181B] dark:text-white'
                        }`}
                      >
                        {day}
                      </span>

                      {/* Event dots */}
                      {dayEvents.length > 0 && (
                        <div className="flex gap-1 mt-1.5">
                          {dayEvents.slice(0, 3).map((event, idx) => (
                            <div
                              key={idx}
                              className={`w-1.5 h-1.5 rounded-full transition-transform ${
                                selected ? 'bg-white dark:bg-[#18181B]' : eventColorMap[event.color] || 'bg-[#18181B] dark:bg-white'
                              } ${hovered ? 'scale-125' : ''}`}
                            />
                          ))}
                          {dayEvents.length > 3 && (
                            <span className={`text-[8px] font-mono leading-none ${selected ? 'text-white dark:text-[#18181B]' : 'text-[#71717A] dark:text-[#A1A1AA]'}`}>
                              +{dayEvents.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </motion.button>
                  );
                })}

                {/* Next month trailing days */}
                {nextMonthDays.map(day => (
                  <div
                    key={`next-${day}`}
                    className="aspect-square rounded-xl flex flex-col items-center justify-start pt-2 opacity-30"
                  >
                    <span className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
                      {day}
                    </span>
                  </div>
                ))}
              </div>

              {/* ─── Upcoming Events Strip ─── */}
              {upcomingEvents.length > 0 && (
                <div className="mt-5 pt-4 border-t border-[#E5E7EB] dark:border-[#27272A]">
                  <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-2.5 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3" />
                    <span>Upcoming Deadlines & Interviews (7 Days)</span>
                  </h4>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                    {upcomingEvents.slice(0, 5).map(event => {
                      const eventType = eventTypes.find(t => t.id === event.type);
                      const Icon = eventType?.icon || Star;
                      return (
                        <div
                          key={event.id}
                          className="flex-shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD] dark:bg-[#18181B]"
                        >
                          <div className="w-6 h-6 rounded-lg bg-white dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center text-[#18181B] dark:text-white">
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#18181B] dark:text-white truncate max-w-[130px]">{event.title}</p>
                            <p className="text-[10px] font-mono text-[#71717A] dark:text-[#A1A1AA]">
                              {new Date(event.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              {event.time && ` · ${event.time}`}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* ─── Side Panel ─── */}
            <div className="w-full lg:w-[320px] border-t lg:border-t-0 lg:border-l border-[#E5E7EB] dark:border-[#27272A] bg-[#F8F9FD]/60 dark:bg-[#14151E] flex flex-col overflow-hidden">
              {selectedDate ? (
                <div className="flex flex-col h-full overflow-hidden">
                  {/* Date Header */}
                  <div className="px-5 pt-4 pb-3 border-b border-[#E5E7EB] dark:border-[#27272A]">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                          {selectedDate.toLocaleDateString('en-US', { weekday: 'long' })}
                        </p>
                        <p className="text-xl font-bold text-[#18181B] dark:text-white mt-0.5">
                          {selectedDate.getDate()}
                          <span className="text-xs font-normal text-[#71717A] dark:text-[#A1A1AA] ml-1.5">
                            {selectedDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                          </span>
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setShowAddEvent(true);
                          setEditingEvent(null);
                          setNewEvent({ title: '', time: '', type: 'reminder', description: '' });
                        }}
                        className="w-8 h-8 rounded-xl flex items-center justify-center bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] shadow-xs transition-all"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {selectedDateEvents.length > 0 && (
                      <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-1">
                        {selectedDateEvents.length} event{selectedDateEvents.length !== 1 ? 's' : ''} scheduled
                      </p>
                    )}
                  </div>

                  {/* Scrollable Content */}
                  <div className="flex-1 overflow-y-auto px-5 py-4">
                    {/* Add/Edit Event Form */}
                    <AnimatePresence>
                      {showAddEvent && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="mb-4"
                        >
                          <div className="p-3.5 bg-white dark:bg-[#18181B] rounded-xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs">
                            <h5 className="text-[11px] font-mono uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA] mb-2.5 flex items-center gap-1.5">
                              {editingEvent ? (
                                <><Edit2 className="h-3 w-3" /> Edit Scheduled Event</>
                              ) : (
                                <><Plus className="h-3 w-3" /> New Scheduled Event</>
                              )}
                            </h5>
                            <div className="space-y-2">
                              <input
                                type="text"
                                placeholder="Event title"
                                value={newEvent.title}
                                onChange={e => setNewEvent({ ...newEvent, title: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl bg-[#F8F9FD] dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                                autoFocus
                              />
                              <input
                                type="time"
                                value={newEvent.time}
                                onChange={e => setNewEvent({ ...newEvent, time: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl bg-[#F8F9FD] dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] text-xs text-[#18181B] dark:text-white focus:outline-none focus:border-[#18181B] dark:focus:border-white transition-all"
                              />
                              <div className="grid grid-cols-2 gap-1.5">
                                {eventTypes.map(type => {
                                  const Icon = type.icon;
                                  const isActive = newEvent.type === type.id;
                                  return (
                                    <button
                                      key={type.id}
                                      type="button"
                                      onClick={() => setNewEvent({ ...newEvent, type: type.id as CalendarEvent['type'] })}
                                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                                        isActive
                                          ? 'bg-[#18181B] dark:bg-white text-white dark:text-[#18181B] border-transparent shadow-xs'
                                          : 'bg-white dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border-[#E5E7EB] dark:border-[#27272A] hover:border-[#18181B] dark:hover:border-white'
                                      }`}
                                    >
                                      <Icon className="h-3 w-3" />
                                      <span>{type.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              <textarea
                                placeholder="Description (optional)"
                                value={newEvent.description}
                                onChange={e => setNewEvent({ ...newEvent, description: e.target.value })}
                                rows={2}
                                className="w-full px-3 py-2 rounded-xl bg-[#F8F9FD] dark:bg-[#12131A] border border-[#E5E7EB] dark:border-[#27272A] text-xs text-[#18181B] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#18181B] dark:focus:border-white resize-none transition-all"
                              />
                              <div className="flex gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={handleAddEvent}
                                  disabled={!newEvent.title.trim()}
                                  className="flex-1 py-2 rounded-xl text-xs font-semibold transition-all bg-[#18181B] hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-[#18181B] shadow-xs disabled:opacity-40"
                                >
                                  {editingEvent ? 'Update' : 'Schedule Event'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowAddEvent(false);
                                    setEditingEvent(null);
                                  }}
                                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#F4F4F5] dark:bg-[#27272A] text-[#18181B] dark:text-white hover:bg-[#E4E4E7] dark:hover:bg-[#3F3F46] transition-all"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Events List */}
                    {selectedDateEvents.length > 0 ? (
                      <div className="space-y-2">
                        {selectedDateEvents.map((event, idx) => {
                          const eventType = eventTypes.find(t => t.id === event.type);
                          const Icon = eventType?.icon || Star;
                          return (
                            <motion.div
                              key={event.id}
                              layout
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.04 }}
                              className="group p-3 bg-white dark:bg-[#18181B] rounded-xl border border-[#E5E7EB] dark:border-[#27272A] shadow-xs hover:border-[#18181B] dark:hover:border-white transition-all"
                            >
                              <div className="flex items-start gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-[#F8F9FD] dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center flex-shrink-0 text-[#18181B] dark:text-white">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h5 className="text-xs font-bold text-[#18181B] dark:text-white leading-tight">{event.title}</h5>
                                  {event.time && (
                                    <p className="text-[11px] font-mono text-[#71717A] dark:text-[#A1A1AA] flex items-center gap-1 mt-1">
                                      <Clock className="h-3 w-3" />
                                      <span>{event.time}</span>
                                    </p>
                                  )}
                                  {event.description && (
                                    <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-1 leading-relaxed">{event.description}</p>
                                  )}
                                </div>
                              </div>
                              {/* Action buttons */}
                              {!event.id.startsWith('auto-interview-') && (
                              <div className="flex gap-2 mt-2 pt-2 border-t border-[#E5E7EB] dark:border-[#27272A] opacity-80 lg:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => handleEditEvent(event)}
                                  className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F4F4F5] dark:bg-[#27272A] text-[11px] font-medium text-[#18181B] dark:text-white hover:bg-[#E4E4E7] transition-all"
                                >
                                  <Edit2 className="h-3 w-3" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEvent(event.id)}
                                  className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-[11px] font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-100 transition-all"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>Delete</span>
                                </button>
                              </div>
                              )}
                              {event.id.startsWith('auto-interview-') && (
                                <div className="mt-2 pt-1.5 border-t border-[#E5E7EB] dark:border-[#27272A]">
                                  <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">Synced from Pipeline</span>
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : !showAddEvent ? (
                      <div className="text-center py-8">
                        <div className="w-10 h-10 bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center mx-auto mb-2 text-[#71717A] dark:text-[#A1A1AA]">
                          <CalendarIcon className="h-5 w-5" />
                        </div>
                        <p className="text-xs font-semibold text-[#18181B] dark:text-white">No events scheduled</p>
                        <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">Click + to schedule an interview or reminder</p>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full py-12 px-6 text-center">
                  <div className="w-10 h-10 bg-[#F8F9FD] dark:bg-[#18181B] rounded-xl border border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-center mb-2 text-[#71717A] dark:text-[#A1A1AA]">
                    <CalendarIcon className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-[#18181B] dark:text-white">
                    Select a date
                  </p>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                    Click any day on the calendar grid to inspect events
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
      )}
    </AnimatePresence>
  );
}
