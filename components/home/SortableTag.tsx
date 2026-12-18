'use client';

import { useEffect, useState } from 'react';
import {
    closestCenter, DndContext, DragOverlay, KeyboardSensor, PointerSensor, useSensor, useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Icons } from '@/components/ui/Icon';
import { TagButton, TagList, type Tag, type TagListProps } from './TagList';

interface SortableTagListProps extends TagListProps {
    justAddedTag: boolean;
    onJustAddedTagHandled: () => void;
    onTagDelete: (tagId: string) => void;
    onReorderTags: (tags: Tag[]) => void;
}

export function SortableTagList({
    justAddedTag,
    onJustAddedTagHandled,
    onTagDelete,
    onReorderTags,
    ...listProps
}: SortableTagListProps) {
    const { tags, selectedTag, onTagSelect } = listProps;
    const [activeId, setActiveId] = useState<string | number | null>(null);
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    useEffect(() => {
        if (justAddedTag) onJustAddedTagHandled();
    }, [justAddedTag, onJustAddedTagHandled]);

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        setActiveId(null);
        const from = tags.findIndex(tag => tag.id === active.id);
        const to = tags.findIndex(tag => tag.id === over?.id);
        if (from >= 0 && to >= 0 && from !== to) onReorderTags(arrayMove(tags, from, to));
    };
    const activeTag = tags.find(tag => tag.id === activeId);

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={event => setActiveId(event.active.id)}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setActiveId(null)}
        >
            <SortableContext items={tags} strategy={rectSortingStrategy}>
                <TagList
                    {...listProps}
                    showTagManager
                    renderTag={tag => (
                        <SortableTag
                            key={tag.id}
                            tag={tag}
                            selected={selectedTag === tag.id}
                            onSelect={() => onTagSelect(tag.id)}
                            onDelete={() => onTagDelete(tag.id)}
                        />
                    )}
                />
            </SortableContext>
            <DragOverlay>
                {activeTag && (
                    <span className="rounded-[var(--radius-full)] bg-[var(--accent-color)] px-6 py-2.5 text-sm font-semibold text-white shadow-xl">
                        {activeTag.label}
                    </span>
                )}
            </DragOverlay>
        </DndContext>
    );
}

function SortableTag({ tag, selected, onSelect, onDelete }: {
    tag: Tag;
    selected: boolean;
    onSelect: () => void;
    onDelete: () => void;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: tag.id });
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 1,
        opacity: isDragging ? 0.3 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className={`relative flex-shrink-0 ${isDragging ? '' : 'animate-jiggle'}`}
        >
            <TagButton selected={selected} onClick={onSelect}>{tag.label}</TagButton>
            <button
                type="button"
                aria-label={`删除${tag.label}标签`}
                onClick={onDelete}
                className="absolute -top-2 -right-2 z-20 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
            >
                <Icons.X size={14} />
            </button>
        </div>
    );
}
