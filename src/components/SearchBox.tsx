import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

interface Props {
  size?: 'sm' | 'lg';
  initial?: string;
  autoFocus?: boolean;
  /** Called on every keystroke (used by the search page for live results). */
  onChange?: (value: string) => void;
}

export function SearchBox({ size = 'sm', initial = '', autoFocus, onChange }: Props) {
  const [value, setValue] = useState(initial);
  const navigate = useNavigate();

  useEffect(() => {
    setValue(initial);
  }, [initial]);

  return (
    <form
      className={`search ${size}`}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
      }}
    >
      <Search className="search-icon" size={size === 'lg' ? 22 : 17} aria-hidden="true" />
      <input
        data-search-input
        type="search"
        value={value}
        autoFocus={autoFocus}
        placeholder={size === 'lg' ? 'Search notes, fits, sites, ores…' : 'Search…'}
        aria-label="Search"
        onChange={(e) => {
          setValue(e.target.value);
          onChange?.(e.target.value);
        }}
      />
      <kbd>/</kbd>
    </form>
  );
}
