import { Icons } from '@/components/ui/Icon';
import { lazy, Suspense } from 'react';
import { TagInput } from './TagInput';
import { TagList, type Tag } from './TagList';

const SortableTagList = lazy(() => import('./SortableTag').then(module => ({ default: module.SortableTagList })));

interface RecommendTagConfig {
  label: string;
  isSelected: boolean;
  onSelect: () => void;
}

interface TagManagerProps {
  tags: Tag[];
  selectedTag: string;
  showTagManager: boolean;
  newTagInput: string;
  justAddedTag: boolean;
  onTagSelect: (tagId: string) => void;
  onTagDelete: (tagId: string) => void;
  onToggleManager: () => void;
  onRestoreDefaults: () => void;
  onNewTagInputChange: (value: string) => void;
  onAddTag: () => void;
  onReorderTags: (tags: Tag[]) => void;
  onJustAddedTagHandled: () => void;
  isLoadingTags?: boolean;
  recommendTag?: RecommendTagConfig;
}

export function TagManager({
  tags,
  selectedTag,
  showTagManager,
  newTagInput,
  justAddedTag,
  onTagSelect,
  onTagDelete,
  onToggleManager,
  onRestoreDefaults,
  onNewTagInputChange,
  onAddTag,
  onReorderTags,
  onJustAddedTagHandled,
  isLoadingTags,
  recommendTag,
}: TagManagerProps) {
  const listProps = { tags, selectedTag, onTagSelect, recommendTag };

  return (
    <>
      {/* Management Controls */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={onToggleManager}
          className="text-sm text-[var(--text-color-secondary)] hover:text-[var(--accent-color)] transition-colors flex items-center gap-2 cursor-pointer"
        >
          <Icons.Tag size={16} />
          {showTagManager ? '完成' : '管理标签'}
        </button>
        {showTagManager && (
          <button
            onClick={onRestoreDefaults}
            className="text-sm text-[var(--text-color-secondary)] hover:text-[var(--accent-color)] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Icons.RefreshCw size={16} />
            恢复默认
          </button>
        )}
      </div>

      {/* Add Custom Tag */}
      {showTagManager && (
        <TagInput
          newTagInput={newTagInput}
          onNewTagInputChange={onNewTagInputChange}
          onAddTag={onAddTag}
        />
      )}

      {/* Tag Filter */}
      {isLoadingTags ? (
        <div className="flex items-center gap-2 py-4">
          <Icons.RefreshCw size={16} className="animate-spin text-[var(--accent-color)]" />
          <span className="text-sm text-[var(--text-color-secondary)]">正在加载标签...</span>
        </div>
      ) : showTagManager ? (
        <Suspense fallback={<TagList {...listProps} showTagManager />}>
          <SortableTagList
            {...listProps}
            justAddedTag={justAddedTag}
            onTagDelete={onTagDelete}
            onReorderTags={onReorderTags}
            onJustAddedTagHandled={onJustAddedTagHandled}
          />
        </Suspense>
      ) : (
        <TagList {...listProps} />
      )}
    </>
  );
}

