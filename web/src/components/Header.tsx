'use client';

import { ChevronDown, GraduationCap, Inbox, LogOut, Menu, Pencil, Search, Shield, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';

import { signOutGoogle } from '@/features/auth/google';
import { useAuthStore } from '@/store/authStore';
import { APP_CONTAINER_CLASS } from './Layout';
import { NAV_LINKS } from './navigation';
import { SignInLink } from './SignInLink';
import { ThemeToggle } from './ThemeToggle';

type OpenMenu = 'nav' | 'account' | null;

const MENU_ITEM =
  'flex min-h-11 w-full items-center gap-2.5 rounded-control px-3 text-left text-[0.9375rem] hover:bg-inset';

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState<OpenMenu>(null);
  const headerRef = useRef<HTMLElement>(null);
  const navButton = useRef<HTMLButtonElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const signedIn = useAuthStore((s) => s.isAuthenticated());
  const isAdmin = useAuthStore((s) => s.isAdmin()) && hasHydrated;
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(null);
      (open === 'nav' ? navButton : accountButton).current?.focus();
    };
    const onPointer = (event: MouseEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const close = () => setOpen(null);

  const signOut = async () => {
    close();
    await signOutGoogle();
    logout();
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-line bg-card"
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-control focus:bg-accent focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <div className={`${APP_CONTAINER_CLASS} flex h-16 items-center gap-2`}>
        <Link href="/" className="mr-2 flex shrink-0 items-center gap-2.5 rounded-control lg:mr-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-control bg-linear-to-br from-navy to-accent">
            <GraduationCap size={20} className="text-white" aria-hidden />
          </span>
          <span className="text-lg font-bold tracking-tight text-foreground max-[22.5rem]:sr-only">
            NEDHub
          </span>
        </Link>

        <nav aria-label="Main" className="hidden h-full items-stretch gap-5 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center border-b-2 pt-0.5 text-[0.9375rem] ${
                  active
                    ? 'border-link font-semibold text-foreground'
                    : 'border-transparent text-muted hover:text-foreground'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Link
            href="/search"
            aria-label="Search"
            className="flex h-10 w-10 items-center justify-center rounded-control text-foreground hover:bg-inset"
          >
            <Search size={19} aria-hidden />
          </Link>
          <ThemeToggle />

          {hasHydrated && !signedIn && pathname !== '/login' && (
            <SignInLink
              onNavigate={close}
              className="ml-1 inline-flex min-h-10 items-center rounded-control bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-strong"
            >
              Sign in
            </SignInLink>
          )}

          {hasHydrated && signedIn && (
            <div className="relative">
              <button
                ref={accountButton}
                type="button"
                onClick={() => setOpen(open === 'account' ? null : 'account')}
                aria-expanded={open === 'account'}
                aria-controls="account-menu"
                aria-label="Your account"
                className="flex h-10 items-center gap-1.5 rounded-control px-1.5 hover:bg-inset"
              >
                <span
                  aria-hidden
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-link"
                >
                  {(user?.name || user?.email || '?').charAt(0).toUpperCase()}
                </span>
                <ChevronDown size={15} className="hidden text-muted sm:block" aria-hidden />
              </button>
              {open === 'account' && (
                <div
                  id="account-menu"
                  className="absolute right-0 top-full mt-2 w-64 rounded-surface border border-line bg-card p-1.5 shadow-xl"
                >
                  <div className="mb-1 border-b border-line px-3 pb-2.5 pt-1.5">
                    <p className="truncate font-semibold text-foreground">
                      {user?.name ?? 'Signed in'}
                    </p>
                    <p className="truncate text-sm text-muted">{user?.email}</p>
                  </div>
                  <Link href="/submissions" onClick={close} className={MENU_ITEM}>
                    <Inbox size={16} className="text-muted" aria-hidden />
                    My submissions
                  </Link>
                  <Link href="/onboarding-name" onClick={close} className={MENU_ITEM}>
                    <Pencil size={16} className="text-muted" aria-hidden />
                    Edit display name
                  </Link>
                  {isAdmin && (
                    <Link href="/admin" onClick={close} className={MENU_ITEM}>
                      <Shield size={16} className="text-muted" aria-hidden />
                      Admin
                    </Link>
                  )}
                  <button type="button" onClick={signOut} className={MENU_ITEM}>
                    <LogOut size={16} className="text-muted" aria-hidden />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            ref={navButton}
            type="button"
            onClick={() => setOpen(open === 'nav' ? null : 'nav')}
            aria-label="Menu"
            aria-expanded={open === 'nav'}
            aria-controls="mobile-menu"
            className="flex h-10 w-10 items-center justify-center rounded-control text-foreground hover:bg-inset lg:hidden"
          >
            {open === 'nav' ? <X size={21} aria-hidden /> : <Menu size={21} aria-hidden />}
          </button>
        </div>
      </div>

      {open === 'nav' && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y border-line bg-card shadow-xl lg:hidden"
        >
          <ul className={`${APP_CONTAINER_CLASS} grid gap-x-4 py-3 sm:grid-cols-2`}>
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={close}
                  aria-current={isActive(link.href) ? 'page' : undefined}
                  className={`flex min-h-12 items-center rounded-control px-3 ${
                    isActive(link.href)
                      ? 'bg-accent-soft font-semibold text-link'
                      : 'text-foreground hover:bg-inset'
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
