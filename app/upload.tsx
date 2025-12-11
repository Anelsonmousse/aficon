import { useUpload } from '@/contexts/UploadContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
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
import { buildApiUrl, fetchWithAuth } from '../constants/api';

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
  const params = useLocalSearchParams<{ videoUri: string; trimStart?: string; trimEnd?: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { setUploadStatus } = useUpload();

  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const videoUri = params.videoUri;
  const trimStart = params.trimStart ? parseFloat(params.trimStart) : undefined;
  const trimEnd = params.trimEnd ? parseFloat(params.trimEnd) : undefined;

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

    // Check file size before uploading (limit to 100MB as a reasonable default)
    try {
      const fileInfo = await FileSystem.getInfoAsync(videoUri);
      if (fileInfo.exists && fileInfo.size) {
        const fileSizeMB = fileInfo.size / (1024 * 1024);
        const maxSizeMB = 100; // 100MB limit
        
        if (fileSizeMB > maxSizeMB) {
          Alert.alert(
            'File Too Large',
            `The video file is ${fileSizeMB.toFixed(2)}MB, which exceeds the maximum allowed size of ${maxSizeMB}MB. Please choose a smaller video.`,
            [{ text: 'OK' }]
          );
          return;
        }
        
        console.log(`📊 Video file size: ${fileSizeMB.toFixed(2)}MB`);
      }
    } catch (error) {
      console.warn('Could not check file size:', error);
      // Continue with upload even if size check fails
    }

    setIsUploading(true);

    // Set upload status and navigate back immediately
    setUploadStatus({
      isUploading: true,
      status: 'uploading',
      message: 'Preparing upload...',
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

      // Step 1: Extract file extension from video URI
      const getFileExtension = (uri: string): string => {
        // Extract extension from URI (handle both file:// and content:// URIs)
        const match = uri.match(/\.([a-zA-Z0-9]+)(\?|$)/);
        if (match) {
          const ext = match[1].toLowerCase();
          // Normalize common video extensions
          if (ext === 'mov') return 'mov';
          if (ext === 'mp4') return 'mp4';
          if (ext === 'quicktime') return 'mov';
          return ext;
        }
        // Default to mp4 if extension not found
        return 'mp4';
      };

      const fileExt = getFileExtension(videoUri);
      console.log('📁 File extension:', fileExt);

      // Step 2: Get signed URL from media endpoint
      setUploadStatus({
        isUploading: true,
        status: 'uploading',
        message: 'Getting upload URL...',
      });

      const mediaUrl = `${buildApiUrl('api/activites/posts/media/')}?ext=${fileExt}`;
      console.log('📤 Media URL:', mediaUrl);

      const mediaResponse = await fetchWithAuth(mediaUrl, {
        method: 'POST',
        headers: {
          'accept': 'application/json',
        },
      });

      if (!mediaResponse.ok) {
        const errorText = await mediaResponse.text();
        console.error('❌ Failed to get signed URL:', errorText);
        throw new Error('Failed to get upload URL');
      }

      const mediaData = await mediaResponse.json();
      console.log('✅ Signed URL received:', {
        media_id: mediaData.media_id,
        signed_url: mediaData.signed_url?.url?.substring(0, 50) + '...',
      });

      const signedUrl = mediaData.signed_url?.url;
      const mediaId = mediaData.media_id;

      if (!signedUrl || !mediaId) {
        throw new Error('Invalid response from media endpoint');
      }

      // Step 3: Upload video file to signed URL
      setUploadStatus({
        isUploading: true,
        status: 'uploading',
        message: 'Uploading video to storage...',
      });

      // For React Native, use XMLHttpRequest for better binary upload support
      const uploadToSignedUrl = (): Promise<{ ok: boolean; status: number; statusText: string }> => {
        return new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          
          xhr.open('PUT', signedUrl, true);
          xhr.setRequestHeader('Content-Type', `video/${fileExt}`);
          
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve({
                ok: true,
                status: xhr.status,
                statusText: xhr.statusText,
              });
            } else {
              reject(new Error(`Upload failed with status ${xhr.status}: ${xhr.responseText}`));
            }
          };
          
          xhr.onerror = () => {
            reject(new Error('Network error during upload'));
          };
          
          xhr.ontimeout = () => {
            reject(new Error('Upload timeout'));
          };
          
          xhr.onprogress = (event) => {
            if (event.lengthComputable) {
              const percentComplete = (event.loaded / event.total) * 100;
              console.log(`Upload progress: ${percentComplete.toFixed(2)}%`);
            }
          };
          
          // Read file and upload
          if (videoUri.startsWith('file://') || videoUri.startsWith('content://')) {
            // For local files, read as base64 and convert to binary
            FileSystem.readAsStringAsync(videoUri, {
              encoding: FileSystem.EncodingType.Base64,
            })
              .then((base64Data) => {
                // Convert base64 to binary
                const binaryString = atob(base64Data);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                  bytes[i] = binaryString.charCodeAt(i);
                }
                xhr.send(bytes.buffer);
              })
              .catch(reject);
          } else {
            // For remote URLs, fetch first then upload
            fetch(videoUri)
              .then((res) => res.blob())
              .then((blob) => {
                blob.arrayBuffer().then((buffer) => {
                  xhr.send(buffer);
                });
              })
              .catch(reject);
          }
        });
      };
      
      const uploadResponse = await uploadToSignedUrl();

      if (!uploadResponse.ok) {
        console.error('❌ Failed to upload to signed URL:', uploadResponse.statusText);
        throw new Error(`Failed to upload video to storage: ${uploadResponse.statusText}`);
      }

      console.log('✅ Video uploaded to storage successfully');

      // Step 4: Create post with media_id
      setUploadStatus({
        isUploading: true,
        status: 'uploading',
        message: 'Creating post...',
      });

      const formData = new FormData();
      
      // Add media_id instead of media file
      formData.append('media_id', mediaId);

      // Add description
      formData.append('description', description.trim());

      // Add category_id
      formData.append('category_id', selectedCategory.toString());

      const postUrl = buildApiUrl('api/activites/posts/');
      console.log('📤 Post creation URL:', postUrl);
      console.log('📝 Post data:', {
        description: description.trim(),
        category_id: selectedCategory,
        media_id: mediaId,
      });

      const response = await fetchWithAuth(postUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      console.log('📥 Response status:', response.status);
      console.log('📥 Response statusText:', response.statusText);
      console.log('📥 Response headers:', Object.fromEntries(response.headers.entries()));

      // Handle 413 Request Entity Too Large error before parsing
      if (response.status === 413) {
        const responseText = await response.text();
        console.error('❌ File too large (413):', responseText);
        setUploadStatus({
          isUploading: false,
          status: 'error',
          message: 'Video file is too large. Please choose a smaller video file.',
        });
        return;
      }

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

