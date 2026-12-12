import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: 'class',
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./contexts/**/*.{js,ts,jsx,tsx,mdx}",
    "./sections/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        // Candidate Portal Theme (Teal/Cyan)
        candidate: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        },
        // Admin Portal Theme (Slate)
        admin: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        },
        // Landing page warm neutrals
        landing: {
          bg: '#faf8f5',
          'bg-alt': '#f5f0eb',
          surface: '#fefcf9',
          border: '#ede5db',
          'border-light': '#e8e0d8',
          muted: '#f7f3ee',
        },
        // Candidate Portal Warm Paper Palette (Anti-Glare Reference Palette)
        paper: {
          bg: '#F6F5F0',
          surface: '#FCFBF9',
          elevated: '#EDEAE5',
          border: '#EBE8E1',
          text: '#1A1915',
          muted: '#787570',
        },
      },
    },
  },
  plugins: [],
};
export default config;

