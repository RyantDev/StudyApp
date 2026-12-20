/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

/** Colores de StudyApp por función, en claro y oscuro. */
export const Palette = {
  light: {
    bg: '#F8F7FF',
    surface: '#FFFFFF',
    field: '#FAFAFA',
    text: '#1E1B4B',
    textSoft: '#4B5563',
    muted: '#6B7280',
    border: '#E5E7EB',
    track: '#ECEBF3',
    primary: '#7C3AED',
    primarySoft: '#EDE9FE',
    primaryText: '#7C3AED',
    header: '#5B21B6',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    warn: '#B45309',
    warnSoft: '#FEF3C7',
    ok: '#047857',
    okSoft: '#D1FAE5',
  },
  dark: {
    bg: '#121018',
    surface: '#1E1B29',
    field: '#272335',
    text: '#F3F1FA',
    textSoft: '#CBC6DA',
    muted: '#A29CB5',
    border: '#37324A',
    track: '#37324A',
    primary: '#7C3AED',
    primarySoft: '#35255C',
    primaryText: '#C4B5FD',
    header: '#3B0764',
    danger: '#FCA5A5',
    dangerSoft: '#4A1D24',
    warn: '#FCD34D',
    warnSoft: '#43330F',
    ok: '#6EE7B7',
    okSoft: '#123D30',
  },
};

export type Theme = typeof Palette.light;
