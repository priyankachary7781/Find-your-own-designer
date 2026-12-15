export const colors = {
  brand: {
    50: '#f8f5fc',
    100: '#f1eafb',
    200: '#e4d7f2',
    300: '#d6bbf6',
    400: '#c49df0',
    500: '#b88ae8',
    600: '#7e4cc4',
    700: '#663aa3',
    800: '#583078',
    900: '#3b1e52',
  },
  surface: {
    primary: '#ffffff',
    soft: '#f4effb',
    muted: '#eae0f7',
    elevated: '#ffffff',
  },
  text: {
    primary: '#2e1f3d',
    secondary: '#6e5a82',
    muted: '#9787ac',
    inverse: '#ffffff',
    onBrand: '#ffffff',
  },
  border: {
    light: 'rgba(88, 48, 120, 0.1)',
    default: 'rgba(88, 48, 120, 0.16)',
    strong: 'rgba(88, 48, 120, 0.28)',
    focus: 'rgba(88, 48, 120, 0.45)',
  },
  status: {
    success: '#2e7d52',
    successLight: '#e3f0e8',
    warning: '#b45309',
    warningLight: '#fbf0dd',
    error: '#b3261e',
    errorLight: '#fbe9e7',
    info: '#2563eb',
    infoLight: '#dbeafe',
  },
  overlay: {
    light: 'rgba(46, 31, 61, 0.04)',
    medium: 'rgba(46, 31, 61, 0.12)',
    heavy: 'rgba(46, 31, 61, 0.4)',
    modal: 'rgba(46, 31, 61, 0.6)',
  },
  shadow: {
    soft: '0 2px 8px rgba(62, 34, 84, 0.06)',
    default: '0 10px 24px rgba(62, 34, 84, 0.08)',
    medium: '0 14px 32px rgba(62, 34, 84, 0.1)',
    strong: '0 18px 40px rgba(62, 34, 84, 0.14)',
    focus: '0 0 0 4px rgba(126, 76, 196, 0.18)',
    inner: 'inset 0 2px 4px rgba(62, 34, 84, 0.06)',
  },
  gradient: {
    brand: 'linear-gradient(135deg, #7e4cc4 0%, #b88ae8 100%)',
    brandSoft: 'linear-gradient(135deg, #f8f5fc 0%, #ede1fa 100%)',
    sidebar: 'linear-gradient(180deg, #9668d8 0%, #6d3fb8 100%)',
    card: 'linear-gradient(135deg, #ffffff 0%, #f6f1fd 100%)',
  },
};

export const spacing = {
  0: '0',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  7: '28px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
};

export const typography = {
  fontFamily: {
    sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif",
    serif: "'Playfair Display', Georgia, 'Times New Roman', serif",
    mono: "'JetBrains Mono', 'Fira Code', Menlo, Monaco, Consolas, 'Courier New', monospace",
  },
  fontSize: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
  lineHeight: {
    tight: 1.1,
    normal: 1.5,
    relaxed: 1.75,
  },
  letterSpacing: {
    tight: '-0.02em',
    normal: '0',
    wide: '0.02em',
    wider: '0.05em',
  },
};

export const borderRadius = {
  none: '0',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  full: '9999px',
};

export const shadows = {
  ...colors.shadow,
  elevation: {
    1: '0 1px 2px rgba(90, 45, 130, 0.05)',
    2: '0 4px 6px rgba(90, 45, 130, 0.07)',
    3: '0 10px 15px rgba(90, 45, 130, 0.1)',
    4: '0 20px 25px rgba(90, 45, 130, 0.15)',
  },
};

export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  normal: '250ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '350ms cubic-bezier(0.4, 0, 0.2, 1)',
};

export const zIndex = {
  dropdown: 100,
  sticky: 200,
  fixed: 300,
  modalBackdrop: 400,
  modal: 500,
  popover: 600,
  tooltip: 700,
  toast: 800,
};

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
};

export const layout = {
  headerHeight: '72px',
  sidebarWidth: '280px',
  sidebarCollapsedWidth: '72px',
  maxContentWidth: '1200px',
  contentPadding: spacing[6],
};


export const tokens = {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
  transitions,
  zIndex,
  breakpoints,
  layout,
};

export default tokens;