/**
 * Navbar.jsx
 * 
 * Top navigation bar with tab-based navigation between the main features.
 * Includes app logo, navigation tabs, and theme toggle.
 */

import { motion } from 'framer-motion';
import ThemeToggle from './ThemeToggle';

const tabs = [
  { id: 'builder',     label: 'Regex Builder' },
  { id: 'visualizer',  label: 'Automata Viz' },
  { id: 'generator',   label: 'String Gen' },
  { id: 'equivalence', label: 'Equivalence' },
  { id: 'steps',       label: 'Step-by-Step' },
];

export default function Navbar({ activeTab, onTabChange }) {
  return (
    <nav className="sticky top-0 z-50 backdrop-blur-2xl bg-white/70 dark:bg-[#1c1c1e]/70 border-b border-black/5 dark:border-white/10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            {/* <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center shadow-sm">
              <span className="text-white text-base font-bold font-sans">TAFL</span>
            </div> */}
            <div>
              <h1 className="text-lg font-bold text-black dark:text-white tracking-tight leading-none">
                RegexLab
              </h1>
              <p className="text-[10px] text-surface-500 dark:text-surface-400 font-medium tracking-wide uppercase mt-0.5">
                Automata Analyzer
              </p>
            </div>
          </div>
          {/* Tabs */}
          <div className="hidden md:flex items-center gap-1 bg-surface-100/50 dark:bg-surface-800/50 rounded-xl p-1 backdrop-blur-md border border-black/5 dark:border-white/5">
            {tabs.map(tab => (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                className={`relative px-4 py-1.5 text-sm font-medium rounded-lg transition-colors duration-200 ${
                  activeTab === tab.id
                    ? 'text-black dark:text-white'
                    : 'text-surface-500 dark:text-surface-400 hover:text-black dark:hover:text-white'
                }`}
              >
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-white dark:bg-surface-600 rounded-lg shadow-sm border border-black/5 dark:border-none"
                    transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {tab.label}
                </span>
              </button>
            ))}
          </div>

          {/* Mobile dropdown */}
          <div className="md:hidden flex items-center gap-2">
            <select
              value={activeTab}
              onChange={(e) => onTabChange(e.target.value)}
              className="bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 border border-surface-200 dark:border-surface-700 rounded-xl px-3 py-2 text-sm font-medium"
            >
              {tabs.map(tab => (
                <option key={tab.id} value={tab.id}>
                  {tab.label}
                </option>
              ))}
            </select>
          </div>

          {/* Theme Toggle */}
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
