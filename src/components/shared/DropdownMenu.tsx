import { useState, useRef, useEffect, useLayoutEffect, type ReactNode, DetailedHTMLProps, ButtonHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';

export interface DropdownMenuItem extends DetailedHTMLProps<ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement> {
  label: string;
  onClick: () => void;
  icon?: React.ElementType;
  danger?: boolean;
}

export interface DropdownMenuProps {
  trigger?: ReactNode;
  items: DropdownMenuItem[];
  align?: 'left' | 'right';
}

export default function DropdownMenu({ trigger, items, align = 'right' }: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({ visibility: 'hidden' });

  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  itemRefs.current = new Array(items.length).fill(null);

  useEffect(() => {
    if (isOpen) {
      setActiveIndex(-1);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeIndex >= 0 && itemRefs.current[activeIndex]) {
      itemRefs.current[activeIndex]?.focus();
    }
  }, [activeIndex, isOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const isOutsideTrigger = dropdownRef.current && !dropdownRef.current.contains(event.target as Node);
      const isOutsideMenu = menuRef.current && !menuRef.current.contains(event.target as Node);
      if (isOutsideTrigger && isOutsideMenu) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useLayoutEffect(() => {
    if (isOpen && menuRef.current && dropdownRef.current) {
      const triggerRect = dropdownRef.current.getBoundingClientRect();
      const menuRect = menuRef.current.getBoundingClientRect();

      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

      const newStyle: React.CSSProperties = {
        visibility: 'visible',
        position: 'absolute'
      };

      const spaceBelow = window.innerHeight - triggerRect.bottom;
      const spaceAbove = triggerRect.top;

      if (spaceBelow < menuRect.height && spaceAbove > spaceBelow) {
        newStyle.top = triggerRect.top + scrollTop - menuRect.height - 8;
      } else {
        newStyle.top = triggerRect.bottom + scrollTop + 8;
      }

      if (align === 'right') {
        if (triggerRect.right - menuRect.width < 0) {
          newStyle.left = triggerRect.left + scrollLeft;
        } else {
          newStyle.left = triggerRect.right + scrollLeft - menuRect.width;
        }
      } else {
        if (triggerRect.left + menuRect.width > window.innerWidth) {
          newStyle.left = triggerRect.right + scrollLeft - menuRect.width;
        } else {
          newStyle.left = triggerRect.left + scrollLeft;
        }
      }

      setMenuStyle(newStyle);
    } else {
      setMenuStyle({ visibility: 'hidden' });
    }
  }, [isOpen, align]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
        setActiveIndex(0);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % items.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (activeIndex >= 0 && activeIndex < items.length) {
          items[activeIndex].onClick();
          setIsOpen(false);
          dropdownRef.current?.querySelector('button')?.focus();
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        dropdownRef.current?.querySelector('button')?.focus();
        break;
      case 'Tab':
        setIsOpen(false);
        break;
    }
  };

  return (
    <div
      className="inline-block text-left"
      ref={dropdownRef}
      onKeyDown={handleKeyDown}
    >
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="cursor-pointer inline-block"
      >
        {trigger || (
          <button
            type="button"
            className="p-2 rounded-full hover:bg-border focus:ring-2 focus:ring-gold focus:outline-none transition-colors text-text"
            aria-haspopup="true"
            aria-expanded={isOpen}
          >
            <MoreVertical size={18} />
          </button>
        )}
      </div>

      {isOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          style={menuStyle}
          className="z-50 w-48 rounded-xl bg-card shadow-lg ring-1 ring-border focus:outline-none"
        >
          <div className="py-1" role="menu" aria-orientation="vertical">
            {items.map((item, index) => {
              const Icon = item.icon;
              const isActive = index === activeIndex;
              return (
                <button
                  key={index}
                  ref={(el) => { itemRefs.current[index] = el; }}
                  onClick={() => {
                    item.onClick();
                    setIsOpen(false);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`flex w-full items-center gap-2 px-4 py-2 text-sm text-left transition-colors focus:outline-none
                    ${isActive ? 'bg-border' : ''}
                    ${item.danger
                      ? 'text-red-600 hover:bg-red-50 focus:bg-red-50 cursor-pointer'
                      : 'text-text hover:bg-border hover:text-ink focus:bg-border focus:text-ink cursor-pointer'
                    }`}
                  role="menuitem"
                  tabIndex={isActive ? 0 : -1}
                >
                  {Icon && <Icon size={16} />}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
