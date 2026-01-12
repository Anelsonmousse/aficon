import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure how notifications are handled when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Register for push notifications and get the device token
 * @returns Device token (Expo push token) or null if registration fails
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  try {
    console.log('📱 Starting push notification registration...');
    
    // Request permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    console.log('📱 Existing permission status:', existingStatus);
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      console.log('📱 Requesting push notification permissions...');
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
      console.log('📱 Permission request result:', status);
    }
    
    if (finalStatus !== 'granted') {
      console.log('❌ Failed to get push notification permissions!');
      return null;
    }
    
    // Configure Android channel for notifications first
    if (Platform.OS === 'android') {
      try {
        console.log('📱 Configuring Android notification channel...');
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
        console.log('✅ Android notification channel configured');
      } catch (channelError) {
        console.warn('⚠️ Error setting notification channel:', channelError);
        // Continue even if channel setup fails
      }
    }
    
    // Get the Expo push token
    console.log('🔑 Attempting to get Expo push token...');
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: '6cc0d7b5-5cce-440c-8404-10fd5d1bc023', // From app.json
    });
    
    const deviceToken = tokenData.data;
    console.log('✅ Device token retrieved:', deviceToken);
    
    return deviceToken;
  } catch (error: any) {
    // Handle Firebase initialization errors gracefully
    if (error?.message?.includes('FirebaseApp') || error?.message?.includes('Firebase')) {
      console.warn('⚠️ Firebase not initialized - push notifications may not work on Android.');
      console.warn('💡 This is expected in development preview. To fix:');
      console.warn('   1. Ensure google-services.json is properly configured');
      console.warn('   2. Build a development build with: eas build --profile development --platform android');
      console.warn('   3. Or use a production build where Firebase is properly initialized');
      console.error('🔴 Full error:', error?.message || error);
      return null;
    }
    console.error('❌ Error registering for push notifications:', error);
    console.error('🔴 Error details:', {
      message: error?.message,
      code: error?.code,
      stack: error?.stack,
    });
    return null;
  }
}

/**
 * Get the current device token if already registered
 * @returns Device token or null
 */
export async function getDeviceToken(): Promise<string | null> {
  try {
    // First check if permissions are granted
    const { status } = await Notifications.getPermissionsAsync();
    console.log('📱 Push notification permission status:', status);
    
    if (status !== 'granted') {
      console.log('⚠️ Push notification permissions not granted. Requesting...');
      const { status: newStatus } = await Notifications.requestPermissionsAsync();
      console.log('📱 New permission status after request:', newStatus);
      
      if (newStatus !== 'granted') {
        console.log('❌ Push notification permissions denied by user');
        return null;
      }
    }

    console.log('🔑 Attempting to get Expo push token...');
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: '6cc0d7b5-5cce-440c-8404-10fd5d1bc023',
    });
    
    console.log('✅ Successfully retrieved device token:', tokenData.data);
    return tokenData.data;
  } catch (error: any) {
    // Handle Firebase initialization errors gracefully
    if (error?.message?.includes('FirebaseApp') || error?.message?.includes('Firebase')) {
      console.warn('⚠️ Firebase not initialized - push notifications may not work on Android.');
      console.warn('💡 This is expected in development preview. To fix:');
      console.warn('   1. Ensure google-services.json is properly configured');
      console.warn('   2. Build a development build with: eas build --profile development --platform android');
      console.warn('   3. Or use a production build where Firebase is properly initialized');
      console.error('🔴 Full error:', error?.message || error);
      return null;
    }
    console.error('❌ Error getting device token:', error);
    console.error('🔴 Error details:', {
      message: error?.message,
      code: error?.code,
      stack: error?.stack,
    });
    return null;
  }
}

/**
 * Get the last notification response (useful for checking if app was opened from notification)
 * @returns Last notification response or null
 */
export async function getLastNotificationResponse(): Promise<Notifications.NotificationResponse | null> {
  try {
    return await Notifications.getLastNotificationResponseAsync();
  } catch (error) {
    console.error('Error getting last notification response:', error);
    return null;
  }
}

