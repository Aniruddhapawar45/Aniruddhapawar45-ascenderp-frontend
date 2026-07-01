import { Inbox } from 'lucide-react';

export default function EmptyState({ icon, title, message }) {
  const Icon = icon || Inbox;
  return (
    <div className="empty-state">
      <Icon size={32} strokeWidth={1.5} />
      <h4>{title}</h4>
      <p>{message}</p>
    </div>
  );
}
