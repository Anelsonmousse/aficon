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
  Image,
  Keyboard,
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
  const params = useLocalSearchParams<{ videoUri?: string; imageUris?: string; trimStart?: string; trimEnd?: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { setUploadStatus } = useUpload();

  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const videoUri = params.videoUri;
  const imageUris = params.imageUris ? JSON.parse(params.imageUris) as string[] : null;
  const trimStart = params.trimStart ? parseFloat(params.trimStart) : undefined;
  const trimEnd = params.trimEnd ? parseFloat(params.trimEnd) : undefined;

  // Video player for preview (only if video is present)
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

  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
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

    // Check if we have video or images
    if (!videoUri && !imageUris) {
      Alert.alert('Error', 'Please select a video or images to upload');
      return;
    }

    // Handle image uploads
    if (imageUris && imageUris.length > 0) {
      await handleImageUpload();
      return;
    }

    // Handle video upload (existing logic)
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
          message: 'Video will be live in a few seconds',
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

  const handleImageUpload = async () => {
    console.log('🚀 [IMAGE UPLOAD] Starting image upload process...');
    
    if (!imageUris || imageUris.length === 0) {
      console.error('❌ [IMAGE UPLOAD] No images selected');
      Alert.alert('Error', 'No images selected');
      return;
    }

    if (!selectedCategory) {
      console.error('❌ [IMAGE UPLOAD] No category selected');
      Alert.alert('Error', 'Please select a category');
      return;
    }

    console.log('📸 [IMAGE UPLOAD] Image URIs received:', {
      count: imageUris.length,
      uris: imageUris.map((uri, idx) => `${idx + 1}: ${uri.substring(0, 50)}...`),
    });

    setIsUploading(true);

    // Set upload status and navigate back immediately
    setUploadStatus({
      isUploading: true,
      status: 'uploading',
      message: 'Preparing upload...',
    });

    // Navigate back to home immediately
    router.replace('/(tabs)');

    try {
      console.log('🔑 [IMAGE UPLOAD] Step 1: Retrieving access token...');
      const token = await AsyncStorage.getItem('accessToken');
      console.log('🔑 [IMAGE UPLOAD] Token status:', token ? 'Token exists' : 'No token found');
      
      if (!token) {
        console.error('❌ [IMAGE UPLOAD] No access token available');
        setUploadStatus({
          isUploading: false,
          status: 'error',
          message: 'Please sign in to upload images',
        });
        return;
      }

      // Step 1: Extract file extensions from image URIs
      console.log('📁 [IMAGE UPLOAD] Step 2: Extracting file extensions...');
      const getFileExtension = (uri: string): string => {
        const match = uri.match(/\.([a-zA-Z0-9]+)(\?|$)/);
        if (match) {
          const ext = match[1].toLowerCase();
          // Normalize common image extensions
          if (ext === 'jpg' || ext === 'jpeg') return 'jpeg';
          if (ext === 'png') return 'png';
          if (ext === 'gif') return 'gif';
          if (ext === 'webp') return 'webp';
          return ext;
        }
        return 'jpeg'; // Default to jpeg
      };

      const extensions = imageUris.map((uri, idx) => {
        const ext = getFileExtension(uri);
        console.log(`📁 [IMAGE UPLOAD] Image ${idx + 1} extension: ${ext} (from URI: ${uri.substring(0, 50)}...)`);
        return ext;
      });
      console.log('📁 [IMAGE UPLOAD] All extensions:', extensions);

      // Step 2: Get signed URLs from medias endpoint
      console.log('📤 [IMAGE UPLOAD] Step 3: Requesting signed URLs from medias endpoint...');
      setUploadStatus({
        isUploading: true,
        status: 'uploading',
        message: 'Getting upload URLs...',
      });

      const mediasUrl = buildApiUrl('api/activites/posts/medias/');
      console.log('📤 [IMAGE UPLOAD] Medias endpoint URL:', mediasUrl);
      console.log('📤 [IMAGE UPLOAD] Request body (extensions):', JSON.stringify(extensions));

      const mediasResponse = await fetchWithAuth(mediasUrl, {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(extensions),
      });

      console.log('📥 [IMAGE UPLOAD] Medias endpoint response status:', mediasResponse.status);
      console.log('📥 [IMAGE UPLOAD] Medias endpoint response statusText:', mediasResponse.statusText);
      console.log('📥 [IMAGE UPLOAD] Medias endpoint response headers:', Object.fromEntries(mediasResponse.headers.entries()));

      if (!mediasResponse.ok) {
        const errorText = await mediasResponse.text();
        console.error('❌ [IMAGE UPLOAD] Failed to get signed URLs. Status:', mediasResponse.status);
        console.error('❌ [IMAGE UPLOAD] Error response text:', errorText);
        throw new Error(`Failed to get upload URLs: ${mediasResponse.status} - ${errorText}`);
      }

      const mediasData = await mediasResponse.json();
      console.log('✅ [IMAGE UPLOAD] Signed URLs received successfully');
      console.log('✅ [IMAGE UPLOAD] Response data type:', Array.isArray(mediasData) ? 'Array' : typeof mediasData);
      console.log('✅ [IMAGE UPLOAD] Response data length:', mediasData.length);
      console.log('✅ [IMAGE UPLOAD] Full response data:', JSON.stringify(mediasData, null, 2));

      if (!Array.isArray(mediasData)) {
        console.error('❌ [IMAGE UPLOAD] Response is not an array:', typeof mediasData);
        throw new Error(`Invalid response from medias endpoint: expected array, got ${typeof mediasData}`);
      }

      if (mediasData.length !== imageUris.length) {
        console.error('❌ [IMAGE UPLOAD] Response length mismatch:', {
          expected: imageUris.length,
          received: mediasData.length,
        });
        throw new Error(`Invalid response from medias endpoint: expected ${imageUris.length} URLs, got ${mediasData.length}`);
      }

      console.log('✅ [IMAGE UPLOAD] Response validation passed');

      // Step 3: Upload each image to its signed URL
      console.log('📤 [IMAGE UPLOAD] Step 4: Starting image uploads to signed URLs...');
      setUploadStatus({
        isUploading: true,
        status: 'uploading',
        message: `Uploading images (0/${imageUris.length})...`,
      });

      const uploadImageToSignedUrl = (imageUri: string, signedUrl: string, index: number): Promise<void> => {
        return new Promise((resolve, reject) => {
          console.log(`📤 [IMAGE UPLOAD] Starting upload for image ${index + 1}/${imageUris.length}`);
          console.log(`📤 [IMAGE UPLOAD] Image ${index + 1} URI: ${imageUri.substring(0, 50)}...`);
          console.log(`📤 [IMAGE UPLOAD] Image ${index + 1} signed URL: ${signedUrl.substring(0, 100)}...`);
          
          const xhr = new XMLHttpRequest();
          
          xhr.open('PUT', signedUrl, true);
          
          // Determine content type from extension
          const ext = getFileExtension(imageUri);
          const contentType = ext === 'png' ? 'image/png' : 
                             ext === 'gif' ? 'image/gif' : 
                             ext === 'webp' ? 'image/webp' : 
                             'image/jpeg';
          xhr.setRequestHeader('Content-Type', contentType);
          console.log(`📤 [IMAGE UPLOAD] Image ${index + 1} Content-Type: ${contentType}`);
          
          xhr.onload = () => {
            console.log(`📥 [IMAGE UPLOAD] Image ${index + 1} upload response:`, {
              status: xhr.status,
              statusText: xhr.statusText,
              responseText: xhr.responseText?.substring(0, 200),
            });
            
            if (xhr.status >= 200 && xhr.status < 300) {
              console.log(`✅ [IMAGE UPLOAD] Image ${index + 1} uploaded successfully`);
              setUploadStatus({
                isUploading: true,
                status: 'uploading',
                message: `Uploading images (${index + 1}/${imageUris.length})...`,
              });
              resolve();
            } else {
              console.error(`❌ [IMAGE UPLOAD] Image ${index + 1} upload failed:`, {
                status: xhr.status,
                statusText: xhr.statusText,
                responseText: xhr.responseText,
              });
              reject(new Error(`Upload failed with status ${xhr.status}: ${xhr.responseText}`));
            }
          };
          
          xhr.onerror = (error) => {
            console.error(`❌ [IMAGE UPLOAD] Image ${index + 1} network error:`, error);
            reject(new Error('Network error during upload'));
          };
          
          xhr.ontimeout = () => {
            console.error(`❌ [IMAGE UPLOAD] Image ${index + 1} upload timeout`);
            reject(new Error('Upload timeout'));
          };
          
          xhr.onprogress = (event) => {
            if (event.lengthComputable) {
              const percentComplete = (event.loaded / event.total) * 100;
              console.log(`📊 [IMAGE UPLOAD] Image ${index + 1} upload progress: ${percentComplete.toFixed(2)}% (${event.loaded}/${event.total} bytes)`);
            }
          };
          
          // Read file and upload
          if (imageUri.startsWith('file://') || imageUri.startsWith('content://')) {
            console.log(`📂 [IMAGE UPLOAD] Image ${index + 1} is a local file, reading as base64...`);
            // For local files, read as base64 and convert to binary
            FileSystem.readAsStringAsync(imageUri, {
              encoding: FileSystem.EncodingType.Base64,
            })
              .then((base64Data) => {
                console.log(`📂 [IMAGE UPLOAD] Image ${index + 1} base64 data length: ${base64Data.length} characters`);
                // Convert base64 to binary
                const binaryString = atob(base64Data);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                  bytes[i] = binaryString.charCodeAt(i);
                }
                console.log(`📤 [IMAGE UPLOAD] Image ${index + 1} sending ${bytes.length} bytes to signed URL...`);
                xhr.send(bytes.buffer);
              })
              .catch((error) => {
                console.error(`❌ [IMAGE UPLOAD] Image ${index + 1} file read error:`, error);
                reject(error);
              });
          } else {
            console.log(`🌐 [IMAGE UPLOAD] Image ${index + 1} is a remote URL, fetching first...`);
            // For remote URLs, fetch first then upload
            fetch(imageUri)
              .then((res) => {
                console.log(`🌐 [IMAGE UPLOAD] Image ${index + 1} fetch response status:`, res.status);
                return res.blob();
              })
              .then((blob) => {
                console.log(`🌐 [IMAGE UPLOAD] Image ${index + 1} blob size: ${blob.size} bytes`);
                blob.arrayBuffer().then((buffer) => {
                  console.log(`📤 [IMAGE UPLOAD] Image ${index + 1} sending ${buffer.byteLength} bytes to signed URL...`);
                  xhr.send(buffer);
                });
              })
              .catch((error) => {
                console.error(`❌ [IMAGE UPLOAD] Image ${index + 1} fetch error:`, error);
                reject(error);
              });
          }
        });
      };

      // Upload all images in parallel
      console.log('📤 [IMAGE UPLOAD] Preparing upload promises for all images...');
      const uploadPromises = mediasData.map((mediaData: any, index: number) => {
        console.log(`📋 [IMAGE UPLOAD] Processing media data ${index + 1}:`, {
          media_id: mediaData.media_id,
          has_signed_url: !!mediaData.signed_url,
          signed_url_preview: mediaData.signed_url?.url?.substring(0, 100),
        });
        
        const signedUrl = mediaData.signed_url?.url;
        if (!signedUrl) {
          console.error(`❌ [IMAGE UPLOAD] Missing signed URL for image ${index + 1}`);
          throw new Error(`Missing signed URL for image ${index + 1}`);
        }
        return uploadImageToSignedUrl(imageUris[index], signedUrl, index);
      });

      console.log('📤 [IMAGE UPLOAD] Starting parallel uploads for all images...');
      await Promise.all(uploadPromises);
      console.log('✅ [IMAGE UPLOAD] All images uploaded successfully');

      // Step 4: Collect all media_ids
      console.log('📋 [IMAGE UPLOAD] Step 5: Collecting media IDs...');
      const mediaIds = mediasData.map((mediaData: any, index: number) => {
        const mediaId = mediaData.media_id;
        console.log(`📋 [IMAGE UPLOAD] Media ${index + 1} ID: ${mediaId}`);
        return mediaId;
      });
      const imagesParam = mediaIds.join(', ');
      console.log('📋 [IMAGE UPLOAD] All media IDs:', mediaIds);
      console.log('📋 [IMAGE UPLOAD] Images parameter (comma-separated):', imagesParam);

      // Step 5: Create post with all media_ids
      console.log('📝 [IMAGE UPLOAD] Step 6: Creating post with media IDs...');
      setUploadStatus({
        isUploading: true,
        status: 'uploading',
        message: 'Creating post...',
      });

      const createPostUrl = buildApiUrl('api/activites/posts/');
      console.log('📝 [IMAGE UPLOAD] Post creation URL:', createPostUrl);
      
      // Create form data
      const formData = new URLSearchParams();
      formData.append('category_id', selectedCategory.toString());
      formData.append('description', description.trim());
      formData.append('images', imagesParam);

      const requestBody = formData.toString();
      console.log('📝 [IMAGE UPLOAD] Post creation request body:', requestBody);
      console.log('📝 [IMAGE UPLOAD] Post creation request data:', {
        category_id: selectedCategory?.toString() || 'null',
        description: description.trim(),
        images: imagesParam,
      });

      const postResponse = await fetchWithAuth(createPostUrl, {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: requestBody,
      });

      console.log('📥 [IMAGE UPLOAD] Post creation response status:', postResponse.status);
      console.log('📥 [IMAGE UPLOAD] Post creation response statusText:', postResponse.statusText);
      console.log('📥 [IMAGE UPLOAD] Post creation response headers:', Object.fromEntries(postResponse.headers.entries()));

      if (!postResponse.ok) {
        const errorText = await postResponse.text();
        console.error('❌ [IMAGE UPLOAD] Failed to create post. Status:', postResponse.status);
        console.error('❌ [IMAGE UPLOAD] Error response text:', errorText);
        console.error('❌ [IMAGE UPLOAD] Request details:', {
          url: createPostUrl,
          method: 'POST',
          body: requestBody,
          headers: {
            'accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        });
        throw new Error(`Failed to create post: ${postResponse.status} - ${errorText}`);
      }

      const responseText = await postResponse.text();
      console.log('📥 [IMAGE UPLOAD] Post creation response text (first 500 chars):', responseText.substring(0, 500));
      
      let postData;
      try {
        postData = JSON.parse(responseText);
        console.log('✅ [IMAGE UPLOAD] Post created successfully');
        console.log('✅ [IMAGE UPLOAD] Post creation response data:', JSON.stringify(postData, null, 2));
      } catch (parseError) {
        console.error('❌ [IMAGE UPLOAD] Failed to parse post creation response as JSON');
        console.error('❌ [IMAGE UPLOAD] Parse error:', parseError);
        console.error('❌ [IMAGE UPLOAD] Full response text:', responseText);
        throw new Error(`Server returned non-JSON response: ${responseText.substring(0, 200)}`);
      }

      setUploadStatus({
        isUploading: false,
        status: 'success',
        message: 'Images uploaded successfully!',
      });
      
      console.log('🎉 [IMAGE UPLOAD] Upload process completed successfully!');
    } catch (error: any) {
      console.error('❌ [IMAGE UPLOAD] Image upload error occurred');
      console.error('❌ [IMAGE UPLOAD] Error name:', error.name);
      console.error('❌ [IMAGE UPLOAD] Error message:', error.message);
      console.error('❌ [IMAGE UPLOAD] Error stack:', error.stack);
      console.error('❌ [IMAGE UPLOAD] Full error object:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
      
      setUploadStatus({
        isUploading: false,
        status: 'error',
        message: error.message || 'Failed to upload images',
      });
    } finally {
      setIsUploading(false);
      console.log('🏁 [IMAGE UPLOAD] Upload process finished (finally block)');
    }
  };

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
          </Pressable>
          <Text style={[styles.headerTitle, dynamicStyles.title]}>
            {imageUris ? `Upload Images (${imageUris.length})` : 'Upload Video'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: keyboardHeight > 0 ? 20 : 100 }]}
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

          {/* Images Preview */}
          {imageUris && imageUris.length > 0 && (
            <View style={styles.imagesPreviewContainer}>
              <Text style={[styles.label, dynamicStyles.label]}>
                Selected Images ({imageUris.length})
              </Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.imagesScrollView}
                contentContainerStyle={styles.imagesScrollContent}
              >
                {imageUris.map((uri, index) => (
                  <View key={index} style={[styles.imagePreview, { borderColor: '#20D5EC' }]}>
                    <Image
                      source={{ uri }}
                      style={styles.imagePreviewImage}
                      resizeMode="cover"
                    />
                    <View style={styles.imageIndexBadge}>
                      <Text style={styles.imageIndexText}>{index + 1}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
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
        <View style={[styles.footer, { paddingBottom: keyboardHeight > 0 ? 8 : 16 }]}>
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
  imagesPreviewContainer: {
    marginBottom: 24,
  },
  imagesScrollView: {
    marginTop: 8,
  },
  imagesScrollContent: {
    gap: 12,
    paddingRight: 16,
  },
  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    position: 'relative',
  },
  imagePreviewImage: {
    width: '100%',
    height: '100%',
  },
  imageIndexBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#20D5EC',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageIndexText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

