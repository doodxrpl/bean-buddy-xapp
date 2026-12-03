import { xamanTheme } from './xapp';

// Colours. The default is Bean Buddy's own cream/brown look. Inside Xaman (or with ?theme=dark in a browser) the palette follows
// Xaman's xAppStyle theme: DARK / MOONLIGHT / ROYAL use Xaman's own page + card colours (read from the
// xumm.app/assets/themes/xapp/* stylesheets at build time; nothing is loaded from there at runtime).
const LIGHT = {
  bg: '#FFF6E6', card: '#FFFFFF', surface: '#FFFFFF', well: '#F3E6D0', ink: '#3B2414', soft: '#7A5A43', bean: '#7B3F1D', jelly: '#D6336C',
  pantry: '#C47A2C', odd: '#6F42C1', drift: '#4C8BB5', line: '#EEDCC0', accent: '#2F9E44', gold: '#F2B705', danger: '#C92A2A', tintA: '#FFE9C2', tintB: '#FFF2CC',
};
const DARKISH = { ink: '#F4EBE0', soft: '#B0B4C2', bean: '#C97E36', jelly: '#F06595', pantry: '#E0953F', odd: '#9775FA', drift: '#74A9D8', accent: '#3BDC96', gold: '#F2B705', danger: '#FF7B7B', tintB: '#3A3322' };
const PALETTES = {
  light: LIGHT,
  dark: { ...LIGHT, ...DARKISH, bg: '#000000', tintA: '#1D1A12', card: '#181A21', surface: '#222632', well: '#2A2E3A', line: '#2F3442' },
  moonlight: { ...LIGHT, ...DARKISH, bg: '#181A21', tintA: '#2A2E3A', card: '#2A2E3A', surface: '#353A49', well: '#3D4352', line: '#3D4352' },
  royal: { ...LIGHT, ...DARKISH, bg: '#030B36', tintA: '#1A224A', card: '#1A224A', surface: '#232D5E', well: '#2C3772', line: '#2C3772' },
};
export const THEME = xamanTheme();
export const IS_DARK = THEME !== 'light';
export const C = { ...PALETTES[THEME] };
export const TIER: Record<string, string> = {
  common: '#8D8D8D', uncommon: '#2F9E44', rare: '#1C7ED6', epic: '#9C36B5', legendary: '#F08C00', mythic: '#E03131',
};
export const famColor = (f?: string) => (C as any)[f || ''] || C.bean;
export const FAMILY_EMOJI: Record<string, string> = { jelly: '🍇', pantry: '🥫', odd: '🌀', drift: '🎈' };
