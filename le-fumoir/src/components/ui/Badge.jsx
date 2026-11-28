const COLORS = {
  accent: 'var(--f-accent)',
  amber: 'var(--f-amber)',
  success: 'var(--f-success)',
  danger: 'var(--f-danger)',
  blue: 'var(--f-blue)',
  purple: 'var(--f-purple)',
  muted: 'var(--f-muted)',
}

function Badge({ color = 'accent', icon, children, className = '' }) {
  const c = COLORS[color] || color
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${className}`}
      style={{ background: c + '22', color: c, border: `1px solid ${c}44` }}
    >
      {icon}
      {children}
    </span>
  )
}

export default Badge
