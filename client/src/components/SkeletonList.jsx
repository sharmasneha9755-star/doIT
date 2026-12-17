export function SkeletonList({ count = 5 }) {
  return (
    <div className="task-list" aria-busy="true" aria-label="Loading tasks">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="skeleton-row">
          <div className="skeleton-box" style={{ width: 18, height: 18, borderRadius: '9999px' }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="skeleton-box" style={{ width: `${55 + (idx % 3) * 15}%`, height: 14 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <div className="skeleton-box" style={{ width: 54, height: 16, borderRadius: 9999 }} />
              <div className="skeleton-box" style={{ width: 68, height: 16, borderRadius: 9999 }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
