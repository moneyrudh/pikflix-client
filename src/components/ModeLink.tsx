'use client';
// components/ModeLink.tsx
// The ways to the app's other places (Search, Chat, Library), as icons at the start of the theme picker's
// capsule, so the header's controls stay together. Chat is accent-tinted from search (an invitation); the
// rest are quiet.
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const PLACES = [
  { href: '/', label: 'Search', icon: <path d="M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" /> },
  { href: '/chat', label: 'Chat', icon: <path d="M7.9 20A9 9 0 104 16.1L2 22z" /> },
  { href: '/library', label: 'Library', icon: <path d="M6 3h12v18l-6-4-6 4z" /> },
];

const ModeLink: React.FC = () => {
  const pathname = usePathname();
  const here = pathname.startsWith('/chat') ? '/chat' : pathname.startsWith('/library') ? '/library' : '/';
  return (
    <>
      {PLACES.filter(place => place.href !== here).map(place => (
        <Link
          key={place.href}
          href={place.href}
          aria-label={place.label}
          title={place.label}
          className={`mode-link flex h-8 w-8 items-center justify-center ${here === '/' && place.href === '/chat' ? 'text-theme-primary' : 'text-theme-text-muted'}`}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {place.icon}
          </svg>
        </Link>
      ))}
    </>
  );
};

export default ModeLink;
