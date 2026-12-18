'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Icons } from '@/components/ui/Icon';

export interface Tag {
    id: string;
    label: string;
    value: string;
}

export interface TagListProps {
    tags: Tag[];
    selectedTag: string;
    onTagSelect: (tagId: string) => void;
    recommendTag?: {
        label: string;
        isSelected: boolean;
        onSelect: () => void;
    };
}

export function TagButton({ selected, onClick, children }: {
    selected: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={`flex items-center gap-1.5 rounded-[var(--radius-full)] px-6 py-2.5 text-sm font-semibold
                whitespace-nowrap transition-all cursor-pointer select-none ${selected
                    ? 'bg-[var(--accent-color)] text-white shadow-md scale-105'
                    : 'bg-[var(--glass-bg)] backdrop-blur-xl text-[var(--text-color)] border border-[var(--glass-border)] hover:border-[var(--accent-color)] hover:scale-105'
                }`}
        >
            {children}
        </button>
    );
}

export function TagList({
    tags,
    selectedTag,
    onTagSelect,
    recommendTag,
    showTagManager = false,
    renderTag,
}: TagListProps & {
    showTagManager?: boolean;
    renderTag?: (tag: Tag) => ReactNode;
}) {
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (!container || showTagManager) return;

        const handleWheel = (event: WheelEvent) => {
            if (container.scrollWidth > container.clientWidth &&
                Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
                event.preventDefault();
                container.scrollLeft += event.deltaY;
            }
        };

        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => container.removeEventListener('wheel', handleWheel);
    }, [showTagManager]);

    return (
        <div
            ref={scrollContainerRef}
            className={`mb-8 flex items-center gap-3 pb-3 pt-2 px-1 scrollbar-hide ${showTagManager
                ? 'flex-wrap overflow-visible'
                : 'overflow-x-auto'
            }`}
        >
            {recommendTag && (
                <div className="flex-shrink-0">
                    <TagButton selected={recommendTag.isSelected} onClick={recommendTag.onSelect}>
                        <Icons.Sparkles size={14} />
                        {recommendTag.label}
                    </TagButton>
                </div>
            )}
            {tags.map(tag => renderTag ? renderTag(tag) : (
                <div key={tag.id} className="flex-shrink-0">
                    <TagButton selected={selectedTag === tag.id} onClick={() => onTagSelect(tag.id)}>
                        {tag.label}
                    </TagButton>
                </div>
            ))}
        </div>
    );
}
