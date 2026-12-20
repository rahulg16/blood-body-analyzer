import {
  Card,
  createTheme,
  rem,
  type MantineColorsTuple,
} from '@mantine/core';

const tealAccent: MantineColorsTuple = [
  '#ecfbf8',
  '#d8f3ee',
  '#b0e6dc',
  '#85d8c8',
  '#62ccb8',
  '#4cc5ae',
  '#3ec1a8',
  '#2faa93',
  '#239882',
  '#0f766e',
];

const slate: MantineColorsTuple = [
  '#f5f7f9',
  '#e8ecef',
  '#ced7dd',
  '#b1c0ca',
  '#98acb9',
  '#879fae',
  '#7e97a9',
  '#6b8495',
  '#5d7586',
  '#4b6678',
];

const statusGood: MantineColorsTuple = [
  '#ebfbf2',
  '#d8f3e4',
  '#b1e5c8',
  '#87d6a9',
  '#64ca8f',
  '#4ec27f',
  '#41be76',
  '#31a764',
  '#279558',
  '#167a48',
];

const statusCaution: MantineColorsTuple = [
  '#fff9e1',
  '#fff1cc',
  '#ffe29b',
  '#ffd264',
  '#ffc438',
  '#ffbb1c',
  '#ffb709',
  '#e3a100',
  '#ca8f00',
  '#af7a00',
];

const statusAttention: MantineColorsTuple = [
  '#fff1f1',
  '#ffe3e3',
  '#ffc9c9',
  '#ffa8a8',
  '#ff8787',
  '#ff6f6f',
  '#fa5f5f',
  '#e04f4f',
  '#c84545',
  '#b53a3a',
];

export const theme = createTheme({
  primaryColor: 'tealAccent',
  primaryShade: { light: 9, dark: 4 },
  colors: {
    tealAccent,
    slate,
    statusGood,
    statusCaution,
    statusAttention,
  },
  defaultRadius: 'md',
  fontFamily:
    '"Avenir Next", "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
  headings: {
    fontFamily:
      '"Avenir Next", "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
    fontWeight: '650',
    sizes: {
      h1: { fontSize: rem(36), lineHeight: '1.15' },
      h2: { fontSize: rem(28), lineHeight: '1.2' },
      h3: { fontSize: rem(22), lineHeight: '1.3' },
    },
  },
  black: '#1f2a2e',
  white: '#fcfefd',
  radius: {
    xs: rem(6),
    sm: rem(8),
    md: rem(12),
    lg: rem(16),
    xl: rem(24),
  },
  spacing: {
    xs: rem(8),
    sm: rem(12),
    md: rem(16),
    lg: rem(24),
    xl: rem(32),
  },
  shadows: {
    xs: '0 1px 2px rgba(31, 42, 46, 0.04), 0 1px 1px rgba(31, 42, 46, 0.03)',
    sm: '0 4px 10px rgba(31, 42, 46, 0.05), 0 1px 2px rgba(31, 42, 46, 0.04)',
    md: '0 10px 24px rgba(31, 42, 46, 0.08), 0 2px 6px rgba(31, 42, 46, 0.04)',
    lg: '0 18px 40px rgba(31, 42, 46, 0.10), 0 4px 10px rgba(31, 42, 46, 0.05)',
  },
  other: {
    statusColors: {
      good: 'statusGood',
      borderline: 'statusCaution',
      needsAttention: 'statusCaution',
      concerning: 'statusAttention',
      unknown: 'slate',
      noData: 'slate',
    },
    surface: '#ffffff',
    surfaceMuted: '#f7faf9',
    borderSubtle: '#dbe5e3',
  },
  components: {
    Card: Card.extend({
      defaultProps: {
        radius: 'lg',
        padding: 'lg',
        withBorder: true,
      },
      styles: {
        root: {
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          borderColor: '#dbe5e3',
          boxShadow: '0 6px 18px rgba(31, 42, 46, 0.05)',
        },
      },
    }),
    Button: {
      defaultProps: {
        radius: 'md',
      },
    },
    TextInput: {
      defaultProps: {
        radius: 'md',
      },
    },
    NumberInput: {
      defaultProps: {
        radius: 'md',
      },
    },
    Select: {
      defaultProps: {
        radius: 'md',
      },
    },
    Paper: {
      styles: {
        root: {
          borderColor: '#dbe5e3',
        },
      },
    },
  },
});
