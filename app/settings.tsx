import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState, useEffect, useCallback } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';

type ThemeOption = 'system' | 'light' | 'dark';

export default function SettingsScreen() {
  const router = useRouter();
  const { themePreference, setThemePreference, effectiveTheme } = useTheme();
  const isDark = effectiveTheme === 'dark';
  
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);

  // Fetch settings from API
  const fetchSettings = useCallback(async () => {
    try {
      setIsLoadingSettings(true);
      const response = await fetchWithAuth(buildApiUrl('/api/settings/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setNotificationsEnabled(data.push_notification || false);
      } else {
        // If settings don't exist yet, defaults will be used
        console.error('Error fetching settings:', response.status);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
      // Use defaults if fetch fails
    } finally {
      setIsLoadingSettings(false);
    }
  }, []);

  // Update push notification setting
  const handlePushNotificationToggle = async (value: boolean) => {
    setIsUpdatingSettings(true);
    try {
      const response = await fetchWithAuth(buildApiUrl('/api/settings/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          push_notification: value,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setNotificationsEnabled(data.push_notification || false);
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.detail || errorData.message || 'Failed to update settings';
        Alert.alert('Error', errorMsg);
        // Revert the toggle if update failed
        setNotificationsEnabled(!value);
      }
    } catch (error) {
      console.error('Error updating settings:', error);
      Alert.alert('Error', 'Failed to update settings. Please try again.');
      // Revert the toggle if update failed
      setNotificationsEnabled(!value);
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  // Fetch settings on mount
  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    headerTitle: { color: isDark ? '#fff' : '#000' },
    section: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    sectionTitle: { color: isDark ? '#999' : '#666' },
    settingItem: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    settingText: { color: isDark ? '#fff' : '#000' },
    settingSubtext: { color: isDark ? '#999' : '#666' },
  };

  const settingsSections = [
    {
      title: 'Notifications',
      items: [
        {
          id: 'push',
          title: 'Push Notifications',
          subtext: 'Receive notifications on your device',
          type: 'switch',
          value: notificationsEnabled,
          onToggle: handlePushNotificationToggle,
        },
      ],
    },
    {
      title: 'Appearance',
      items: [
        {
          id: 'system',
          title: 'System Settings',
          subtext: 'Follow device theme',
          type: 'option',
          value: themePreference === 'system',
        },
        {
          id: 'light',
          title: 'Light Mode',
          subtext: 'Always use light theme',
          type: 'option',
          value: themePreference === 'light',
        },
        {
          id: 'dark',
          title: 'Dark Mode',
          subtext: 'Always use dark theme',
          type: 'option',
          value: themePreference === 'dark',
        },
      ],
    },
    {
      title: 'Account',
      items: [
        {
          id: 'language',
          title: 'Language',
          subtext: 'English',
          type: 'arrow',
        },
        {
          id: 'currency',
          title: 'Currency',
          subtext: 'USD',
          type: 'arrow',
        },
      ],
    },
    {
      title: 'About',
      items: [
        {
          id: 'version',
          title: 'App Version',
          subtext: '1.0.0',
          type: 'text',
        },
        {
          id: 'terms',
          title: 'Terms of Service',
          type: 'arrow',
        },
        {
          id: 'privacy',
          title: 'Privacy Policy',
          type: 'arrow',
        },
      ],
    },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
      <View style={[styles.container, dynamicStyles.container]}>
        {/* Header */}
        <View style={[styles.header, dynamicStyles.header]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={isDark ? '#fff' : '#000'} />
          </Pressable>
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Settings</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {isLoadingSettings ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#20D5EC" />
            </View>
          ) : (
            settingsSections.map((section, sectionIndex) => (
            <View key={sectionIndex} style={styles.sectionContainer}>
              <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>{section.title}</Text>
              <View style={[styles.section, dynamicStyles.section]}>
                {section.items.map((item, itemIndex) => (
                  <Pressable
                    key={item.id}
                    style={[
                      styles.settingItem,
                      dynamicStyles.settingItem,
                      itemIndex !== section.items.length - 1 && styles.settingItemBorder
                    ]}
                    onPress={() => {
                      if (item.type === 'arrow') {
                        // Handle navigation
                      } else if (item.type === 'option' && item.id) {
                        // Handle theme selection
                        setThemePreference(item.id as ThemeOption);
                      }
                    }}
                  >
                    <View style={styles.settingItemLeft}>
                      <Text style={[styles.settingText, dynamicStyles.settingText]}>{item.title}</Text>
                      {item.subtext && (
                        <Text style={[styles.settingSubtext, dynamicStyles.settingSubtext]}>{item.subtext}</Text>
                      )}
                    </View>
                    <View style={styles.settingItemRight}>
                      {item.type === 'switch' && (
                        <>
                          {isUpdatingSettings ? (
                            <ActivityIndicator size="small" color="#20D5EC" />
                          ) : (
                            <Switch
                              value={item.value}
                              onValueChange={item.onToggle}
                              trackColor={{ false: isDark ? '#333' : '#e0e0e0', true: '#20D5EC' }}
                              thumbColor={item.value ? '#fff' : '#f4f3f4'}
                              disabled={isUpdatingSettings}
                            />
                          )}
                        </>
                      )}
                      {item.type === 'option' && (
                        <View style={[
                          styles.radioButton,
                          { borderColor: item.value ? '#20D5EC' : (isDark ? '#666' : '#999') }
                        ]}>
                          {item.value && (
                            <View style={[styles.radioButtonInner, { backgroundColor: '#20D5EC' }]} />
                          )}
                        </View>
                      )}
                      {item.type === 'arrow' && (
                        <Ionicons name="chevron-forward" size={20} color={isDark ? '#666' : '#999'} />
                      )}
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
            ))
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  sectionContainer: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  section: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#f8f9fa',
  },
  settingItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  settingItemLeft: {
    flex: 1,
  },
  settingText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    marginBottom: 4,
  },
  settingSubtext: {
    fontSize: 13,
    color: '#666',
  },
  settingItemRight: {
    marginLeft: 12,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
});

