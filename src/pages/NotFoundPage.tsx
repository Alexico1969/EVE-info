import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="empty" style={{ marginTop: 40 }}>
      Lost in space: that page doesn’t exist. <Link to="/">Back to home</Link>
    </div>
  );
}
