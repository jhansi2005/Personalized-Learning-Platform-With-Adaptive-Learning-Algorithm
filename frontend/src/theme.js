// Design System - Theme Constants
export const Colors = {
  // Primary palette
  primary: '#6C63FF',
  primaryDark: '#5A52D5',
  primaryLight: '#8B83FF',
  primaryGlow: 'rgba(108, 99, 255, 0.3)',

  // Accent colors
  accent: '#FF6B9D',
  accentLight: '#FF8DB5',
  success: '#2ECC71',
  successDark: '#27AE60',
  warning: '#F39C12',
  warningDark: '#E67E22',
  danger: '#E74C3C',
  dangerDark: '#C0392B',
  info: '#3498DB',

  // Background
  bg: '#0A0E27',
  bgCard: '#141832',
  bgCardLight: '#1C2141',
  bgElevated: '#1E2345',
  bgInput: '#1A1F3D',
  bgOverlay: 'rgba(10, 14, 39, 0.85)',

  // Text
  text: '#FFFFFF',
  textSecondary: '#8B8FAE',
  textMuted: '#5E6280',
  textInverse: '#0A0E27',

  // Borders
  border: '#2A2F52',
  borderLight: '#383D64',

  // Gradients (for LinearGradient)
  gradientPrimary: ['#6C63FF', '#4158D0'],
  gradientAccent: ['#FF6B9D', '#C850C0'],
  gradientSuccess: ['#2ECC71', '#27AE60'],
  gradientWarning: ['#F39C12', '#E67E22'],
  gradientDanger: ['#E74C3C', '#C0392B'],
  gradientDark: ['#0A0E27', '#141832'],
  gradientCard: ['rgba(108, 99, 255, 0.08)', 'rgba(108, 99, 255, 0.02)'],
};

export const Fonts = {
  regular: { fontSize: 14, color: Colors.text },
  small: { fontSize: 12, color: Colors.textSecondary },
  medium: { fontSize: 16, color: Colors.text, fontWeight: '500' },
  large: { fontSize: 20, color: Colors.text, fontWeight: '600' },
  xlarge: { fontSize: 28, color: Colors.text, fontWeight: '700' },
  title: { fontSize: 32, color: Colors.text, fontWeight: '800' },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  button: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
};
