import './Badge.css';

export function Badge({ variant = 'default', size = 'md', dot = false, className = '', children, ...props }) {
  const classNames = [
    'badge',
    `badge--${variant}`,
    `badge--${size}`,
    dot && 'badge--dot',
    className,
  ].filter(Boolean).join(' ');

  return (
    <span className={classNames} {...props}>
      {dot && <span className="badge__dot" aria-hidden="true" />}
      <span className="badge__text">{children}</span>
    </span>
  );
}

export function StatusBadge({ status, size = 'md', className = '', ...props }) {
  const variantMap = {
    success: 'success',
    warning: 'warning',
    error: 'destructive',
    info: 'info',
    pending: 'warning',
    active: 'success',
    completed: 'success',
    rejected: 'destructive',
    cancelled: 'destructive',
    draft: 'default',
  };

  const variant = variantMap[status] || 'default';
  const label = status.charAt(0).toUpperCase() + status.slice(1);

  return <Badge variant={variant} size={size} className={className} {...props}>{label}</Badge>;
}

export default Badge;