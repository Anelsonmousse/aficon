import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth } from '@/constants/api';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Notification {
  id: number;
  content: string;
  type: string;
  type_id: number;
  parent_id: number | null;
  media: string | null;
  read: boolean;
  created_at: string;
  updated_at: string;
}

interface NotificationsResponse {
  data: Notification[];
  total_count: number;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Notification | null>(null);
  const limit = 20;

  const fetchNotifications = async (currentOffset: number = 0, append: boolean = false) => {
    try {
      if (!append) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        setIsLoading(false);
        setIsLoadingMore(false);
        return;
      }

      const url = `${buildApiUrl('api/notifications/me/')}?limit=${limit}&offset=${currentOffset}`;
      const response = await fetchWithAuth(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: NotificationsResponse = await response.json();
        
        // Ensure data.data exists and is an array
        const notificationsData = data?.data || [];
        
        if (append) {
          setNotifications(prev => [...prev, ...notificationsData]);
        } else {
          setNotifications(notificationsData);
        }

        setOffset(currentOffset + notificationsData.length);
        setHasMore(notificationsData.length === limit);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchNotifications(0, false);
  }, []);

  const formatTimeAgo = (dateString: string): string => {
    const now = new Date();
    const notificationDate = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - notificationDate.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return `${diffInSeconds}s ago`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes}m ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours}h ago`;
    } else {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days}d ago`;
    }
  };

  const loadMore = () => {
    if (hasMore && !isLoadingMore && !isLoading) {
      fetchNotifications(offset, true);
    }
  };

  const markAsRead = async (notificationId: number) => {
    try {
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
        // Update the notification in the list to mark it as read
        setNotifications(prev =>
          prev.map(notif =>
            notif.id === notificationId ? { ...notif, read: true } : notif
          )
        );
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleNotificationPress = (item: Notification) => {
    // Mark as read when clicked
    if (!item.read) {
      markAsRead(item.id);
    }

    // Handle announcement type - show modal
    if (item.type === 'announcement') {
      setSelectedAnnouncement(item);
      setShowAnnouncementModal(true);
      return;
    }

    // Navigate to post if type is 'post' or 'comments' and type_id exists
    if ((item.type === 'post' || item.type === 'comments') && item.type_id) {
      router.push({
        pathname: '/post',
        params: { id: item.type_id.toString() }
      });
    } else if (item.type === 'user' && item.type_id) {
      router.push({
        pathname: '/user-profile',
        params: { userId: item.type_id.toString() }
      });
    } else if (item.type === 'feedback' && item.type_id) {
      router.push({
        pathname: '/feedback',
        params: { feedbackId: item.type_id.toString() }
      });
    }
  };

  const renderNotification = ({ item }: { item: Notification }) => {
    const thumbnailUrl = item.media 
      ? convertGsUrlToHttps(buildStorageUrl(item.media))
      : null;

    return (
      <Pressable 
        style={[styles.notificationItem, !item.read && styles.unreadNotification]}
        onPress={() => handleNotificationPress(item)}
      >
        <View style={styles.notificationContent}>
          <View style={styles.notificationTextContainer}>
            <Text style={styles.notificationText}>{item.content}</Text>
            <Text style={styles.notificationTime}>{formatTimeAgo(item.created_at)}</Text>
          </View>
          {thumbnailUrl && (
            <Image 
              source={{ uri: thumbnailUrl }} 
              style={styles.thumbnail}
              resizeMode="cover"
            />
          )}
        </View>
        {!item.read && <View style={styles.unreadIndicator} />}
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable 
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 24 }} />
      </View>
      
      {isLoading && notifications.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No notifications yet</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderNotification}
          keyExtractor={(item) => item.id.toString()}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={() => {
            if (isLoadingMore) {
              return (
                <View style={styles.footerLoading}>
                  <ActivityIndicator size="small" color="#20D5EC" />
                </View>
              );
            }
            return null;
          }}
        />
      )}

      {/* Announcement Modal */}
      <Modal
        visible={showAnnouncementModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowAnnouncementModal(false);
          setSelectedAnnouncement(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Announcement</Text>
              <Pressable
                onPress={() => {
                  setShowAnnouncementModal(false);
                  setSelectedAnnouncement(null);
                }}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
            
            {selectedAnnouncement ? (
              <ScrollView 
                style={styles.modalBody} 
                contentContainerStyle={styles.modalBodyContent}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.modalText}>{selectedAnnouncement.content || 'No content'}</Text>
                {selectedAnnouncement.media ? (
                  <Image
                    source={{ uri: convertGsUrlToHttps(buildStorageUrl(selectedAnnouncement.media)) }}
                    style={styles.modalImage}
                    resizeMode="contain"
                    onError={(error) => {
                      console.error('Image load error:', error);
                    }}
                  />
                ) : null}
                <Text style={styles.modalTime}>{formatTimeAgo(selectedAnnouncement.created_at)}</Text>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  },
  notificationItem: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: '#000',
  },
  unreadNotification: {
    backgroundColor: 'rgba(32, 213, 236, 0.05)',
  },
  notificationContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notificationTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  notificationText: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  notificationTime: {
    color: '#999',
    fontSize: 12,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  unreadIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#20D5EC',
    position: 'absolute',
    right: 16,
    top: 16,
  },
  footerLoading: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    width: '90%',
    maxWidth: 500,
    maxHeight: '85%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalBody: {
    maxHeight: 500,
  },
  modalBodyContent: {
    paddingVertical: 8,
  },
  modalText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
  },
  modalImage: {
    width: '100%',
    minHeight: 200,
    maxHeight: 400,
    borderRadius: 12,
    marginBottom: 16,
    marginTop: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalTime: {
    color: '#999',
    fontSize: 12,
    marginTop: 8,
  },
});
