import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { RefreshProvider } from '@/contexts/RefreshContext';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { UploadProvider } from '@/contexts/UploadContext';
import { VideoProvider } from '@/contexts/VideoContext';

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootLayoutContent() {
  const { effectiveTheme } = useTheme();

  return (
    <NavigationThemeProvider value={effectiveTheme === 'dark' ? DarkTheme : DefaultTheme}>
      <RefreshProvider>
        <UploadProvider>
          <VideoProvider>
            <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auth" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="edit-profile" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="user-profile" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="balance" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="privacy" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="help-center" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="become-sponsor" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="upload" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="notifications" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="followers" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="following" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="user-followers" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="user-following" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen 
          name="category-videos" 
          options={{ 
            headerShown: true, 
            presentation: 'card', 
            headerBackTitle: '',
            headerStyle: { backgroundColor: '#000' },
            headerTintColor: '#fff',
            headerTitleStyle: { color: '#fff', fontWeight: '700' },
          }} 
        />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        </Stack>
          </VideoProvider>
        </UploadProvider>
      </RefreshProvider>
      <StatusBar style={effectiveTheme === 'dark' ? 'light' : 'dark'} />
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootLayoutContent />
    </ThemeProvider>
  );
}
