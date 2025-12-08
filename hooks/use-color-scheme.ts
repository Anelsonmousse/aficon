import { useColorScheme as useRNColorScheme } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

export function useColorScheme() {
  try {
    const { effectiveTheme } = useTheme();
    return effectiveTheme;
  } catch {
    // Fallback to system color scheme if ThemeProvider is not available
    return useRNColorScheme();
  }
}
