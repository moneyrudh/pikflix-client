// components/SearchResults.tsx
import React, { useRef } from 'react';
import { Content, ContentType, getAuthorShort, getContentImageUrl, isWatchItem, getContentKey, getContentTitle, getContentYear, seenWord } from '@/types/content';
import { useLibrary } from '@/lib/LibraryContext';
import ContentCard from './ContentCard';
import ContentCardSkeleton from './ContentCardSkeleton';

interface SearchResultsProps {
    items: Content[] | null;
    isLoading: boolean;
    selectedItemKey?: string | null;
    onItemClick: (itemKey: string) => void;
    showContentType?: boolean;
    gridClassName?: string; // column layout; defaults to the search page's 1/2/3 columns
}

// Minimum gap between card entrances. Picks resolve concurrently, so several often arrive in
// the same frame; spacing them out makes them flow in instead of popping in together.
const CARD_STAGGER_MS = 90;

const SearchResults: React.FC<SearchResultsProps> = ({ items, isLoading, selectedItemKey, onItemClick, showContentType = false, gridClassName = 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6' }) => {
    // Each card's entrance delay is fixed the first time it renders, by booking the next free
    // slot on a timeline. Stored per item key so re-renders never change (or replay) it.
    const entranceRef = useRef<{ delays: Map<string, number>; lastSlot: number }>({ delays: new Map(), lastSlot: 0 });
    const library = useLibrary();

    const getEntranceDelay = (key: string): number => {
        const entrance = entranceRef.current;
        let delay = entrance.delays.get(key);
        if (delay === undefined) {
            const now = performance.now();
            const slot = Math.max(now, entrance.lastSlot + CARD_STAGGER_MS);
            entrance.lastSlot = slot;
            delay = slot - now;
            entrance.delays.set(key, delay);
        }
        return delay;
    };

    const loadedCount = items?.length || 0;
    const placeholdersNeeded = isLoading ? Math.max(0, 9 - loadedCount) : 0;

    if (isLoading && loadedCount === 0) {
        return (
            <div className={`w-full grid ${gridClassName} pt-8 animate-fade-in mb-10`}>
                {Array.from({ length: 9 }).map((_, index) => (
                    <ContentCardSkeleton key={`skeleton-${index}`} />
                ))}
            </div>
        );
    }

    if (!items || items.length === 0) {
        return null;
    }

    return (
        <div className={`w-full grid ${gridClassName} pt-8 animate-fade-in mb-10`}>
            {items.map((item) => {
                const itemKey = getContentKey(item);
                return (
                <div
                    key={itemKey}
                    className="animate-card-in"
                    style={{ animationDelay: `${getEntranceDelay(itemKey)}ms` }}
                >
                    <ContentCard
                        title={getContentTitle(item)}
                        imageUrl={getContentImageUrl(item)}
                        year={getContentYear(item)}
                        byline={isWatchItem(item) ? undefined : getAuthorShort(item)}
                        textCover={!isWatchItem(item)}
                        coverKicker={item.content_type === ContentType.PAPER ? item.venue ?? undefined : undefined}
                        citationCount={item.content_type === ContentType.PAPER ? item.citation_count ?? undefined : undefined}
                        voteAverage={isWatchItem(item) ? item.vote_average : undefined}
                        hasTrailer={isWatchItem(item) && !!item.trailer}
                        reason={item.reason}
                        contentType={showContentType ? item.content_type : undefined}
                        isSelected={itemKey === selectedItemKey}
                        onClick={() => onItemClick(itemKey)}
                        library={library.stateOf(item)}
                        seenWord={seenWord(item)}
                        onToggleSaved={() => library.toggleSaved(item)}
                        onToggleSeen={() => library.toggleSeen(item)}
                    />
                </div>
                );
            })}

            {Array.from({ length: placeholdersNeeded }).map((_, index) => (
                <ContentCardSkeleton key={`remaining-skeleton-${index}`} />
            ))}
        </div>
    );
};

export default SearchResults;
