import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PrivacyScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [profilePrivate, setProfilePrivate] = useState(false);
  const [hideLikes, setHideLikes] = useState(false);
  const [hideFollowers, setHideFollowers] = useState(false);
  const [allowMessages, setAllowMessages] = useState(true);
  const [showActivityStatus, setShowActivityStatus] = useState(true);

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

  const privacySections = [
    {
      title: 'Account Privacy',
      items: [
        {
          id: 'private',
          title: 'Private Account',
          subtext: 'Only approved followers can see your content',
          type: 'switch',
          value: profilePrivate,
          onToggle: setProfilePrivate,
        },
        {
          id: 'hideLikes',
          title: 'Hide Like Counts',
          subtext: 'Hide the number of likes on your posts',
          type: 'switch',
          value: hideLikes,
          onToggle: setHideLikes,
        },
        {
          id: 'hideFollowers',
          title: 'Hide Follower Count',
          subtext: 'Hide your follower and following counts',
          type: 'switch',
          value: hideFollowers,
          onToggle: setHideFollowers,
        },
      ],
    },
    {
      title: 'Interactions',
      items: [
        {
          id: 'messages',
          title: 'Allow Messages',
          subtext: 'Let others send you direct messages',
          type: 'switch',
          value: allowMessages,
          onToggle: setAllowMessages,
        },
        {
          id: 'activity',
          title: 'Show Activity Status',
          subtext: 'Show when you were last active',
          type: 'switch',
          value: showActivityStatus,
          onToggle: setShowActivityStatus,
        },
      ],
    },
    {
      title: 'Data & Security',
      items: [
        {
          id: 'blocked',
          title: 'Blocked Accounts',
          subtext: 'Manage blocked users',
          type: 'arrow',
        },
        {
          id: 'download',
          title: 'Download Your Data',
          subtext: 'Get a copy of your data',
          type: 'arrow',
        },
        {
          id: 'delete',
          title: 'Delete Account',
          subtext: 'Permanently delete your account',
          type: 'arrow',
          danger: true,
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
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Privacy</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {privacySections.map((section, sectionIndex) => (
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
                      }
                    }}
                  >
                    <View style={styles.settingItemLeft}>
                      <Text style={[
                        styles.settingText, 
                        dynamicStyles.settingText,
                        item.danger && styles.dangerText
                      ]}>
                        {item.title}
                      </Text>
                      {item.subtext && (
                        <Text style={[styles.settingSubtext, dynamicStyles.settingSubtext]}>{item.subtext}</Text>
                      )}
                    </View>
                    <View style={styles.settingItemRight}>
                      {item.type === 'switch' && (
                        <Switch
                          value={item.value}
                          onValueChange={item.onToggle}
                          trackColor={{ false: isDark ? '#333' : '#e0e0e0', true: '#20D5EC' }}
                          thumbColor={item.value ? '#fff' : '#f4f3f4'}
                        />
                      )}
                      {item.type === 'arrow' && (
                        <Ionicons name="chevron-forward" size={20} color={isDark ? '#666' : '#999'} />
                      )}
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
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
  dangerText: {
    color: '#ff3b30',
  },
  settingSubtext: {
    fontSize: 13,
    color: '#666',
  },
  settingItemRight: {
    marginLeft: 12,
  },
});

