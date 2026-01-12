import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface FeedbackItem {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

interface FeedbackResponse {
  data: FeedbackItem[];
  total_count: number;
}

export default function FeedbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ feedbackId?: string }>();
  const insets = useSafeAreaInsets();
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);
  const [responseText, setResponseText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const limit = 20;
  const feedbackIdFromParams = params.feedbackId ? parseInt(params.feedbackId) : null;

  const fetchFeedbackItems = async (currentOffset: number = 0, append: boolean = false) => {
    try {
      if (!append) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        Alert.alert('Error', 'Please log in to view feedback');
        router.push('/auth/sign_in');
        return;
      }

      const url = `${buildApiUrl('api/feedback/')}?limit=${limit}&offset=${currentOffset}`;
      const response = await fetchWithAuth(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: FeedbackResponse = await response.json();
        const items = data?.data || [];
        
        if (append) {
          setFeedbackItems(prev => [...prev, ...items]);
        } else {
          setFeedbackItems(items);
        }

        setOffset(currentOffset + items.length);
        setHasMore(items.length === limit);

        // If we have a feedbackId from params, auto-select that feedback item
        if (!append && feedbackIdFromParams) {
          const targetItem = items.find(item => item.id === feedbackIdFromParams);
          if (targetItem) {
            setSelectedFeedback(targetItem);
          } else {
            // If not found in first page, might be in later pages - try to find it
            // For now, just show a message or continue loading
            console.log('Feedback item not found in first page, may need to load more');
          }
        }
      } else {
        if (!append) {
          Alert.alert('Error', 'Failed to load feedback items');
        }
      }
    } catch (error) {
      console.error('Error fetching feedback items:', error);
      if (!append) {
        Alert.alert('Error', 'Failed to load feedback items. Please check your connection.');
      }
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchFeedbackItems(0, false);
  }, []);

  // Auto-select feedback item when feedbackId param is provided
  useEffect(() => {
    if (feedbackIdFromParams && feedbackItems.length > 0 && !selectedFeedback) {
      const targetItem = feedbackItems.find(item => item.id === feedbackIdFromParams);
      if (targetItem) {
        setSelectedFeedback(targetItem);
      }
    }
  }, [feedbackItems, feedbackIdFromParams]);

  const loadMore = () => {
    if (hasMore && !isLoadingMore && !isLoading) {
      fetchFeedbackItems(offset, true);
    }
  };

  const formatTimeAgo = (dateString: string): string => {
    const now = new Date();
    const feedbackDate = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - feedbackDate.getTime()) / 1000);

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

  const handleSelectFeedback = (item: FeedbackItem) => {
    setSelectedFeedback(item);
    setResponseText('');
  };

  const handleCloseResponse = () => {
    setSelectedFeedback(null);
    setResponseText('');
  };

  const handleSubmit = async () => {
    if (!responseText.trim()) {
      Alert.alert('Error', 'Please enter your feedback');
      return;
    }

    if (!selectedFeedback) {
      Alert.alert('Error', 'No feedback item selected');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        Alert.alert('Error', 'Please log in to submit feedback');
        router.push('/auth/sign_in');
        return;
      }

      const response = await fetchWithAuth(
        buildApiUrl('api/feedback/response/'),
        {
          method: 'POST',
          headers: {
            'accept': 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            feedback_id: selectedFeedback.id,
            content: responseText.trim(),
          }),
        }
      );

      if (response.ok) {
        Alert.alert('Success', 'Thank you for your feedback! We appreciate your input.', [
          { text: 'OK', onPress: () => handleCloseResponse() }
        ]);
        setResponseText('');
      } else {
        const errorData = await response.json().catch(() => ({}));
        Alert.alert('Error', errorData.detail || 'Failed to submit feedback. Please try again.');
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
      Alert.alert('Error', 'Failed to submit feedback. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFeedbackItem = ({ item }: { item: FeedbackItem }) => (
    <Pressable
      style={styles.feedbackItem}
      onPress={() => handleSelectFeedback(item)}
    >
      <View style={styles.feedbackItemHeader}>
        <Text style={styles.feedbackItemTitle}>{item.title}</Text>
        <Text style={styles.feedbackItemTime}>{formatTimeAgo(item.created_at)}</Text>
      </View>
      <Text style={styles.feedbackItemContent} numberOfLines={3}>
        {item.content}
      </Text>
      <View style={styles.feedbackItemFooter}>
        <Ionicons name="chatbubble-outline" size={16} color="#20D5EC" />
        <Text style={styles.feedbackItemAction}>Tap to respond</Text>
      </View>
    </Pressable>
  );

  if (selectedFeedback) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          {/* Header */}
          <View style={[styles.header, { paddingTop: insets.top }]}>
            <Pressable onPress={handleCloseResponse} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </Pressable>
            <Text style={styles.headerTitle}>Respond to Feedback</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.selectedFeedbackCard}>
              <Text style={styles.selectedFeedbackTitle}>{selectedFeedback.title}</Text>
              <Text style={styles.selectedFeedbackContent}>{selectedFeedback.content}</Text>
            </View>

            <View style={styles.content}>
              <Text style={styles.responseLabel}>Your Response</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter your feedback here..."
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={10}
                  value={responseText}
                  onChangeText={setResponseText}
                  textAlignVertical="top"
                  maxLength={2000}
                />
                <Text style={styles.charCount}>
                  {responseText.length} / 2000
                </Text>
              </View>

              <Pressable
                style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={isSubmitting || !responseText.trim()}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit Response</Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Feedback</Text>
        <View style={styles.placeholder} />
      </View>

      {isLoading && feedbackItems.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
        </View>
      ) : feedbackItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={64} color="#666" />
          <Text style={styles.emptyText}>No feedback items available</Text>
          <Text style={styles.emptySubtext}>Check back later for new feedback requests</Text>
        </View>
      ) : (
        <FlatList
          data={feedbackItems}
          renderItem={renderFeedbackItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#000',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  placeholder: {
    width: 40,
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
    padding: 40,
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#999',
    fontSize: 14,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  feedbackItem: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  feedbackItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  feedbackItemTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    marginRight: 12,
  },
  feedbackItemTime: {
    color: '#999',
    fontSize: 12,
  },
  feedbackItemContent: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  feedbackItemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedbackItemAction: {
    color: '#20D5EC',
    fontSize: 14,
    fontWeight: '500',
  },
  footerLoading: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  selectedFeedbackCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#333',
  },
  selectedFeedbackTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  selectedFeedbackContent: {
    color: '#ccc',
    fontSize: 16,
    lineHeight: 24,
  },
  content: {
    flex: 1,
  },
  responseLabel: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  inputContainer: {
    marginBottom: 24,
  },
  textInput: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    minHeight: 200,
    borderWidth: 1,
    borderColor: '#333',
  },
  charCount: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
    marginTop: 8,
  },
  submitButton: {
    backgroundColor: '#20D5EC',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
