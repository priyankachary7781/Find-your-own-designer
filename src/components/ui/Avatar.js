import './Avatar.css';

export function Avatar({ src, alt, name, size = 'md', shape = 'circle', status, statusPosition = 'bottom-right', className = '', ...props }) {
  const classNames = [
    'avatar',
    `avatar--${size}`,
    `avatar--${shape}`,
    status && `avatar--has-status`,
    className,
  ].filter(Boolean).join(' ');

  const initials = name
    ? name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  const hasImage = src && src !== '';

  return (
    <div className={classNames} {...props}>
      {hasImage ? (
        <img
          src={src}
          alt={alt || name || 'Avatar'}
          className="avatar__image"
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextElementSibling.style.display = 'flex';
          }}
        />
      ) : null}
      <span
        className="avatar__fallback"
        style={{ display: hasImage ? 'none' : 'flex' }}
        aria-hidden="true"
      >
        {initials}
      </span>
      {status && (
        <span
          className={`avatar__status avatar__status--${status} avatar__status--${statusPosition}`}
          aria-label={`Status: ${status}`}
        />
      )}
    </div>
  );
}

export function AvatarGroup({ avatars = [], max = 5, size = 'md', className = '', ...props }) {
  const visibleAvatars = avatars.slice(0, max);
  const remainingCount = avatars.length - max;

  return (
    <div className={`avatar-group ${className}`.trim()} {...props}>
      {visibleAvatars.map((avatar, index) => (
        <Avatar
          key={avatar.id || index}
          {...avatar}
          size={size}
          className="avatar-group__item"
          style={{ zIndex: max - index }}
        />
      ))}
      {remainingCount > 0 && (
        <div
          className={`avatar-group__more avatar-group__more--${size}`}
          aria-label={`${remainingCount} more people`}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
}

export default Avatar;