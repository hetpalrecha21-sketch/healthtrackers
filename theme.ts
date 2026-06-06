export interface Theme {
  id: string;
  name: string;
  icon: 'Sun' | 'Moon' | 'Leaf' | 'Sparkles' | 'Compass';
  isDark: boolean;
  bgApp: string;
  bgCard: string;
  bgSubCard: string;
  borderCard: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  btnPrimary: string;
  btnPrimaryHover: string;
  btnPrimaryText: string;
  btnSecondary: string;
  accentText: string;
  accentBg: string;
  badgeBg: string;
  inputBg: string;
  accentColor: string;
  divider: string;
  progressBg: string;
  progressFill: string;
}

export const THEMES: Record<string, Theme> = {
  clinical: {
    id: 'clinical',
    name: 'Clinical Light',
    icon: 'Sun',
    isDark: false,
    bgApp: 'bg-slate-50/40 text-slate-800',
    bgCard: 'bg-white border-slate-200',
    bgSubCard: 'bg-slate-50',
    borderCard: 'border-slate-200',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-600',
    textTertiary: 'text-slate-400',
    btnPrimary: 'bg-slate-800 hover:bg-slate-900 border-slate-800',
    btnPrimaryHover: 'bg-slate-950',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200',
    accentText: 'text-slate-800',
    accentBg: 'bg-slate-100',
    badgeBg: 'bg-slate-100 text-slate-650 p-1 rounded-md text-[10px]',
    inputBg: 'bg-slate-50 border-slate-200 focus:bg-white',
    accentColor: 'bg-slate-800',
    divider: 'border-slate-200',
    progressBg: 'bg-slate-100',
    progressFill: 'bg-slate-700'
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Calm',
    icon: 'Moon',
    isDark: true,
    bgApp: 'bg-[#0f172a] text-[#f1f5f9]',
    bgCard: 'bg-[#1e293b] border-[#334155]',
    bgSubCard: 'bg-[#0f172a]/60 border-[#334155]/50',
    borderCard: 'border-[#334155]',
    textPrimary: 'text-[#f8fafc]',
    textSecondary: 'text-[#cbd5e1]',
    textTertiary: 'text-[#64748b]',
    btnPrimary: 'bg-[#0ea5e9] hover:bg-[#0284c7] border-[#0ea5e9]',
    btnPrimaryHover: 'bg-[#0284c7]',
    btnPrimaryText: 'text-slate-950 font-black',
    btnSecondary: 'bg-[#334155] hover:bg-[#475569] text-[#f1f5f9] border-[#475569]',
    accentText: 'text-[#38bdf8]',
    accentBg: 'bg-[#0ea5e9]/10',
    badgeBg: 'bg-[#0ea5e9]/10 text-[#38bdf8] p-1 rounded-md text-[10px]',
    inputBg: 'bg-[#0f172a] border-[#334155] focus:bg-[#0f172a]',
    accentColor: 'bg-[#0ea5e9]',
    divider: 'border-[#334155]',
    progressBg: 'bg-slate-800',
    progressFill: 'bg-[#38bdf8]'
  },
  forest: {
    id: 'forest',
    name: 'Forest Wellness',
    icon: 'Leaf',
    isDark: false,
    bgApp: 'bg-[#f4f7f5] text-[#24332c]',
    bgCard: 'bg-white border-[#d8e2dc]',
    bgSubCard: 'bg-[#eef3f0] border-[#e0ebd5]',
    borderCard: 'border-[#d8e2dc]',
    textPrimary: 'text-[#1c2921]',
    textSecondary: 'text-[#4c6356]',
    textTertiary: 'text-[#8da598]',
    btnPrimary: 'bg-[#2d5a3e] hover:bg-[#20432d] border-[#2d5a3e]',
    btnPrimaryHover: 'bg-[#20432d]',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-white hover:bg-[#eef3f0] text-[#2d5a3e] border-[#d8e2dc]',
    accentText: 'text-[#2d5a3e]',
    accentBg: 'bg-[#2d5a3e]/10',
    badgeBg: 'bg-[#eef3f0] text-[#2d5a3e] p-1 rounded-md text-[10px]',
    inputBg: 'bg-[#f4f7f5] border-[#d8e2dc] focus:bg-white',
    accentColor: 'bg-[#2d5a3e]',
    divider: 'border-[#d8e2dc]',
    progressBg: 'bg-[#e0ebd5]',
    progressFill: 'bg-[#2d5a3e]'
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender Peace',
    icon: 'Sparkles',
    isDark: false,
    bgApp: 'bg-[#faf8fc] text-[#3d2e4a]',
    bgCard: 'bg-white border-[#ecdff5]',
    bgSubCard: 'bg-[#f4eef9] border-[#e8ddf2]',
    borderCard: 'border-[#ecdff5]',
    textPrimary: 'text-[#29173b]',
    textSecondary: 'text-[#68527c]',
    textTertiary: 'text-[#aa99bc]',
    btnPrimary: 'bg-[#6b479c] hover:bg-[#52337d] border-[#6b479c]',
    btnPrimaryHover: 'bg-[#52337d]',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-white hover:bg-[#f4eef9] text-[#6b479c] border-[#ecdff5]',
    accentText: 'text-[#6b479c]',
    accentBg: 'bg-[#6b479c]/10',
    badgeBg: 'bg-[#f4eef9] text-[#6b479c] p-1 rounded-md text-[10px]',
    inputBg: 'bg-[#faf8fc] border-[#ecdff5] focus:bg-white',
    accentColor: 'bg-[#6b479c]',
    divider: 'border-[#ecdff5]',
    progressBg: 'bg-[#f0e8f7]',
    progressFill: 'bg-[#6b479c]'
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean Recovery',
    icon: 'Compass',
    isDark: false,
    bgApp: 'bg-[#f0f6fa] text-[#1e2d3d]',
    bgCard: 'bg-white border-[#cbdbe6]',
    bgSubCard: 'bg-[#e6eff5] border-[#cee0f0]',
    borderCard: 'border-[#cbdbe6]',
    textPrimary: 'text-[#101d2a]',
    textSecondary: 'text-[#475d73]',
    textTertiary: 'text-[#8fa3b8]',
    btnPrimary: 'bg-[#1b5e82] hover:bg-[#12425d] border-[#1b5e82]',
    btnPrimaryHover: 'bg-[#12425d]',
    btnPrimaryText: 'text-white',
    btnSecondary: 'bg-white hover:bg-[#e6eff5] text-[#1b5e82] border-[#cbdbe6]',
    accentText: 'text-[#1b5e82]',
    accentBg: 'bg-[#1b5e82]/10',
    badgeBg: 'bg-[#e6eff5] text-[#1b5e82] p-1 rounded-md text-[10px]',
    inputBg: 'bg-[#f0f6fa] border-[#cbdbe6] focus:bg-white',
    accentColor: 'bg-[#1b5e82]',
    divider: 'border-[#cbdbe6]',
    progressBg: 'bg-[#d8e6f0]',
    progressFill: 'bg-[#1b5e82]'
  }
};
