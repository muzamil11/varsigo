'use client';

import { Moon, Sun } from 'lucide-react';
import React from 'react';

import { useThemeStore } from '@/store/themeStore';

/** The icon is chosen in CSS from the <html> class, so it is right on first
 *  paint even before the stored theme has been read. */
export function ThemeToggle() {
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch between light and dark theme"
      className="flex h-10 w-10 items-center justify-center rounded-control text-foreground hover:bg-inset"
    >
      <Sun size={19} className="hidden dark:block" aria-hidden />
      <Moon size={19} className="dark:hidden" aria-hidden />
    </button>
  );
}
