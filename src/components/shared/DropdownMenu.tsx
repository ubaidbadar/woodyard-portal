import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  type ReactNode,
  type CSSProperties,
  type KeyboardEvent,
  type ButtonHTMLAttributes,
  type ElementType,
} from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';

export interface DropdownMenuItem extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  label: string;
  onClick: () => void;
  icon?: ElementType;
  danger?: boolean;
}

export interface DropdownMenuProps {
  trigger?: ReactNode;
  items: DropdownMenuItem[];
  align?: 'left' | 'right';
  className?: string;
}

export default function DropdownMenu({
  trigger,
  items,
  align = 'right',
  className = '',
}: DropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({ visibility: 'hidden' });

  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const openMenu = useCallback(() => {
    setIsOpen(true);
    setActiveIndex(-1);
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
  }, []);

  const toggleMenu = useCallback(() => {
    setIsOpen((prev) => {
      if (!prev) {
        setActiveIndex(-1);
      }
      return !prev;
    });
  }, []);

  // Focus active item when navigating with keyboard
  useEffect(() => {
    if (isOpen && activeIndex >= 0 && itemRefs.current[activeIndex]) {
      itemRefs.current[activeIndex]?.focus();
    }
  }, [activeIndex, isOpen]);

  // Click outside listener ONLY attached when menu is open
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const isOutsideTrigger =
        dropdownRef.current && !dropdownRef.current.contains(event.target as Node);
      const isOutsideMenu =
        menuRef.current && !menuRef.current.contains(event.target as Node);

      if (isOutsideTrigger && isOutsideMenu) {
        closeMenu();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, closeMenu]);

  // Position calculation
  const updatePosition = useCallback(() => {
    if (!isOpen || !menuRef.current || !dropdownRef.current) {
      setMenuStyle({ visibility: 'hidden' });
      return;
    }

    const triggerRect = dropdownRef.current.getBoundingClientRect();
    const menuRect = menuRef.current.getBoundingClientRect();

    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

    const newStyle: CSSProperties = {
      visibility: 'visible',
      position: 'absolute',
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
  }, [isOpen, align]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    updatePosition();

    const handleUpdate = () => updatePosition();
    window.addEventListener('resize', handleUpdate);
    window.addEventListener('scroll', handleUpdate, true);

    return () => {
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('scroll', handleUpdate, true);
    };
  }, [isOpen, updatePosition]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        openMenu();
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
          closeMenu();
          dropdownRef.current?.querySelector('button')?.focus();
        }
        break;
      case 'Escape':
        e.preventDefault();
        closeMenu();
        dropdownRef.current?.querySelector('button')?.focus();
        break;
      case 'Tab':
        closeMenu();
        break;
    }
  };

  return (
    <div
      className={`inline-block text-left ${className}`}
      ref={dropdownRef}
      onKeyDown={handleKeyDown}
    >
      <div onClick={toggleMenu} className="cursor-pointer inline-block">
        {trigger || (
          <button
            type="button"
            className="p-2 rounded-full hover:bg-border focus:ring-2 focus:ring-gold focus:outline-none transition-colors text-text cursor-pointer"
            aria-haspopup="true"
            aria-expanded={isOpen}
          >
            <MoreVertical size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="z-50 w-48 rounded-xl bg-card shadow-lg ring-1 ring-border focus:outline-none"
          >
            <div className="py-1" role="menu" aria-orientation="vertical">
              {items.map((item, index) => {
                const Icon = item.icon;
                const isActive = index === activeIndex;
                const {
                  label,
                  onClick,
                  danger,
                  className: itemClassName = '',
                  ...itemProps
                } = item;

                return (
                  <button
                    key={`${label}-${index}`}
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    type="button"
                    onClick={() => {
                      onClick();
                      closeMenu();
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex w-full items-center gap-2 px-4 py-2 text-sm text-left transition-colors focus:outline-none cursor-pointer ${
                      isActive ? 'bg-border' : ''
                    } ${
                      danger
                        ? 'text-red-600 hover:bg-red-50 focus:bg-red-50'
                        : 'text-text hover:bg-border hover:text-ink focus:bg-border focus:text-ink'
                    } ${itemClassName}`}
                    role="menuitem"
                    tabIndex={isActive ? 0 : -1}
                    {...itemProps}
                  >
                    {Icon && <Icon size={16} aria-hidden="true" />}
                    {label}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
