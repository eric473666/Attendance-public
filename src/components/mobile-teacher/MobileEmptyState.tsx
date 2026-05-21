export function MobileEmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mobile-empty-state">
      <strong>{title}</strong>
      {description ? <span>{description}</span> : null}
    </div>
  );
}

