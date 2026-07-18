function IconBox({ type }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (type) {
    case 'generic':
      return (
        <svg {...common}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      );
    case 'patent':
      return (
        <svg {...common}>
          <path d="M12 3l2.2 4.5L19 8.2l-3.5 3.4.8 4.9L12 14.5 7.7 16.5l.8-4.9L5 8.2l4.8-.7L12 3z" />
        </svg>
      );
    case 'counter':
      return (
        <svg {...common}>
          <path d="M4 19h16M6 19V9l6-4 6 4v10" />
          <path d="M10 19v-5h4v5" />
        </svg>
      );
    case 'all':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      );
  }
}

export default function CategoryIcon({ icon = 'custom', className = '' }) {
  return (
    <span className={`inv-icon ${className}`.trim()}>
      <IconBox type={icon} />
    </span>
  );
}
