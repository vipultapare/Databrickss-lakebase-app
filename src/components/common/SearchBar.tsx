import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  shortcutLabel?: string;
  enableShortcut?: boolean;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search tasks, projects...',
  shortcutLabel,
  enableShortcut = false,
  className = '',
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!enableShortcut) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableShortcut]);

  return (
    <div
      className={`group flex h-11 items-center gap-2.5 rounded-full border border-[#ebeeec] bg-[#f7f8f7] px-3.5 transition-all focus-within:border-[#135036]/40 focus-within:bg-white focus-within:ring-3 focus-within:ring-[#135036]/8 ${className}`}
    >
      <Search className="h-4 w-4 shrink-0 text-[#5d6a63] transition-colors group-focus-within:text-[#135036]" />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-w-0 border-0 bg-transparent text-sm text-[#141c18] placeholder:text-[#8b9690] focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#7b8780] transition-colors hover:bg-[#e5eae7] hover:text-[#141c18]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : shortcutLabel ? (
        <kbd className="hidden shrink-0 rounded-md border border-[#dfe4e1] bg-[#eef1ef] px-1.5 py-0.5 text-[11px] font-semibold text-[#5d6a63] sm:inline-block">
          {shortcutLabel}
        </kbd>
      ) : null}
    </div>
  );
}
