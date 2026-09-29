import { useState, useCallback, type ReactNode, type KeyboardEvent } from 'react';

export interface Tab {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  tabs: Tab[];
  activeTabId?: string;
  defaultTabId?: string;
  onChange?: (id: string) => void;
  className?: string;
}

export default function Tabs({
  tabs,
  activeTabId: controlledActiveTabId,
  defaultTabId,
  onChange,
  className = '',
}: TabsProps) {
  const isControlled = controlledActiveTabId !== undefined;
  const [internalActiveTab, setInternalActiveTab] = useState(
    () => defaultTabId || tabs[0]?.id || '',
  );

  const activeTabId = isControlled ? controlledActiveTabId : internalActiveTab;
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const resolvedActiveId = activeTab?.id ?? '';

  const handleTabClick = useCallback(
    (id: string) => {
      if (!isControlled) {
        setInternalActiveTab(id);
      }
      onChange?.(id);
    },
    [isControlled, onChange],
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (tabs.length === 0) return;
    const currentIndex = tabs.findIndex((t) => t.id === resolvedActiveId);

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextTab = tabs[(currentIndex + 1) % tabs.length];
      if (nextTab) {
        handleTabClick(nextTab.id);
        document.getElementById(`tab-${nextTab.id}`)?.focus();
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevTab = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
      if (prevTab) {
        handleTabClick(prevTab.id);
        document.getElementById(`tab-${prevTab.id}`)?.focus();
      }
    }
  };

  if (tabs.length === 0) return null;

  return (
    <div className={`w-full ${className}`}>
      <div
        className="flex gap-1 border-b border-border overflow-x-auto hide-scrollbar"
        role="tablist"
        aria-orientation="horizontal"
        onKeyDown={handleKeyDown}
      >
        {tabs.map((tab) => {
          const isActive = resolvedActiveId === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              id={`tab-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleTabClick(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 rounded-t-md ${
                isActive
                  ? 'border-gold text-ink bg-gold/5 cursor-default'
                  : 'border-transparent text-muted hover:text-ink hover:border-border hover:bg-border/50 cursor-pointer'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        className="py-4 focus:outline-none"
        role="tabpanel"
        tabIndex={0}
        id={`tabpanel-${resolvedActiveId}`}
        aria-labelledby={`tab-${resolvedActiveId}`}
      >
        {activeTab?.content}
      </div>
    </div>
  );
}
