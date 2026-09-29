import { useState, type ReactNode } from 'react';

export interface Tab {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  tabs: Tab[];
  defaultTabId?: string;
  onChange?: (id: string) => void;
}

export default function Tabs({ tabs, defaultTabId, onChange }: TabsProps) {
  const [activeTab, setActiveTab] = useState(defaultTabId || tabs[0]?.id);

  const handleTabClick = (id: string) => {
    setActiveTab(id);
    if (onChange) onChange(id);
  };

  const activeContent = tabs.find(tab => tab.id === activeTab)?.content;

  return (
    <div className="w-full">
      <div
        className="flex gap-1 border-b border-border overflow-x-auto hide-scrollbar"
        role="tablist"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              id={`tab-${tab.id}`}
              onClick={() => handleTabClick(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 rounded-t-md ${isActive
                ? 'border-gold text-ink bg-gold/5 cursor-default'
                : 'border-transparent text-muted hover:text-ink hover:border-border hover:bg-border/50 cursor-pointer'
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="py-4 focus:outline-none" role="tabpanel" tabIndex={0} id={`tabpanel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
        {activeContent}
      </div>
    </div>
  );
}
