import { useUpload } from '@/contexts/UploadContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildApiUrl } from '../constants/api';

const { width, height } = Dimensions.get('window');
const VIDEO_PREVIEW_SIZE = 120;

interface Category {
  id: number;
  name: string;
  media: string;
  video_count: number;
  created_at: string;
  updated_at: string;
}

interface CategoriesResponse {
  data: Category[];
  total_count: number;
}

export default function UploadScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ videoUri: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { setUploadStatus } = useUpload();

  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const videoUri = params.videoUri;

  // Video player for preview
  const player = useVideoPlayer(videoUri || '', (player) => {
    player.loop = true;
    player.muted = true;
    player.play();
  });

  const dynamicStyles = {
    container: {
      backgroundColor: isDark ? '#000' : '#fff',
    },
    title: {
      color: isDark ? '#fff' : '#000',
    },
    label: {
      color: isDark ? '#fff' : '#000',
    },
    input: {
      backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5',
      color: isDark ? '#fff' : '#000',
    },
    categoryCard: {
      backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5',
    },
    categoryName: {
      color: isDark ? '#fff' : '#000',
    },
    selectedCategoryCard: {
      backgroundColor: isDark ? '#20D5EC' : '#20D5EC',
      borderColor: '#20D5EC',
    },
    selectedCategoryName: {
      color: '#fff',
    },
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setIsLoadingCategories(true);

      // Fetch categories from API
      const url = `${buildApiUrl('api/categories/')}?limit=50&offset=0`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      const data: CategoriesResponse = await response.json();

      if (response.ok) {
        setCategories(data.data || []);
      } else {
        const errorMsg = typeof data === 'string' ? data : (data as any).message || 'Failed to load categories';
        console.error('Error loading categories:', errorMsg);
        Alert.alert('Error', errorMsg);
        setCategories([]);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      Alert.alert('Error', 'Unable to load categories. Please check your internet connection.');
      setCategories([]);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const handleUpload = async () => {
    if (!description.trim()) {
      Alert.alert('Error', 'Please enter a description');
      return;
    }

    if (!selectedCategory) {
      Alert.alert('Error', 'Please select a category');
      return;
    }

    if (!videoUri) {
      Alert.alert('Error', 'Video is missing');
      return;
    }

    setIsUploading(true);

    // Set upload status and navigate back immediately
    setUploadStatus({
      isUploading: true,
      status: 'uploading',
      message: 'Uploading video...',
    });

    // Navigate back to home immediately
    router.replace('/(tabs)');

    // Continue upload in background
    try {
      const token = await AsyncStorage.getItem('accessToken');
      console.log('🔑 Token retrieved:', token ? 'Token exists' : 'No token');
      
      if (!token) {
        console.log('❌ No access token found');
        setUploadStatus({
          isUploading: false,
          status: 'error',
          message: 'Please sign in to upload videos',
        });
        return;
      }

      // Create FormData for multipart/form-data upload
      const formData = new FormData();
      
      // Add video file (use 'media' field name)
      formData.append('media', {
        uri: videoUri,
        type: 'video/mp4',
        name: 'video.mp4',
      } as any);

      // Add description
      formData.append('description', description.trim());

      // Add category_id (not category)
      formData.append('category_id', selectedCategory.toString());

      const url = buildApiUrl('api/activites/posts/');
      console.log('📤 Upload URL:', url);
      console.log('📝 Upload data:', {
        description: description.trim(),
        category_id: selectedCategory,
        videoUri: videoUri.substring(0, 50) + '...',
      });

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      console.log('📥 Response status:', response.status);
      console.log('📥 Response statusText:', response.statusText);
      console.log('📥 Response headers:', Object.fromEntries(response.headers.entries()));

      // Get response text first to see what we're actually receiving
      const responseText = await response.text();
      console.log('📥 Response text (first 500 chars):', responseText.substring(0, 500));
      
      let data;
      try {
        data = JSON.parse(responseText);
        console.log('✅ Parsed JSON response:', data);
      } catch (parseError) {
        console.error('❌ JSON Parse Error:', parseError);
        console.error('❌ Full response text:', responseText);
        throw new Error(`Server returned non-JSON response: ${responseText.substring(0, 200)}`);
      }

      if (response.ok && data.status === 'post created') {
        console.log('✅ Upload successful! Post ID:', data.post_id);
        setUploadStatus({
          isUploading: false,
          status: 'success',
          message: 'Video uploaded successfully!',
          postId: data.post_id,
        });
        
        // Clear success message after 3 seconds
        setTimeout(() => {
          setUploadStatus({
            isUploading: false,
            status: null,
            message: '',
          });
        }, 3000);
      } else {
        console.log('❌ Upload failed. Response:', data);
        const errorMsg = data.message || data.detail || data.error || 'Failed to upload video';
        console.log('❌ Error message:', errorMsg);
        setUploadStatus({
          isUploading: false,
          status: 'error',
          message: errorMsg,
        });
        
        // Clear error message after 5 seconds
        setTimeout(() => {
          setUploadStatus({
            isUploading: false,
            status: null,
            message: '',
          });
        }, 5000);
      }
    } catch (error: any) {
      console.error('❌ Error uploading video:', error);
      console.error('❌ Error name:', error.name);
      console.error('❌ Error message:', error.message);
      console.error('❌ Error stack:', error.stack);
      setUploadStatus({
        isUploading: false,
        status: 'error',
        message: error.message || 'Failed to upload video. Please try again.',
      });
      
      // Clear error message after 5 seconds
      setTimeout(() => {
        setUploadStatus({
          isUploading: false,
          status: null,
          message: '',
        });
      }, 5000);
    } finally {
      setIsUploading(false);
      console.log('🏁 Upload process finished');
    }
  };

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
          </Pressable>
          <Text style={[styles.headerTitle, dynamicStyles.title]}>Upload Video</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Video Preview - Top Right */}
          {videoUri && (
            <View style={styles.videoPreviewContainer}>
              <View style={[styles.videoPreview, { borderColor: '#20D5EC' }]}>
                <VideoView
                  player={player}
                  style={styles.videoPreviewPlayer}
                  contentFit="cover"
                  nativeControls={false}
                />
              </View>
            </View>
          )}

          {/* Description Input */}
          <View style={styles.section}>
            <Text style={[styles.label, dynamicStyles.label]}>Description</Text>
            <TextInput
              style={[styles.input, dynamicStyles.input]}
              placeholder="Write a description for your video..."
              placeholderTextColor={isDark ? '#666' : '#999'}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={500}
            />
            <Text style={[styles.characterCount, { color: isDark ? '#666' : '#999' }]}>
              {description.length}/500
            </Text>
          </View>

          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={[styles.label, dynamicStyles.label]}>Category</Text>
            {isLoadingCategories ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#20D5EC" />
                <Text style={[styles.loadingText, { color: isDark ? '#666' : '#999' }]}>
                  Loading categories...
                </Text>
              </View>
            ) : categories.length === 0 ? (
              <Text style={[styles.emptyText, { color: isDark ? '#666' : '#999' }]}>
                No categories available
              </Text>
            ) : (
              <View style={styles.categoryGrid}>
                {categories.map((category) => (
                  <Pressable
                    key={category.id}
                    style={[
                      styles.categoryCard,
                      dynamicStyles.categoryCard,
                      selectedCategory === category.id && styles.selectedCategoryCard,
                      selectedCategory === category.id && dynamicStyles.selectedCategoryCard,
                    ]}
                    onPress={() => setSelectedCategory(category.id)}
                  >
                    <Text
                      style={[
                        styles.categoryName,
                        dynamicStyles.categoryName,
                        selectedCategory === category.id && dynamicStyles.selectedCategoryName,
                      ]}
                    >
                      {category.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Upload Button */}
        <View style={styles.footer}>
          <Pressable
            style={[styles.uploadButton, isUploading && styles.uploadButtonDisabled]}
            onPress={handleUpload}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={20} color="#fff" />
                <Text style={styles.uploadButtonText}>Upload</Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(224, 224, 224, 0.3)',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  videoPreviewContainer: {
    alignItems: 'flex-end',
    marginBottom: 24,
  },
  videoPreview: {
    width: VIDEO_PREVIEW_SIZE,
    height: VIDEO_PREVIEW_SIZE * 1.6, // Portrait aspect ratio
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
  },
  videoPreviewPlayer: {
    width: '100%',
    height: '100%',
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  characterCount: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  selectedCategoryCard: {
    borderWidth: 2,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '500',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(224, 224, 224, 0.3)',
    backgroundColor: 'transparent',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#20D5EC',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  uploadButtonDisabled: {
    opacity: 0.6,
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

