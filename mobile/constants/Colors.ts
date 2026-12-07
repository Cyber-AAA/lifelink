/**
 * LifeLink Design System Tokens — Shiny Modern Dark Red
 *
 * Visual Aesthetic: Shiny Modern Glassmorphic with deep, rich blood red accents
 * Primary Gradients: #7A0010 to #4A0008 (deep velvety crimson)
 * Accents: Crimson #990014, Soft Amber #F59E0B, Emerald Pulse #10B981
 * Surfaces: Soft Off-White #F8F9FA, White Cards #FFFFFF with rgba(122, 0, 16, 0.08) border
 */

export const Colors = {
  // Brand Dark Red Gradients
  gradientHero: ['#7A0010', '#5C000C', '#3B0007'] as const,
  gradientGlossy: ['#800012', '#59000C', '#330006'] as const,
  gradientButton: ['#8C0014', '#60000D'] as const,
  gradientRuby: ['#990014', '#7A0010'] as const,
  gradientSpecular: ['rgba(255,255,255,0.35)', 'transparent'] as const,
  gradientBackground: ['#FFFFFF', '#FFF5F5'] as const,

  // Primary & Badges
  primary: '#7A0010',
  primaryDark: '#4A0008',
  primaryLight: '#990014',
  accentCrimson: '#990014',
  accentAmber: '#F59E0B',
  accentEmerald: '#10B981',

  // Surfaces & Backgrounds
  background: '#F8F9FA',
  backgroundSubtle: '#FFF5F5',
  card: '#FFFFFF',
  cardGlass: 'rgba(255, 255, 255, 0.92)',
  border: 'rgba(122, 0, 16, 0.08)',
  borderSubtle: '#F1F5F9',
  borderGlass: 'rgba(255, 255, 255, 0.18)',

  // Typography
  text: '#1A1A1A',
  textSecondary: '#4A5568',
  textMuted: '#718096',
  textInverse: '#FFFFFF',

  // Urgency & Status
  urgentBg: '#FEF2F2',
  urgentBorder: '#FECACA',
  urgentText: '#990014',
  criticalBg: '#7A0010',
  criticalText: '#FFFFFF',
  amberBg: '#FFFBEB',
  amberBorder: '#FDE68A',
  amberText: '#D97706',
  verifiedBg: '#ECFDF5',
  verifiedText: '#059669',

  // Specular Shadows
  shadowGlow: 'rgba(122, 0, 16, 0.12)',
  shadowHeavy: 'rgba(122, 0, 16, 0.25)',
};

export default Colors;
