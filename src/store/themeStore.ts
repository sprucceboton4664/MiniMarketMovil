import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'auto';

interface ThemeState {
  mode: ThemeMode;
  isDark: boolean;
  
  // Actions
  setTheme: (mode: ThemeMode) => void;
  loadTheme: () => Promise<void>;
}

const getSystemTheme = () => {
  try {
    return Appearance.getColorScheme() === 'dark';
  } catch (error) {
    console.log('Error getting system theme, defaulting to light');
    return false;
  }
};

export const useThemeStore = create<ThemeState>((set) => ({
  mode: 'auto',
  isDark: getSystemTheme(),

  setTheme: async (mode: ThemeMode) => {
    console.log('Setting theme to:', mode);
    await AsyncStorage.setItem('theme_mode', mode);
    
    let isDark = false;
    if (mode === 'dark') {
      isDark = true;
    } else if (mode === 'light') {
      isDark = false;
    } else if (mode === 'auto') {
      isDark = getSystemTheme();
    }
    
    console.log('Theme set - mode:', mode, 'isDark:', isDark);
    set({ mode, isDark });
  },

  loadTheme: async () => {
    try {
      const savedMode = await AsyncStorage.getItem('theme_mode') as ThemeMode;
      const mode = savedMode || 'auto';
      
      let isDark = false;
      if (mode === 'dark') {
        isDark = true;
      } else if (mode === 'light') {
        isDark = false;
      } else if (mode === 'auto') {
        isDark = getSystemTheme();
      }
      
      console.log('Theme loaded - mode:', mode, 'isDark:', isDark);
      set({ mode, isDark });
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  },
}));
