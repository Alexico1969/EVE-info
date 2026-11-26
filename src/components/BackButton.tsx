import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/**
 * Goes back to the previous page in the app. If this page was opened directly
 * (nothing to go back to), it goes to `fallback` instead.
 */
export function BackButton({ fallback = '/', label = 'Back' }: { fallback?: string; label?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  // React Router counts in-app history steps in history.state.idx; 0 means this is the first page.
  const canGoBack = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 && location.key !== 'default';

  return (
    <button type="button" className="back-btn" onClick={() => (canGoBack ? navigate(-1) : navigate(fallback))}>
      <ArrowLeft size={18} aria-hidden="true" />
      {label}
    </button>
  );
}
