import { useColorScheme } from 'react-native';

const light = {
  bg: '#FAF7F0',
  card: '#FFFFFF',
  text: '#1F2A24',
  muted: '#59655E',
  border: '#E5DFD1',
  accent: '#1F6B4F',
  onAccent: '#FFFFFF',
  gold: '#B8893B',
  warn: '#9A4A16',
};

const dark: typeof light = {
  bg: '#101613',
  card: '#1A231E',
  text: '#EDEAE0',
  muted: '#A8B2AB',
  border: '#2C3831',
  accent: '#6FC3A0',
  onAccent: '#101613',
  gold: '#D4A857',
  warn: '#F0A875',
};

export type Colors = typeof light;

export const useColors = (): Colors => (useColorScheme() === 'dark' ? dark : light);
