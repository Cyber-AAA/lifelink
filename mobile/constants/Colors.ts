// LifeLink — Design System: Theme 1: Clinical Emergency (Clean)

export const Colors = {
  primary: '#DC2626', // Medical Crimson
  primaryDark: '#991B1B',
  primaryLight: '#FEE2E2',
  background: '#F8FAFC', // Slate-50 clean backdrop
  card: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A', // Slate-900 high contrast
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  
  // Status & Urgency Badges
  urgentBg: '#FEE2E2',
  urgentText: '#991B1B',
  moderateBg: '#FEF3C7',
  moderateText: '#92400E',
  normalBg: '#EFF6FF',
  normalText: '#1E40AF',
  verifiedBg: '#ECFDF5',
  verifiedText: '#047857',

  tabBar: '#FFFFFF',
  tabBarBorder: '#E2E8F0',
  tabActive: '#DC2626',
  tabInactive: '#94A3B8',
};

export default {
  light: {
    text: Colors.text,
    background: Colors.background,
    tint: Colors.primary,
    tabIconDefault: Colors.tabInactive,
    tabIconSelected: Colors.primary,
  },
  dark: {
    text: '#FFFFFF',
    background: '#0F172A',
    tint: '#EF4444',
    tabIconDefault: '#64748B',
    tabIconSelected: '#EF4444',
  },
};

