export function DashboardSkeleton() {
  return (
    <div className="app-shell" aria-busy="true" aria-label="Loading your fleet">
      <aside className="sidebar"><div className="brand"><span className="brand-mark">F</span><div><strong>FleetGlance</strong><small>Vehicle operations</small></div></div><nav aria-label="Primary navigation"><span className="skeleton-line" style={{ width: '92%' }} /><span className="skeleton-line" style={{ width: '86%' }} /><span className="skeleton-line" style={{ width: '78%' }} /></nav><div className="sidebar-footer"><span className="status-dot" /><span className="skeleton-line" style={{ width: '70%' }} /></div></aside>
      <main className="main-content"><div className="topbar"><div className="profile"><span className="skeleton-avatar" /><div><span className="skeleton-line" style={{ width: '120px', display: 'block' }} /><span className="skeleton-line" style={{ width: '84px', display: 'block' }} /></div></div></div><div className="intro"><div><p className="eyebrow skeleton-line" style={{ width: '70px' }} /><h2 className="skeleton-line" style={{ width: '42%', height: '52px' }} /></div></div><div className="stats">{Array.from({ length: 4 }).map((_, index) => <article key={index}><span className="skeleton-line" style={{ width: '55%' }} /><span className="skeleton-line" style={{ width: '38%' }} /></article>)}</div><div className="table-wrap"><table aria-hidden="true"><thead><tr>{Array.from({ length: 4 }).map((_, index) => <th key={index}><span className="skeleton-line" style={{ width: '62%' }} /></th>)}</tr></thead><tbody>{Array.from({ length: 4 }).map((_, row) => <tr key={row}>{Array.from({ length: 4 }).map((_, cell) => <td key={cell}><span className="skeleton-line" style={{ width: '70%' }} /></td>)}</tr>)}</tbody></table></div></main>
    </div>
  )
}

export default function Loading() {
  return <DashboardSkeleton />
}