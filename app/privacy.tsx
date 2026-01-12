import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PrivacyScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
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
    dangerItem: {
      backgroundColor: isDark ? '#2a1a1a' : '#fff5f5',
    },
    settingText: { color: isDark ? '#fff' : '#000' },
    settingSubtext: { color: isDark ? '#999' : '#666' },
    modalContent: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
    },
    modalTitle: { color: isDark ? '#fff' : '#000' },
    modalMessage: { color: isDark ? '#999' : '#666' },
    modalCancelButton: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    modalCancelText: { color: isDark ? '#fff' : '#000' },
  };

  const privacySections = [
    {
      title: 'Data & Security',
      items: [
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
                      item.danger && styles.dangerItem,
                      item.danger && dynamicStyles.dangerItem,
                      itemIndex !== section.items.length - 1 && styles.settingItemBorder
                    ]}
                    onPress={() => {
                      if (item.type === 'arrow') {
                        if (item.id === 'download') {
                          // Handle download data
                          Alert.alert(
                            'Download Your Data',
                            'Your data will be sent to your registered email address. It may take several days to process. You will receive an email notification when your data is ready for download.',
                            [
                              {
                                text: 'OK',
                                style: 'default',
                              },
                            ]
                          );
                        } else if (item.id === 'delete') {
                          // Show delete account warning modal
                          setShowDeleteModal(true);
                        }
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

      {/* Delete Account Warning Modal */}
      <Modal
        visible={showDeleteModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => !isDeleting && setShowDeleteModal(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => !isDeleting && setShowDeleteModal(false)}
        >
          <Pressable 
            style={[styles.modalContent, dynamicStyles.modalContent]} 
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Ionicons name="warning-outline" size={48} color="#ff3b30" />
              <Text style={[styles.modalTitle, dynamicStyles.modalTitle]}>Delete Account</Text>
              <Text style={[styles.modalMessage, dynamicStyles.modalMessage]}>
                Your account will become inactive for the next 7 days before it is finally deleted. During this period, you won't be able to log in with this account. After 7 days, your account and all associated data will be permanently deleted and cannot be recovered.
              </Text>
            </View>
            
            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, styles.modalCancelButton, dynamicStyles.modalCancelButton]}
                onPress={() => setShowDeleteModal(false)}
                disabled={isDeleting}
              >
                <Text style={[styles.modalButtonText, dynamicStyles.modalCancelText]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalConfirmButton]}
                onPress={async () => {
                  setIsDeleting(true);
                  try {
                    const response = await fetchWithAuth(buildApiUrl('/api/user/me/'), {
                      method: 'DELETE',
                      headers: {
                        'accept': 'application/json',
                      },
                    });

                    if (response.ok) {
                      const data = await response.json();
                      setShowDeleteModal(false);
                      // Clear all AsyncStorage data
                      await AsyncStorage.clear();
                      // Navigate to sign in page
                      Alert.alert(
                        'Account Deleted',
                        'Your account deletion request has been processed. Your account will be inactive for 7 days before final deletion.',
                        [
                          {
                            text: 'OK',
                            onPress: () => router.replace('/auth/sign_in'),
                          },
                        ]
                      );
                    } else {
                      const errorData = await response.json().catch(() => ({}));
                      const errorMsg = errorData.detail || errorData.message || 'Failed to delete account';
                      Alert.alert('Error', errorMsg);
                    }
                  } catch (error) {
                    console.error('Error deleting account:', error);
                    Alert.alert('Error', 'Failed to delete account. Please try again.');
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalConfirmText}>Confirm Delete</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  },
  scrollContent: {
    padding: 20,
    paddingTop: 24,
  },
  sectionContainer: {
    marginBottom: 24,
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
    paddingVertical: 18,
    backgroundColor: '#f8f9fa',
    minHeight: 72,
  },
  dangerItem: {
    backgroundColor: '#fff5f5',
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
    fontWeight: '600',
  },
    dangerSubtext: {
      color: '#ff6b6b',
    },
    settingSubtext: {
      fontSize: 13,
      color: '#666',
      lineHeight: 18,
      marginTop: 2,
    },
    settingItemRight: {
      marginLeft: 12,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    modalContent: {
      backgroundColor: '#fff',
      borderRadius: 16,
      padding: 24,
      width: '100%',
      maxWidth: 400,
    },
    modalHeader: {
      alignItems: 'center',
      marginBottom: 24,
    },
    modalTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: '#000',
      marginTop: 12,
      marginBottom: 12,
    },
    modalMessage: {
      fontSize: 14,
      color: '#666',
      textAlign: 'center',
      lineHeight: 20,
    },
    modalButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    modalButton: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 8,
      alignItems: 'center',
    },
    modalCancelButton: {
      backgroundColor: '#f8f9fa',
      borderWidth: 1,
      borderColor: '#e9ecef',
    },
    modalConfirmButton: {
      backgroundColor: '#ff3b30',
    },
    modalButtonText: {
      fontSize: 16,
      fontWeight: '600',
    },
    modalConfirmText: {
      color: '#fff',
    },
});

