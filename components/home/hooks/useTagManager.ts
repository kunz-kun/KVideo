import { useState, useEffect } from 'react';
import { DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import type { Tag } from '../SortableTag';

const DEFAULT_TAG = { id: 'popular', label: '热门', value: '热门' };

const STORAGE_KEY_PREFIX = 'kvideo_custom_tags_';

const ensureDefaultTag = (tags: Tag[]) => {
    if (tags.some((tag) => tag.id === DEFAULT_TAG.id || tag.value === DEFAULT_TAG.value)) {
        return tags.map((tag) =>
            tag.id === DEFAULT_TAG.id || tag.value === DEFAULT_TAG.value
                ? { ...DEFAULT_TAG, ...tag, id: DEFAULT_TAG.id, value: DEFAULT_TAG.value }
                : tag
        );
    }

    return [DEFAULT_TAG, ...tags];
};

export function useTagManager() {
    const [contentType, setContentTypeState] = useState<'movie' | 'tv'>(() => {
        if (typeof window === 'undefined') return 'movie';
        const saved = localStorage.getItem('kvideo_default_content_type');
        return saved === 'tv' ? 'tv' : 'movie';
    });
    const [selectedTag, setSelectedTag] = useState(DEFAULT_TAG.id);
    const [tags, setTags] = useState<Tag[]>([DEFAULT_TAG]);
    const [reloadCount, setReloadCount] = useState(0);
    const [isLoadingTags, setIsLoadingTags] = useState(false);
    const [newTagInput, setNewTagInput] = useState('');
    const [showTagManager, setShowTagManager] = useState(false);
    const [justAddedTag, setJustAddedTag] = useState(false);

    // Persist content type preference
    useEffect(() => {
        localStorage.setItem('kvideo_default_content_type', contentType);
    }, [contentType]);

    const storageKey = `${STORAGE_KEY_PREFIX}${contentType}`;

    const setContentType = (nextType: 'movie' | 'tv') => {
        if (nextType === contentType) return;
        setSelectedTag(DEFAULT_TAG.id);
        setTags([DEFAULT_TAG]);
        setIsLoadingTags(true);
        setContentTypeState(nextType);
    };

    useEffect(() => {
        const controller = new AbortController();

        const loadTags = async () => {
            const saved = localStorage.getItem(storageKey);
            if (saved) {
                try {
                    const parsedTags = JSON.parse(saved);
                    setTags(Array.isArray(parsedTags) ? ensureDefaultTag(parsedTags) : [DEFAULT_TAG]);
                    setIsLoadingTags(false);
                    return;
                } catch (error) {
                    console.error('Failed to parse saved tags', error);
                }
            }

            setIsLoadingTags(true);
            try {
                const response = await fetch(`/api/douban/tags?type=${contentType}`, {
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error(`Failed to fetch tags: ${response.status}`);

                const { tags: labels } = await response.json();
                if (controller.signal.aborted || localStorage.getItem(storageKey) !== saved) return;
                if (!Array.isArray(labels)) throw new Error('Invalid Douban tags');

                const mappedTags = labels.map((label: string) => ({
                    id: label === '热门' ? 'popular' : `tag_${label}`,
                    label,
                    value: label,
                }));
                setTags(ensureDefaultTag(mappedTags));
            } catch (error) {
                if (!controller.signal.aborted) {
                    console.error('Fetch tags error:', error);
                    if (localStorage.getItem(storageKey) === saved) setTags([DEFAULT_TAG]);
                }
            } finally {
                if (!controller.signal.aborted) setIsLoadingTags(false);
            }
        };

        void loadTags();
        return () => controller.abort();
    }, [contentType, storageKey, reloadCount]);

    const saveTags = (newTags: Tag[]) => {
        setTags(newTags);
        localStorage.setItem(storageKey, JSON.stringify(newTags));
    };

    const handleAddTag = () => {
        if (!newTagInput.trim()) return;
        const newTag = {
            id: `custom_${Date.now()}`,
            label: newTagInput.trim(),
            value: newTagInput.trim(),
        };
        saveTags([...tags, newTag]);
        setNewTagInput('');
        setJustAddedTag(true);
    };

    const handleDeleteTag = (tagId: string) => {
        if (tagId === DEFAULT_TAG.id) return;

        saveTags(tags.filter(t => t.id !== tagId));
        if (selectedTag === tagId) {
            setSelectedTag(DEFAULT_TAG.id);
        }
    };

    const handleRestoreDefaults = () => {
        localStorage.removeItem(storageKey);
        setTags([DEFAULT_TAG]);
        setSelectedTag(DEFAULT_TAG.id);
        setIsLoadingTags(true);
        setShowTagManager(false);
        setReloadCount(count => count + 1);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = tags.findIndex((tag) => tag.id === active.id);
            const newIndex = tags.findIndex((tag) => tag.id === over.id);
            saveTags(arrayMove(tags, oldIndex, newIndex));
        }
    };

    return {
        tags,
        selectedTag,
        contentType,
        newTagInput,
        showTagManager,
        justAddedTag,
        isLoadingTags,
        setContentType,
        setSelectedTag,
        setNewTagInput,
        setShowTagManager,
        setJustAddedTag,
        handleAddTag,
        handleDeleteTag,
        handleRestoreDefaults,
        handleDragEnd,
    };
}
