import type { PaletteId } from './types';

export interface PaletteThemeClasses {
  root: string;
  hudSurface: string;
  hudBtn: string;
  muted: string;
  divider: string;
  overlayBg: string;
  primaryBtn: string;
  secondaryBtn: string;
  panelBg: string;
  box: string;
  segmentBg: string;
  segmentActive: string;
  segmentIdle: string;
  swatch: string;
  swatchDot: string;
  dpadBtn: string;
  dotActive: string;
  dotIdle: string;
}

export const PALETTE_CLASSES: Record<PaletteId, PaletteThemeClasses> = {
  olive: {
    root: 'bg-[#9bbc0f] text-[#0f380f]',
    hudSurface: 'bg-[#9bbc0f]/75 border-[#0f380f]/18 text-[#0f380f]',
    hudBtn: 'border-[#0f380f]/25 bg-[#9bbc0f]/55 text-[#0f380f] hover:bg-[#0f380f]/12',
    muted: 'text-[#306230]',
    divider: 'border-[#0f380f]/20',
    overlayBg: 'bg-[#9bbc0f]/74 text-[#0f380f]',
    primaryBtn: 'bg-[#0f380f] text-[#9bbc0f] hover:bg-[#1e4d1e]',
    secondaryBtn: 'border border-[#0f380f]/35 bg-transparent text-[#0f380f] hover:bg-[#0f380f]/10',
    panelBg: 'bg-[#8fae0d]/96 border-[#0f380f]/25 text-[#0f380f]',
    box: 'bg-[#0f380f]/10 border-[#0f380f]/20',
    segmentBg: 'bg-[#0f380f]/10 border-[#0f380f]/15',
    segmentActive: 'bg-[#0f380f] text-[#9bbc0f]',
    segmentIdle: 'text-[#214721] hover:bg-[#0f380f]/10',
    swatch: 'bg-[#9bbc0f] border-[#0f380f]/40',
    swatchDot: 'bg-[#0f380f]',
    dpadBtn:
      'border-[#0f380f]/35 bg-[#9bbc0f]/30 text-[#0f380f] active:bg-[#0f380f]/25 active:border-[#0f380f]/60',
    dotActive: 'bg-[#0f380f]',
    dotIdle: 'bg-[#0f380f]/25',
  },
  amber: {
    root: 'bg-[#1b1206] text-[#ffbe3d]',
    hudSurface: 'bg-[#1b1206]/75 border-[#ffbe3d]/18 text-[#ffbe3d]',
    hudBtn: 'border-[#ffbe3d]/25 bg-[#1b1206]/55 text-[#ffbe3d] hover:bg-[#ffbe3d]/12',
    muted: 'text-[#c98b24]',
    divider: 'border-[#ffbe3d]/20',
    overlayBg: 'bg-[#1b1206]/74 text-[#ffbe3d]',
    primaryBtn: 'bg-[#ffbe3d] text-[#1b1206] hover:bg-[#ffd073]',
    secondaryBtn: 'border border-[#ffbe3d]/35 bg-transparent text-[#ffbe3d] hover:bg-[#ffbe3d]/10',
    panelBg: 'bg-[#201608]/96 border-[#ffbe3d]/25 text-[#ffbe3d]',
    box: 'bg-[#ffbe3d]/10 border-[#ffbe3d]/20',
    segmentBg: 'bg-[#ffbe3d]/10 border-[#ffbe3d]/15',
    segmentActive: 'bg-[#ffbe3d] text-[#1b1206]',
    segmentIdle: 'text-[#d99d36] hover:bg-[#ffbe3d]/10',
    swatch: 'bg-[#1b1206] border-[#ffbe3d]/50',
    swatchDot: 'bg-[#ffbe3d]',
    dpadBtn:
      'border-[#ffbe3d]/35 bg-[#1b1206]/35 text-[#ffbe3d] active:bg-[#ffbe3d]/25 active:border-[#ffbe3d]/70',
    dotActive: 'bg-[#ffbe3d]',
    dotIdle: 'bg-[#ffbe3d]/25',
  },
  slate: {
    root: 'bg-[#e4e7df] text-[#1c201a]',
    hudSurface: 'bg-[#e4e7df]/78 border-[#1c201a]/15 text-[#1c201a]',
    hudBtn: 'border-[#1c201a]/22 bg-[#e4e7df]/60 text-[#1c201a] hover:bg-[#1c201a]/10',
    muted: 'text-[#555e52]',
    divider: 'border-[#1c201a]/18',
    overlayBg: 'bg-[#e4e7df]/76 text-[#1c201a]',
    primaryBtn: 'bg-[#c93b2b] text-white hover:bg-[#b03123]',
    secondaryBtn: 'border border-[#1c201a]/30 bg-transparent text-[#1c201a] hover:bg-[#1c201a]/8',
    panelBg: 'bg-[#dce0d6]/96 border-[#1c201a]/20 text-[#1c201a]',
    box: 'bg-[#1c201a]/8 border-[#1c201a]/15',
    segmentBg: 'bg-[#1c201a]/8 border-[#1c201a]/12',
    segmentActive: 'bg-[#1c201a] text-[#e4e7df]',
    segmentIdle: 'text-[#444c41] hover:bg-[#1c201a]/8',
    swatch: 'bg-[#e4e7df] border-[#1c201a]/35',
    swatchDot: 'bg-[#c93b2b]',
    dpadBtn:
      'border-[#1c201a]/25 bg-[#e4e7df]/35 text-[#1c201a] active:bg-[#1c201a]/20 active:border-[#1c201a]/50',
    dotActive: 'bg-[#1c201a]',
    dotIdle: 'bg-[#1c201a]/25',
  },
  ocean: {
    root: 'bg-[#0d2229] text-[#8ff0e6]',
    hudSurface: 'bg-[#0d2229]/75 border-[#72e6da]/20 text-[#8ff0e6]',
    hudBtn: 'border-[#72e6da]/28 bg-[#0d2229]/55 text-[#8ff0e6] hover:bg-[#72e6da]/14',
    muted: 'text-[#5cb5ae]',
    divider: 'border-[#72e6da]/20',
    overlayBg: 'bg-[#0d2229]/74 text-[#8ff0e6]',
    primaryBtn: 'bg-[#72e6da] text-[#0d2229] hover:bg-[#99f2e8]',
    secondaryBtn: 'border border-[#72e6da]/35 bg-transparent text-[#8ff0e6] hover:bg-[#72e6da]/10',
    panelBg: 'bg-[#102a33]/96 border-[#72e6da]/25 text-[#8ff0e6]',
    box: 'bg-[#72e6da]/10 border-[#72e6da]/20',
    segmentBg: 'bg-[#72e6da]/10 border-[#72e6da]/15',
    segmentActive: 'bg-[#72e6da] text-[#0d2229]',
    segmentIdle: 'text-[#6ec7bf] hover:bg-[#72e6da]/10',
    swatch: 'bg-[#0d2229] border-[#72e6da]/50',
    swatchDot: 'bg-[#ff8e5e]',
    dpadBtn:
      'border-[#72e6da]/35 bg-[#0d2229]/35 text-[#8ff0e6] active:bg-[#72e6da]/25 active:border-[#72e6da]/70',
    dotActive: 'bg-[#72e6da]',
    dotIdle: 'bg-[#72e6da]/25',
  },
  phosphor: {
    root: 'bg-[#09150d] text-[#64ff94]',
    hudSurface: 'bg-[#09150d]/76 border-[#64ff94]/20 text-[#64ff94]',
    hudBtn: 'border-[#64ff94]/28 bg-[#09150d]/55 text-[#64ff94] hover:bg-[#64ff94]/12',
    muted: 'text-[#3db865]',
    divider: 'border-[#64ff94]/20',
    overlayBg: 'bg-[#09150d]/74 text-[#64ff94]',
    primaryBtn: 'bg-[#64ff94] text-[#09150d] hover:bg-[#8cffb0]',
    secondaryBtn: 'border border-[#64ff94]/35 bg-transparent text-[#64ff94] hover:bg-[#64ff94]/10',
    panelBg: 'bg-[#0c1d12]/96 border-[#64ff94]/25 text-[#64ff94]',
    box: 'bg-[#64ff94]/10 border-[#64ff94]/20',
    segmentBg: 'bg-[#64ff94]/10 border-[#64ff94]/15',
    segmentActive: 'bg-[#64ff94] text-[#09150d]',
    segmentIdle: 'text-[#4ed47b] hover:bg-[#64ff94]/10',
    swatch: 'bg-[#09150d] border-[#64ff94]/50',
    swatchDot: 'bg-[#f7ff85]',
    dpadBtn:
      'border-[#64ff94]/35 bg-[#09150d]/35 text-[#64ff94] active:bg-[#64ff94]/25 active:border-[#64ff94]/70',
    dotActive: 'bg-[#64ff94]',
    dotIdle: 'bg-[#64ff94]/25',
  },
  sepia: {
    root: 'bg-[#efe5cc] text-[#38291d]',
    hudSurface: 'bg-[#efe5cc]/78 border-[#38291d]/18 text-[#38291d]',
    hudBtn: 'border-[#38291d]/25 bg-[#efe5cc]/60 text-[#38291d] hover:bg-[#38291d]/10',
    muted: 'text-[#6e5641]',
    divider: 'border-[#38291d]/20',
    overlayBg: 'bg-[#efe5cc]/76 text-[#38291d]',
    primaryBtn: 'bg-[#b53f34] text-[#fdf9f0] hover:bg-[#9c342b]',
    secondaryBtn: 'border border-[#38291d]/30 bg-transparent text-[#38291d] hover:bg-[#38291d]/8',
    panelBg: 'bg-[#e7dbc0]/96 border-[#38291d]/22 text-[#38291d]',
    box: 'bg-[#38291d]/8 border-[#38291d]/15',
    segmentBg: 'bg-[#38291d]/8 border-[#38291d]/12',
    segmentActive: 'bg-[#38291d] text-[#efe5cc]',
    segmentIdle: 'text-[#574130] hover:bg-[#38291d]/8',
    swatch: 'bg-[#efe5cc] border-[#38291d]/35',
    swatchDot: 'bg-[#b53f34]',
    dpadBtn:
      'border-[#38291d]/25 bg-[#efe5cc]/35 text-[#38291d] active:bg-[#38291d]/20 active:border-[#38291d]/50',
    dotActive: 'bg-[#38291d]',
    dotIdle: 'bg-[#38291d]/25',
  },
};
