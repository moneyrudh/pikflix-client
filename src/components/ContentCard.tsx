// components/ContentCard.tsx
import React from 'react';
import Image from 'next/image';
import ContentPlaceholder from './ContentPlaceholder';
import TypographicCover from './TypographicCover';
import { ContentType, LibraryState, Rating } from '@/types/content';

interface ContentCardProps {
  title: string;
  imageUrl: string | null;   // poster, or a book's cover
  year: number | null;
  byline?: string;           // a book's authors, shown where movies show their type
  textCover?: boolean;       // books and papers without a cover get a typographic one instead of the placeholder
  coverKicker?: string;      // small heading on the typographic cover (a paper's venue)
  citationCount?: number;    // papers: shown where movies show their rating
  voteAverage?: number;
  contentType?: ContentType;
  hasTrailer?: boolean;
  reason?: string;
  isSelected?: boolean;
  onClick: () => void;
  // The user's library: a "✓ Seen · Loved" badge, and Save / Seen buttons that appear on hover
  library?: LibraryState;
  seenWord?: 'Seen' | 'Read';
  onToggleSaved?: () => void;
  onToggleSeen?: () => void;
}

const RATING_WORDS: Record<Rating, string> = { [Rating.LOVED]: 'Loved', [Rating.LIKED]: 'Liked', [Rating.NOT_FOR_ME]: 'Not for me' };

function ActionButton({ label, active, onPress, alwaysOnTouch = false, children }: {
  label: string; active: boolean; onPress: () => void; alwaysOnTouch?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={e => { e.stopPropagation(); onPress(); }}
      onKeyDown={e => e.stopPropagation()}
      className={`flex h-[34px] w-[34px] items-center justify-center rounded-[10px] backdrop-blur-md transition-all duration-200 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 ${
        alwaysOnTouch ? '[@media(hover:none)]:opacity-100' : ''
      } ${active ? 'bg-theme-primary text-theme-background' : 'bg-black/55 text-white hover:bg-black/70'}`}
    >
      {children}
    </button>
  );
}

const ContentCard: React.FC<ContentCardProps> = ({
  title,
  imageUrl,
  year,
  byline,
  textCover = false,
  coverKicker,
  citationCount,
  voteAverage,
  contentType,
  hasTrailer = false,
  reason,
  isSelected = false,
  onClick,
  library,
  seenWord = 'Seen',
  onToggleSaved,
  onToggleSeen,
}) => {
  // Format rating to one decimal place if available
  const rating = voteAverage ? voteAverage.toFixed(1) : null;
  const citations = citationCount != null
    ? `${new Intl.NumberFormat('en-US', { notation: 'compact' }).format(citationCount)} cited`
    : null;
  
  
  const handleClick = () => {
    onClick();
  };
  
  return (
    <div 
      className={`bg-theme-surface rounded-lg overflow-hidden shadow-md h-full transition-all duration-300 hover:shadow-xl transform hover:-translate-y-1 group cursor-pointer ${
        isSelected
          ? 'ring-2 ring-theme-primary -translate-y-1 scale-[1.03] shadow-xl shadow-theme-primary/20'
          : ''
      }`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <div className="relative aspect-[2/3] w-full">
        {/* Library: Save / Seen buttons on hover (the bookmark stays visible on touch screens) */}
        {(onToggleSaved || onToggleSeen) && (
          <div className="absolute top-3 right-3 z-20 flex gap-1.5">
            {onToggleSaved && (
              <ActionButton label={library?.saved ? 'Remove from saved' : 'Save'} active={!!library?.saved} onPress={onToggleSaved} alwaysOnTouch>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill={library?.saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
              </ActionButton>
            )}
            {onToggleSeen && (
              <ActionButton label={library?.seen ? `Mark as not ${seenWord.toLowerCase()}` : `Mark as ${seenWord.toLowerCase()}`} active={!!library?.seen} onPress={onToggleSeen}>
                {library?.seen ? (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                )}
              </ActionButton>
            )}
          </div>
        )}

        {/* Trailer available - plays from the details panel */}
        {hasTrailer && (
          <span className="absolute top-3 left-3 z-10 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/50 backdrop-blur-sm text-white text-[10px] font-medium tracking-wider uppercase">
            <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.344-5.891a1.5 1.5 0 000-2.538L6.3 2.841z" />
            </svg>
            Trailer
          </span>
        )}

        {imageUrl || textCover ? (
          <>
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={title}
                fill
                className={`object-cover transition-[filter] duration-300 ${library?.seen ? 'saturate-[0.7] brightness-[0.8]' : ''}`}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              />
            ) : (
              <div className="absolute inset-0">
                {/* No author on the card's cover: the overlay below already shows it */}
                <TypographicCover title={title} kicker={coverKicker} />
              </div>
            )}
            {/* Gradient overlay - subtle by default, stronger on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-70 group-hover:opacity-90 transition-opacity duration-300"></div>
            
            {/* Text container - positioned at bottom with padding */}
            <div className="absolute bottom-0 left-0 right-0 p-4 transform translate-y-0 group-hover:translate-y-0 transition-transform duration-300">
              {/* A typographic cover already shows the title; repeating it would collide with long titles */}
              {imageUrl && <h3 className="font-bold text-white text-lg tracking-tight mb-1 drop-shadow-sm line-clamp-3">{title}</h3>}
              
              {/* Year and rating row with flex layout */}
              <div className="flex justify-between items-center">
                <span className="text-gray-200 text-xs font-medium tracking-wider drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  {year}{byline ? <> · {byline}</> : contentType && <> · {contentType === ContentType.SHOW ? 'Show' : 'Movie'}</>}
                  {/* Already seen: "· ✓ Loved", or "· ✓ Seen" when unrated */}
                  {library?.seen && (
                    <span className="whitespace-nowrap">
                      {' · '}
                      <svg className="mb-px mr-0.5 inline h-3 w-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                      {library.rating !== null ? RATING_WORDS[library.rating] : seenWord}
                    </span>
                  )}
                </span>
                
                {rating && (
                  <span className="text-gray-200 text-xs font-medium bg-black/40 px-2 py-0.5 rounded-md flex items-center">
                    <svg className="w-3 h-3 text-yellow-400 mr-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
                    </svg>
                    {rating}
                  </span>
                )}
                {citations && (
                  <span className="text-gray-200 text-xs font-medium bg-black/40 px-2 py-0.5 rounded-md">{citations}</span>
                )}
              </div>

              {/* Why Claude picked it: expands on hover (grid rows animate 0fr -> 1fr) */}
              {reason && (
                <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out">
                  <div className="overflow-hidden">
                    <p className="pt-2 text-gray-100 text-xs leading-snug line-clamp-3 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                      {reason}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <ContentPlaceholder title={title} />
        )}
      </div>
    </div>
  );
};

export default ContentCard;