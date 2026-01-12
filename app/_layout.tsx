import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import 'react-native-reanimated';

import { RefreshProvider } from '@/contexts/RefreshContext';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { UploadProvider } from '@/contexts/UploadContext';
import { VideoProvider } from '@/contexts/VideoContext';
import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootLayoutContent() {
  const { effectiveTheme } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const notificationListener = useRef<Notifications.Subscription>();
  const responseListener = useRef<Notifications.Subscription>();

  const markNotificationAsRead = async (notificationId: number) => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!accessToken) return;

      const response = await fetchWithAuth(
        buildApiUrl(`api/notifications/${notificationId}/read`),
        {
          method: 'PUT',
          headers: {
            'accept': 'application/json',
          },
        }
      );

      if (response.ok) {
        console.log(`✅ Notification ${notificationId} marked as read`);
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleNotificationTap = async (response: Notifications.NotificationResponse) => {
    const notification = response.notification;
    const data = notification.request.content.data;

    console.log('Handling notification tap with data:', data);

    try {
      // Check if user is logged in
      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!accessToken) {
        // User not logged in, navigate to sign in
        router.push('/auth/sign_in');
        return;
      }

      // Mark notification as read if notification_id is available
      if (data?.notification_id) {
        markNotificationAsRead(data.notification_id);
      }

      // Handle different notification types based on data
      if (data) {
        // Navigate based on notification type
        // Use type_id for post and comment types
        if ((data.type === 'post' || data.type === 'comments') && data.type_id) {
          // Navigate to post detail page
          router.push({
            pathname: '/post',
            params: { id: data.type_id.toString() }
          });
        } else if (data.type === 'post' && data.post_id) {
          // Fallback: use post_id if type_id not available
          router.push({
            pathname: '/post',
            params: { id: data.post_id.toString() }
          });
        } else if (data.type === 'user' && data.user_id) {
          // Navigate to user profile
          router.push({
            pathname: '/user-profile',
            params: { userId: data.user_id.toString() }
          });
        } else if (data.type === 'comment' && data.post_id) {
          // Navigate to post with comment
          router.push({
            pathname: '/post',
            params: { id: data.post_id.toString() }
          });
        } else if (data.type === 'follow' && data.user_id) {
          // Navigate to user profile
          router.push({
            pathname: '/user-profile',
            params: { userId: data.user_id.toString() }
          });
        } else if (data.type === 'like' && data.post_id) {
          // Navigate to post
          router.push({
            pathname: '/post',
            params: { id: data.post_id.toString() }
          });
        } else if (data.type === 'announcement') {
          // Navigate to notifications screen for announcements (modal will be shown there)
          router.push('/notifications');
        } else if (data.type === 'feedback' && data.type_id) {
          // Navigate to feedback page with specific feedback ID
          router.push({
            pathname: '/feedback',
            params: { feedbackId: data.type_id.toString() }
          });
        } else if (data.screen) {
          // If backend sends a screen parameter, navigate to it
          router.push(data.screen as any);
        } else {
          // Default: navigate to notifications screen
          router.push('/notifications');
        }
      } else {
        // No data, navigate to notifications screen
        router.push('/notifications');
      }
    } catch (error) {
      console.error('Error handling notification tap:', error);
      // Fallback: navigate to home
      try {
        router.push('/(tabs)');
      } catch (navError) {
        console.error('Navigation error:', navError);
      }
    }
  };

  useEffect(() => {
    // Handle notification received while app is in foreground
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
      // You can show a custom in-app notification here if needed
      // The default handler in utils/notifications.ts will show the alert
    });

    // Handle notification tap (works for foreground, background, and quit states)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification tapped:', response);
      handleNotificationTap(response);
    });

    // Check if app was opened from a notification (when app was in quit state)
    Notifications.getLastNotificationResponseAsync()
      .then(response => {
        if (response) {
          console.log('App opened from notification:', response);
          // Small delay to ensure navigation is ready
          setTimeout(() => {
            handleNotificationTap(response);
          }, 1000);
        }
      })
      .catch(error => {
        console.error('Error getting last notification response:', error);
      });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [router]);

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
        <Stack.Screen name="feedback" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="become-sponsor" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="upload" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="notifications" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="post" options={{ headerShown: false, presentation: 'card' }} />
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
        <Stack.Screen name="sponsor" options={{ headerShown: false, presentation: 'card' }} />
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
