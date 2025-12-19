import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth, setOnUnauthorizedCallback } from '@/constants/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

interface PostUserInfo {
  user_name: string;
  first_name: string;
  last_name: string;
  profile_picture: string | null;
}

interface PostCategoryInfo {
  id: number;
  name: string;
}

interface Post {
  id: number;
  description: string;
  category_id: number;
  user_id: number;
  comments: number;
  likes: number;
  saves: number;
  votes: number;
  liked: boolean;
  saved: boolean;
  voted: boolean;
  followed: boolean;
  media_type: string;
  source_media: string;
  hls_media: string | null;
  thumbnail: string;
  user_info: PostUserInfo;
  category_info: PostCategoryInfo;
  created_at: string;
  updated_at: string;
}

interface PostsResponse {
  data: Post[];
  total_count: number;
}

interface VideoItem {
  id: string;
  thumbnail: string;
  videoUrl: string;
  views: string;
  likes: string;
  votes: string;
  comments: string;
  saves: string;
  shares: string;
}

const tabs = [
  { id: 'Videos', icon: 'grid-outline', activeIcon: 'grid' },
  { id: 'Liked', icon: 'heart-outline', activeIcon: 'heart' },
  { id: 'Saved', icon: 'bookmark-outline', activeIcon: 'bookmark' },
  { id: 'Tagged', icon: 'pricetag-outline', activeIcon: 'pricetag' },
];

interface UserData {
  id: number;
  username: string;
  displayName: string;
  bio: string;
  followers: string;
  following: string;
  likes: string;
  videos: number;
  isFollowing: boolean;
  isPrivate: boolean;
  profilePicture?: string;
}

export default function ProfileScreen() {
  const router = useRouter();
  const windowDimensions = useWindowDimensions();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // This is always the current user's profile page
  const [activeTab, setActiveTab] = useState('Videos');
  const [fullScreenIndex, setFullScreenIndex] = useState<number | null>(null);
  const [userData, setUserData] = useState<UserData>({
    id: 0,
    username: '',
    displayName: '',
    bio: 'Digital Creator 🎬\nFollow for daily content!\n📧: contact@example.com',
    followers: '0',
    following: '0',
    likes: '0',
    videos: 0,
    isFollowing: false,
    isPrivate: false,
  });
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const isFirstLoad = useRef(true);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImageForUpload, setSelectedImageForUpload] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const fullScreenFlatListRef = useRef<FlatList>(null);
  const [profileVideos, setProfileVideos] = useState<VideoItem[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [postsOffset, setPostsOffset] = useState(0);
  const [hasMorePosts, setHasMorePosts] = useState(true);

  const openFullScreen = (index: number) => {
    setFullScreenIndex(index);
  };

  const closeFullScreen = () => {
    setFullScreenIndex(null);
  };

  const onFullScreenViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const newIndex = viewableItems[0].index;
      // Only update if index actually changed
      setFullScreenIndex(prevIndex => {
        if (prevIndex !== newIndex) {
          return newIndex;
        }
        return prevIndex;
      });
    }
  }).current;

  const fullScreenViewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 50
  }), []);

  // Handle unauthorized (401) refresh token - navigate to login
  useEffect(() => {
    setOnUnauthorizedCallback(() => {
      // Clear user data and navigate to login page
      console.log('User unauthorized, navigating to login');
      router.replace('/auth/sign_in');
    });

    // Cleanup on unmount
    return () => {
      setOnUnauthorizedCallback(null);
    };
  }, [router]);

  // Function to fetch user data (reusable for interval)
  const fetchUserData = useCallback(async (isInitialLoad: boolean = false) => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      
      if (isInitialLoad) {
        // Console log tokens for debugging only on initial load
        console.log('[PROFILE] Initial Load - Access Token:', accessToken);
        console.log('[PROFILE] Initial Load - Refresh Token:', refreshToken);
      }
      
      if (!accessToken) {
        console.log('[PROFILE] No access token found');
        if (isInitialLoad) {
          setIsLoadingUser(false);
        }
        return;
      }

      const response = await fetchWithAuth(buildApiUrl('/user/me/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      const data = await response.json();

      // Console log the response
      console.log('[PROFILE] User Data Response:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        data: data,
      });

      // Handle 403 Forbidden - token refresh should be handled by fetchWithAuth
      if (response.status === 403) {
        console.log('[PROFILE] Received 403 - Token refresh should be handled by fetchWithAuth');
        // fetchWithAuth should have already attempted token refresh
        // If still 403, it means refresh token is also invalid
        if (isInitialLoad) {
          setIsLoadingUser(false);
        }
        return;
      }

      if (response.ok) {
        // Check if user_name is null - if so, navigate to birthday to complete profile
        if (!data.user_name || data.user_name === null) {
          if (isInitialLoad) {
            setIsLoadingUser(false);
            router.replace('/auth/birthday');
          }
          return;
        }

        // Combine first_name and last_name for displayName
        const displayName = data.first_name && data.last_name 
          ? `${data.first_name} ${data.last_name}`.trim()
          : data.first_name || data.last_name || 'User';
        
        // Build profile picture URL if available
        const profilePictureUrl = data.profile_picture 
          ? buildStorageUrl(data.profile_picture)
          : undefined;
        
        // Format numbers for display (convert to string with K/M suffix if needed)
        const formatNumber = (num: number): string => {
          if (num >= 1000000) {
            return `${(num / 1000000).toFixed(1)}M`;
          } else if (num >= 1000) {
            return `${(num / 1000).toFixed(1)}K`;
          }
          return num.toString();
        };

        setUserData(prevData => ({
          id: data.id || 0,
          username: data.user_name || '',
          displayName: displayName,
          profilePicture: profilePictureUrl,
          bio: data.bio || prevData.bio || '',
          followers: formatNumber(data.followers || 0),
          following: formatNumber(data.following || 0),
          likes: formatNumber(data.likes || 0),
          videos: data.videos || 0,
          isFollowing: false,
          isPrivate: false,
        }));
      } else {
        console.error('[PROFILE] Failed to fetch user data:', {
          status: response.status,
          statusText: response.statusText,
          data: data,
        });
        if (isInitialLoad) {
          setIsLoadingUser(false);
        }
      }
    } catch (error) {
      console.error('[PROFILE] Error fetching user data:', error);
      if (isInitialLoad) {
        setIsLoadingUser(false);
      }
    } finally {
      if (isInitialLoad) {
        isFirstLoad.current = false;
      }
    }
  }, [router]);

  // Check for access token on mount - navigate to login if missing
  useEffect(() => {
    const checkAccessToken = async () => {
      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!accessToken) {
        // No access token - immediately navigate to login without showing any UI
        router.replace('/auth/sign_in');
        return;
      }
      // Token exists - proceed with fetching user data
      fetchUserData(true);
    };
    
    checkAccessToken();
  }, [router, fetchUserData]);

  // Quietly refresh posts without showing loader
  const refreshPostsQuietly = useCallback(async () => {
    await fetchUserPosts(0, false, false);
  }, []);

  // Background fetch to update videos and thumbnails every 5 seconds
  const backgroundFetchVideos = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        return;
      }

      // Get user_id from saved user data in AsyncStorage
      let userId: number | null = null;
      const savedUserId = await AsyncStorage.getItem('userId');
      if (savedUserId) {
        userId = parseInt(savedUserId, 10) || null;
      }
      
      if (!userId) {
        const savedUserData = await AsyncStorage.getItem('userData');
        if (savedUserData) {
          try {
            const userDataObj = JSON.parse(savedUserData);
            userId = userDataObj.id || null;
          } catch (e) {
            console.error('Error parsing userData from AsyncStorage:', e);
          }
        }
      }
      
      if (!userId) {
        userId = userData.id || null;
      }
      
      if (!userId) {
        return;
      }

      // Fetch latest videos (first page only for background updates)
      const url = `${buildApiUrl(`api/activites/posts/users/${userId}/`)}?limit=10&offset=0`;
      
      const response = await fetchWithAuth(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: PostsResponse = await response.json();
        
        if (data.data && data.data.length > 0) {
          const formatNumber = (num: number): string => {
            if (num >= 1000000) {
              return `${(num / 1000000).toFixed(1)}M`;
            } else if (num >= 1000) {
              return `${(num / 1000).toFixed(1)}K`;
            }
            return num.toString();
          };

          const mappedVideos: VideoItem[] = data.data.map((post) => {
            const thumbnailUrl = post.thumbnail 
              ? convertGsUrlToHttps(buildStorageUrl(post.thumbnail))
              : '';
            // Use HLS directly - no caching, no conversion to MP4
            const videoUrl = post.hls_media 
              ? convertGsUrlToHttps(buildStorageUrl(post.hls_media))
              : (post.source_media ? buildStorageUrl(post.source_media) : '');
            
            return {
              id: post.id.toString(),
              thumbnail: thumbnailUrl,
              videoUrl: videoUrl,
              views: formatNumber(0),
              likes: formatNumber(post.likes),
              votes: formatNumber(post.votes),
              comments: formatNumber(post.comments),
              saves: formatNumber(post.saves),
              shares: formatNumber(0),
            };
          });

          // Intelligently merge: update existing videos and add new ones
          setProfileVideos(prev => {
            const existingIds = new Set(prev.map(v => v.id));
            const newVideos: VideoItem[] = [];
            const updatedVideos = prev.map(existingVideo => {
              const updatedVideo = mappedVideos.find(v => v.id === existingVideo.id);
              if (updatedVideo) {
                // Update existing video with new thumbnail and stats
                return updatedVideo;
              }
              return existingVideo;
            });

            // Add new videos that don't exist yet
            mappedVideos.forEach(video => {
              if (!existingIds.has(video.id)) {
                newVideos.push(video);
              }
            });

            // Combine: updated existing videos + new videos at the beginning
            return [...newVideos, ...updatedVideos];
          });
        }
      }
    } catch (error) {
      console.error('[PROFILE] Background fetch videos error:', error);
    }
  }, [userData.id]);

  // Set up interval to fetch user data every 10 seconds while on profile page
  useFocusEffect(
    useCallback(() => {
      const checkAndSetup = async () => {
        // Check for access token first
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          // No access token - immediately navigate to login
          router.replace('/auth/sign_in');
          return null;
        }

        // Initial fetch when page comes into focus (if not first load)
        if (!isFirstLoad.current) {
          fetchUserData(false);
          // Also refresh posts quietly
          refreshPostsQuietly();
        }

        // Set up interval to fetch user data every 10 seconds
        const userDataIntervalId = setInterval(() => {
          console.log('[PROFILE] Interval: Fetching user data...');
          fetchUserData(false);
        }, 10000); // 10 seconds

        // Set up interval to fetch videos every 5 seconds (background update)
        const videosIntervalId = setInterval(() => {
          console.log('[PROFILE] Background: Fetching videos...');
          backgroundFetchVideos();
        }, 5000); // 5 seconds

        // Return cleanup function
        return () => {
          console.log('[PROFILE] Clearing intervals');
          clearInterval(userDataIntervalId);
          clearInterval(videosIntervalId);
        };
      };

      let cleanupFn: (() => void) | null = null;
      checkAndSetup().then((cleanup) => {
        if (cleanup) cleanupFn = cleanup;
      });

      return () => {
        if (cleanupFn) cleanupFn();
      };
    }, [router, fetchUserData, refreshPostsQuietly, backgroundFetchVideos])
  );

  // Refresh posts quietly when screen comes into focus (after first load)
  useFocusEffect(
    useCallback(() => {
      const checkAndRefresh = async () => {
        // Check for access token first
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          // No access token - immediately navigate to login
          router.replace('/auth/sign_in');
          return;
        }

        // Skip on first load - that's handled by useEffect above
        if (isFirstLoad.current) {
          return;
        }

        // Also refresh posts quietly
        refreshPostsQuietly();
      };

      checkAndRefresh();
    }, [router, refreshPostsQuietly])
  );

  // Fetch user posts
  const fetchUserPosts = async (offset: number = 0, append: boolean = false, showLoading: boolean = false) => {
    try {
      if (showLoading) {
        setIsLoadingPosts(true);
      }
      
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        return;
      }

      // Get user_id from saved user data in AsyncStorage
      // First try to get from 'userId' key (stored separately)
      let userId: number | null = null;
      const savedUserId = await AsyncStorage.getItem('userId');
      if (savedUserId) {
        userId = parseInt(savedUserId, 10) || null;
      }
      
      // If not found, try to get from 'userData' object
      if (!userId) {
        const savedUserData = await AsyncStorage.getItem('userData');
        if (savedUserData) {
          try {
            const userDataObj = JSON.parse(savedUserData);
            userId = userDataObj.id || null;
          } catch (e) {
            console.error('Error parsing userData from AsyncStorage:', e);
          }
        }
      }
      
      // Fallback to userData state if not found in AsyncStorage
      if (!userId) {
        userId = userData.id || null;
      }
      
      if (!userId) {
        console.error('User ID not found in saved data or state');
        return;
      }

      const url = `${buildApiUrl(`api/activites/posts/users/${userId}/`)}?limit=10&offset=${offset}`;
      
      const response = await fetchWithAuth(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: PostsResponse = await response.json();
        
        if (data.data && data.data.length > 0) {
          const formatNumber = (num: number): string => {
            if (num >= 1000000) {
              return `${(num / 1000000).toFixed(1)}M`;
            } else if (num >= 1000) {
              return `${(num / 1000).toFixed(1)}K`;
            }
            return num.toString();
          };

          const mappedVideos: VideoItem[] = data.data.map((post) => {
            // Build thumbnail URL - convert gs:// to https if needed
            // Example: "hls-media/66f09ff9a9ac4a358bde04d7f53b6b85/thumbnail.jpeg"
            const thumbnailUrl = post.thumbnail 
              ? convertGsUrlToHttps(buildStorageUrl(post.thumbnail))
              : '';
            // Use HLS directly - no caching, no conversion to MP4
            const videoUrl = post.hls_media 
              ? convertGsUrlToHttps(buildStorageUrl(post.hls_media))
              : (post.source_media ? buildStorageUrl(post.source_media) : '');
            
            return {
              id: post.id.toString(),
              thumbnail: thumbnailUrl,
              videoUrl: videoUrl,
              views: formatNumber(0), // Views not in API response
              likes: formatNumber(post.likes),
              votes: formatNumber(post.votes),
              comments: formatNumber(post.comments),
              saves: formatNumber(post.saves),
              shares: formatNumber(0), // Shares not in API response
            };
          });

          if (append) {
            setProfileVideos(prev => [...prev, ...mappedVideos]);
          } else {
            setProfileVideos(mappedVideos);
          }

          setPostsOffset(offset + mappedVideos.length);
          setHasMorePosts(mappedVideos.length === 10);
        } else {
          setHasMorePosts(false);
        }
      }
    } catch (error) {
      console.error('Error fetching user posts:', error);
    } finally {
      if (showLoading) {
        setIsLoadingPosts(false);
      }
    }
  };

  // Load more posts when scrolling
  const loadMorePosts = () => {
    if (hasMorePosts && !isLoadingPosts) {
      fetchUserPosts(postsOffset, true, true);
    }
  };

  // Function to refresh user data after image upload/delete
  const refreshUserData = async () => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        return;
      }

      const response = await fetchWithAuth(buildApiUrl('/user/me/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        const displayName = data.first_name && data.last_name 
          ? `${data.first_name} ${data.last_name}`.trim()
          : data.first_name || data.last_name || 'User';
        
        const profilePictureUrl = data.profile_picture 
          ? buildStorageUrl(data.profile_picture)
          : undefined;
        
        // Format numbers for display (convert to string with K/M suffix if needed)
        const formatNumber = (num: number): string => {
          if (num >= 1000000) {
            return `${(num / 1000000).toFixed(1)}M`;
          } else if (num >= 1000) {
            return `${(num / 1000).toFixed(1)}K`;
          }
          return num.toString();
        };

        setUserData(prevData => ({
          ...prevData,
          username: data.user_name || '',
          displayName: displayName,
          profilePicture: profilePictureUrl,
          bio: data.bio || prevData.bio || 'Digital Creator 🎬\nFollow for daily content!\n📧: contact@example.com',
          followers: formatNumber(data.followers || 0),
          following: formatNumber(data.following || 0),
          likes: formatNumber(data.likes || 0),
          videos: data.videos || 0,
        }));
      }
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
  };

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Permission to access the media library is required.');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], // Square aspect ratio for profile pictures
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImageForUpload(result.assets[0].uri);
      setShowImageModal(false); // Close full screen modal
    }
  };

  const handleUploadImage = async () => {
    if (!selectedImageForUpload) {
      Alert.alert('No Image', 'Please select an image first');
      return;
    }

    setIsUploadingImage(true);
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        Alert.alert('Error', 'Authentication token not found. Please sign in again.');
        setIsUploadingImage(false);
        return;
      }

      // Create FormData for multipart/form-data
      const formData = new FormData();
      
      // Get file name and type from URI
      const uriParts = selectedImageForUpload.split('.');
      const fileExtension = uriParts[uriParts.length - 1].toLowerCase();
      
      // Map file extension to MIME type
      const mimeTypeMap: { [key: string]: string } = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp',
      };
      const mimeType = mimeTypeMap[fileExtension] || 'image/jpeg';
      const fileName = `profile_image.${fileExtension}`;
      
      // Prepare image URI for FormData
      let imageUri = selectedImageForUpload;
      if (Platform.OS === 'ios') {
        imageUri = selectedImageForUpload.replace('file://', '');
      }
      
      // Add image to FormData
      formData.append('image', {
        uri: imageUri,
        type: mimeType,
        name: fileName,
      } as any);
      
      // Add remove flag
      formData.append('remove', 'false');

      // Make API call
      const response = await fetchWithAuth(buildApiUrl('/user/profile_image/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        // Update stored user data
        try {
          const existingUserData = await AsyncStorage.getItem('userData');
          if (existingUserData) {
            const userData = JSON.parse(existingUserData);
            const updatedUserData = {
              ...userData,
              ...data,
            };
            await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
          }
        } catch (storageError) {
          console.error('Error updating user data:', storageError);
        }

        setIsUploadingImage(false);
        setSelectedImageForUpload(null);
        await refreshUserData();
        Alert.alert('Success', 'Profile picture updated successfully');
      } else {
        setIsUploadingImage(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsUploadingImage(false);
      console.error('Profile image upload error:', error);
      Alert.alert('Error', 'Unable to upload image. Please check your internet connection and try again.');
    }
  };

  const handleDeleteImage = async () => {
    Alert.alert(
      'Delete Profile Picture',
      'Are you sure you want to delete your profile picture?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setIsDeletingImage(true);
            try {
              const accessToken = await AsyncStorage.getItem('accessToken');
              
              if (!accessToken) {
                Alert.alert('Error', 'Authentication token not found. Please sign in again.');
                setIsDeletingImage(false);
                return;
              }

              // Create FormData for multipart/form-data
              const formData = new FormData();
              
              // Add remove flag
              formData.append('remove', 'true');

              // Make API call
              const response = await fetchWithAuth(buildApiUrl('/user/profile_image/'), {
                method: 'PUT',
                headers: {
                  'accept': 'application/json',
                },
                body: formData,
              });

              const data = await response.json();

              if (response.ok) {
                // Update stored user data
                try {
                  const existingUserData = await AsyncStorage.getItem('userData');
                  if (existingUserData) {
                    const userData = JSON.parse(existingUserData);
                    const updatedUserData = {
                      ...userData,
                      ...data,
                    };
                    await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
                  }
                } catch (storageError) {
                  console.error('Error updating user data:', storageError);
                }

                setIsDeletingImage(false);
                setShowImageModal(false);
                await refreshUserData();
                Alert.alert('Success', 'Profile picture deleted successfully');
              } else {
                setIsDeletingImage(false);
                const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
                Alert.alert('Error', errorMsg);
              }
            } catch (error) {
              setIsDeletingImage(false);
              console.error('Profile image delete error:', error);
              Alert.alert('Error', 'Unable to delete image. Please check your internet connection and try again.');
            }
          },
        },
      ]
    );
  };

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    headerUsername: { color: isDark ? '#fff' : '#000' },
    displayName: { color: isDark ? '#fff' : '#000' },
    statCard: { 
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef'
    },
    statCardNumber: { color: isDark ? '#fff' : '#000' },
    statCardLabel: { color: isDark ? '#999' : '#666' },
    bio: { color: isDark ? '#ccc' : '#333' },
    tabContainer: { 
      borderBottomColor: isDark ? '#333' : '#f0f0f0',
      backgroundColor: isDark ? '#000' : '#fff',
    },
    tabIcon: { color: isDark ? '#666' : '#999' },
    emptyStateTitle: { color: isDark ? '#fff' : '#000' },
    emptyStateText: { color: isDark ? '#999' : '#666' },
    menuModal: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
    },
    menuItemText: { color: isDark ? '#fff' : '#000' },
    logoutModal: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
    },
    logoutModalTitle: { color: isDark ? '#fff' : '#000' },
    logoutModalMessage: { color: isDark ? '#999' : '#666' },
    logoutCancelButton: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    logoutCancelText: { color: isDark ? '#fff' : '#000' },
  };

  const renderVideoGrid = () => {
    if (isLoadingPosts && profileVideos.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
        </View>
      );
    }

    if (profileVideos.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="videocam-outline" size={64} color={isDark ? '#666' : '#666'} />
          <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No videos yet</Text>
          <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Videos will appear here</Text>
        </View>
      );
    }

    return (
      <View style={styles.videoGrid}>
        {profileVideos.map((video, index) => (
          <Pressable 
            key={video.id} 
            style={styles.videoItem}
            onPress={() => openFullScreen(index)}
          >
            <Image 
              source={{ uri: video.thumbnail }} 
              style={styles.videoThumbnail}
              resizeMode="cover"
              onError={(error) => {
                console.log('Image load error for video', video.id, ':', error.nativeEvent.error);
                console.log('Thumbnail URL:', video.thumbnail);
              }}
            />
            <View style={styles.videoOverlay}>
              <View style={styles.videoStats}>
                <Ionicons name="play" size={12} color="#fff" />
                <Text style={styles.videoStatText}>{video.views}</Text>
              </View>
              <View style={styles.videoStats}>
                <Ionicons name="heart" size={12} color="#fff" />
                <Text style={styles.videoStatText}>{video.likes}</Text>
              </View>
            </View>
          </Pressable>
        ))}
        {hasMorePosts && (
          <Pressable style={styles.loadMoreButton} onPress={loadMorePosts}>
            {isLoadingPosts ? (
              <ActivityIndicator size="small" color="#20D5EC" />
            ) : (
              <Text style={styles.loadMoreText}>Load More</Text>
            )}
          </Pressable>
        )}
      </View>
    );
  };

  const FullScreenVideoItem = ({ item, index }: { item: typeof profileVideos[0], index: number }) => {
    const isActive = fullScreenIndex === index;
    const hasInitiatedPlayRef = useRef(false);
    const lastActiveStateRef = useRef<boolean | null>(null);
    const isBufferingRef = useRef(false);
    
    // Use HLS directly - no caching
    const player = useVideoPlayer(item.videoUrl, (player) => {
      player.loop = true;
      player.muted = false;
      // Allow playback to pause when buffer runs out
      player.staysActiveInBackground = false;
    });

    // Handle buffering - pause when buffer runs out, resume when buffer is ready
    useEffect(() => {
      if (!player || !isActive) return;

      const subscription = player.addListener('statusChange', (status: any) => {
        // If video is playing but buffer runs out, it will pause automatically
        // When buffer is ready again, resume playback
        if (status.status === 'readyToPlay' && isActive && !hasInitiatedPlayRef.current) {
          try {
            player.muted = false;
            player.play();
            hasInitiatedPlayRef.current = true;
            isBufferingRef.current = false;
          } catch (error) {
            console.error('Error playing video:', error);
          }
        } else if (status.status === 'loading' && isActive) {
          // Video is buffering - it will pause automatically when buffer runs out
          isBufferingRef.current = true;
        } else if (status.status === 'readyToPlay' && isActive && isBufferingRef.current) {
          // Buffer is ready again - resume playback
          try {
            if (!player.playing) {
              player.play();
            }
            isBufferingRef.current = false;
          } catch (error) {
            console.error('Error resuming video after buffer:', error);
          }
        }
      });

      return () => {
        subscription?.remove();
      };
    }, [player, isActive]);

    useEffect(() => {
      // Only update if the active state actually changed
      if (lastActiveStateRef.current === isActive) {
        return;
      }
      
      lastActiveStateRef.current = isActive;
      
      if (!player) return;

      if (isActive) {
        // Reset play state when becoming active
        hasInitiatedPlayRef.current = false;
        isBufferingRef.current = false;
        
        // Try to play immediately if player is ready
        if (player.status === 'readyToPlay') {
          try {
            player.muted = false;
            player.play();
            hasInitiatedPlayRef.current = true;
          } catch (error) {
            console.error('Error playing video:', error);
            hasInitiatedPlayRef.current = false;
          }
        }
      } else {
        // Pause when not active
        try {
          player.pause();
          player.muted = true;
          hasInitiatedPlayRef.current = false;
          isBufferingRef.current = false;
        } catch (error) {
          console.error('Error pausing video:', error);
        }
      }
    }, [isActive, player]);

    return (
      <View style={[styles.fullScreenItem, { height: windowDimensions.height }]}>
        <VideoView
          player={player}
          style={styles.fullScreenVideo}
          contentFit="cover"
          nativeControls={false}
          allowsFullscreen={false}
        />
        <View style={styles.fullScreenNavBar}>
          <Pressable style={styles.fullScreenBackButton} onPress={closeFullScreen}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </Pressable>
          <TextInput
            style={styles.fullScreenSearchInput}
            placeholder="Find related content"
            placeholderTextColor="#999"
          />
          <Pressable style={styles.fullScreenSearchButton}>
            <Text style={styles.fullScreenSearchButtonText}>Search</Text>
          </Pressable>
        </View>
        <View style={styles.fullScreenActionButtons}>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="checkmark-circle" size={32} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.votes}</Text>
          </Pressable>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="heart" size={32} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.likes}</Text>
          </Pressable>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="chatbubble" size={28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.comments}</Text>
          </Pressable>
          <Pressable style={styles.fullScreenActionButton}>
            <FontAwesome name="bookmark" size={28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.saves}</Text>
          </Pressable>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="share-social" size={28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.shares}</Text>
          </Pressable>
        </View>
        <View style={styles.fullScreenBottomStats}>
          <View style={styles.fullScreenBottomStat}>
            <Ionicons name="play-circle" size={18} color="#fff" />
            <Text style={styles.fullScreenBottomStatText}>{item.views} views</Text>
          </View>
          <Pressable style={styles.fullScreenAnalyticsButton}>
            <Ionicons name="stats-chart" size={18} color="#fff" />
            <Text style={styles.fullScreenAnalyticsText}>View analytics</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderFullScreenItem = ({ item, index }: { item: typeof profileVideos[0], index: number }) => {
    return <FullScreenVideoItem item={item} index={index} />;
  };

  const renderLikedContent = () => (
    <View style={styles.emptyState}>
      <Ionicons name="heart-outline" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No liked videos yet</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Videos you like will appear here</Text>
    </View>
  );

  const renderSavedContent = () => (
    <View style={styles.emptyState}>
      <FontAwesome name="bookmark-o" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No saved videos</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Save videos to watch later</Text>
    </View>
  );

  const renderTaggedContent = () => (
    <View style={styles.emptyState}>
      <Ionicons name="person-outline" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No tagged videos</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>You haven't been tagged in any videos</Text>
    </View>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'Videos':
        return renderVideoGrid();
      case 'Liked':
        return renderLikedContent();
      case 'Saved':
        return renderSavedContent();
      case 'Tagged':
        return renderTaggedContent();
      default:
        return renderVideoGrid();
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]}>
      <ScrollView style={[styles.container, dynamicStyles.container]} showsVerticalScrollIndicator={false}>
        {/* Header with username and menu */}
        <View style={[styles.header, dynamicStyles.header]}>
          <View style={styles.headerTop}>
            <View style={styles.userHeader}>
              <Text style={[styles.headerUsername, dynamicStyles.headerUsername]}>
                {userData.username ? `@${userData.username}` : '@user'}
              </Text>
              <View style={styles.verificationBadge}>
                <Ionicons name="checkmark-circle" size={16} color="#20D5EC" />
              </View>
            </View>
            <Pressable style={styles.menuButton} onPress={() => setShowMenuModal(true)}>
              <Ionicons name="ellipsis-horizontal" size={24} color={isDark ? '#fff' : '#000'} />
            </Pressable>
          </View>
        </View>

        {/* Profile Section - New Design */}
        <View style={styles.profileSection}>
          {/* Large Profile Image - Centered */}
          <View style={styles.profileImageWrapper}>
            <Pressable 
              style={styles.profileImageContainer}
              onPress={() => {
                if (userData.profilePicture) {
                  setShowImageModal(true);
                }
              }}
            >
              <Image 
                source={{ 
                  uri: userData.profilePicture || 'https://picsum.photos/200/200?random=profile' 
                }}
                style={styles.profileImage}
              />
            </Pressable>
          </View>

          {/* Display Name */}
          <Text style={[styles.displayName, dynamicStyles.displayName]}>
            {userData.displayName || 'User'}
          </Text>

          {/* Stats Cards - Modern Card Design */}
          <View style={styles.statsCardsContainer}>
            <View style={[styles.statCard, dynamicStyles.statCard]}>
              <Ionicons name="videocam" size={20} color="#20D5EC" />
              <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.videos}</Text>
              <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Videos</Text>
            </View>
            <View style={[styles.statCard, dynamicStyles.statCard]}>
              <Ionicons name="people" size={20} color="#20D5EC" />
              <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.followers}</Text>
              <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Followers</Text>
            </View>
            <View style={[styles.statCard, dynamicStyles.statCard]}>
              <Ionicons name="person-add" size={20} color="#20D5EC" />
              <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.following}</Text>
              <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Following</Text>
            </View>
            <View style={[styles.statCard, dynamicStyles.statCard]}>
              <Ionicons name="heart" size={20} color="#20D5EC" />
              <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.likes}</Text>
              <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Likes</Text>
            </View>
          </View>

          {/* Bio Section */}
          <View style={styles.bioSection}>
            <Text style={[styles.bio, dynamicStyles.bio]}>{userData.bio}</Text>
          </View>

          {/* Edit Profile Button */}
          <Pressable 
            style={styles.editButton}
            onPress={() => router.push('/edit-profile')}
          >
            <Ionicons name="create-outline" size={18} color="#fff" />
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </Pressable>
        </View>

        {/* Tab Navigation */}
        <View style={[styles.tabContainer, dynamicStyles.tabContainer]}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && styles.activeTab
              ]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Ionicons 
                name={activeTab === tab.id ? tab.activeIcon as any : tab.icon as any} 
                size={24} 
                color={activeTab === tab.id ? '#20D5EC' : (isDark ? '#666' : '#999')} 
              />
              {activeTab === tab.id && <View style={styles.tabIndicator} />}
            </Pressable>
          ))}
        </View>

        {/* Content Area */}
        <View style={styles.contentArea}>
          {renderContent()}
        </View>
      </ScrollView>

      {/* Menu Modal */}
      <Modal
        visible={showMenuModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMenuModal(false)}
      >
        <Pressable 
          style={styles.menuModalOverlay}
          onPress={() => setShowMenuModal(false)}
        >
          <Pressable style={[styles.menuModal, dynamicStyles.menuModal]} onPress={(e) => e.stopPropagation()}>
            <Pressable 
              style={styles.menuItem}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/balance' as any });
              }}
            >
              <Ionicons name="wallet-outline" size={22} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Balance</Text>
            </Pressable>
            <Pressable 
              style={styles.menuItem}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/settings' as any });
              }}
            >
              <Ionicons name="settings-outline" size={22} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Settings</Text>
            </Pressable>
            <Pressable 
              style={styles.menuItem}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/privacy' as any });
              }}
            >
              <Ionicons name="lock-closed-outline" size={22} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Privacy</Text>
            </Pressable>
            <Pressable 
              style={styles.menuItem}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/help-center' as any });
              }}
            >
              <Ionicons name="help-circle-outline" size={22} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Help Center</Text>
            </Pressable>
            <Pressable 
              style={styles.menuItem}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/become-sponsor' as any });
              }}
            >
              <Ionicons name="megaphone-outline" size={22} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Become a Sponsor</Text>
            </Pressable>
            <Pressable 
              style={styles.menuItem}
              onPress={() => {
                setShowMenuModal(false);
                // Navigate to activity center - to be implemented
              }}
            >
              <Ionicons name="time-outline" size={22} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Activity Center</Text>
            </Pressable>
            
            {/* Separator */}
            <View style={[styles.menuSeparator, { borderTopColor: isDark ? '#333' : '#f0f0f0' }]} />
            
            {/* Logout Button */}
            <Pressable 
              style={styles.menuItem}
              onPress={() => {
                setShowMenuModal(false);
                setShowLogoutModal(true);
              }}
            >
              <Ionicons name="log-out-outline" size={22} color="#ff3b30" />
              <Text style={[styles.menuItemText, styles.logoutText]}>Log Out</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <Pressable 
          style={styles.logoutModalOverlay}
          onPress={() => setShowLogoutModal(false)}
        >
          <Pressable 
            style={[styles.logoutModal, dynamicStyles.logoutModal]} 
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.logoutModalHeader}>
              <Ionicons name="log-out-outline" size={32} color="#ff3b30" />
              <Text style={[styles.logoutModalTitle, dynamicStyles.logoutModalTitle]}>Log Out</Text>
              <Text style={[styles.logoutModalMessage, dynamicStyles.logoutModalMessage]}>
                Are you sure you want to log out? You'll need to sign in again to access your account.
              </Text>
            </View>
            
            <View style={styles.logoutModalButtons}>
              <Pressable
                style={[styles.logoutModalButton, styles.logoutCancelButton, dynamicStyles.logoutCancelButton]}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={[styles.logoutModalButtonText, dynamicStyles.logoutCancelText]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.logoutModalButton, styles.logoutConfirmButton]}
                onPress={async () => {
                  setShowLogoutModal(false);
                  try {
                    // Clear all AsyncStorage data
                    await AsyncStorage.clear();
                    console.log('All storage data cleared');
                    // Navigate to sign in page
                    router.replace('/auth/sign_in');
                  } catch (error) {
                    console.error('Error clearing storage:', error);
                    // Still navigate to sign in even if clearing fails
                    router.replace('/auth/sign_in');
                  }
                }}
              >
                <Text style={styles.logoutConfirmText}>Confirm</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={fullScreenIndex !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={closeFullScreen}
      >
        <View style={styles.fullScreenContainer}>
          {fullScreenIndex !== null && (
            <FlatList
              ref={fullScreenFlatListRef}
              data={profileVideos}
              renderItem={renderFullScreenItem}
              keyExtractor={(item) => item.id}
              pagingEnabled
              showsVerticalScrollIndicator={false}
              initialScrollIndex={fullScreenIndex}
              onViewableItemsChanged={onFullScreenViewableItemsChanged}
              viewabilityConfig={fullScreenViewabilityConfig}
              snapToInterval={windowDimensions.height}
              snapToAlignment="start"
              decelerationRate="fast"
              getItemLayout={(data, index) => ({
                length: windowDimensions.height,
                offset: windowDimensions.height * index,
                index,
              })}
            />
          )}
        </View>
      </Modal>

      {/* Full Screen Image Modal */}
      <Modal
        visible={showImageModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowImageModal(false)}
      >
        <View style={styles.imageModalContainer}>
          <Pressable 
            style={styles.imageModalOverlay}
            onPress={() => setShowImageModal(false)}
          >
            <View style={styles.imageModalContent}>
              <Image 
                source={{ uri: userData.profilePicture || 'https://picsum.photos/200/200?random=profile' }}
                style={styles.profileFullScreenImage}
                resizeMode="contain"
              />
              
              <View style={styles.imageModalButtons}>
                <TouchableOpacity
                  style={[styles.imageModalButton, styles.changeImageButton]}
                  onPress={pickImage}
                  disabled={isUploadingImage || isDeletingImage}
                >
                  <MaterialIcons name="photo-library" size={20} color="#fff" />
                  <Text style={styles.imageModalButtonText}>Change</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.imageModalButton, styles.deleteImageButton]}
                  onPress={handleDeleteImage}
                  disabled={isUploadingImage || isDeletingImage}
                >
                  {isDeletingImage ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <MaterialIcons name="delete" size={20} color="#fff" />
                      <Text style={styles.imageModalButtonText}>Delete</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {selectedImageForUpload && (
                <View style={styles.uploadPreviewContainer}>
                  <Image 
                    source={{ uri: selectedImageForUpload }}
                    style={styles.uploadPreviewImage}
                  />
                  <View style={styles.uploadPreviewButtons}>
                    <TouchableOpacity
                      style={[styles.uploadPreviewButton, styles.cancelUploadButton]}
                      onPress={() => setSelectedImageForUpload(null)}
                      disabled={isUploadingImage}
                    >
                      <Text style={styles.uploadPreviewButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.uploadPreviewButton, styles.confirmUploadButton]}
                      onPress={handleUploadImage}
                      disabled={isUploadingImage}
                    >
                      {isUploadingImage ? (
                        <ActivityIndicator color="#fff" size="small" />
                      ) : (
                        <Text style={styles.uploadPreviewButtonText}>Upload</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={styles.closeImageModalButton}
                onPress={() => {
                  setShowImageModal(false);
                  setSelectedImageForUpload(null);
                }}
              >
                <MaterialIcons name="close" size={28} color="#fff" />
              </TouchableOpacity>
            </View>
          </Pressable>
        </View>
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
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerUsername: {
    fontSize: Platform.OS === 'android' ? 18 : 20,
    fontWeight: '700',
    color: '#000',
    marginRight: 6,
  },
  verificationBadge: {
    marginLeft: 2,
  },
  menuButton: {
    padding: 4,
  },
  profileSection: {
    paddingHorizontal: Platform.OS === 'android' ? 16 : 20,
    paddingTop: Platform.OS === 'android' ? 20 : 24,
    alignItems: 'center',
  },
  profileImageWrapper: {
    marginBottom: Platform.OS === 'android' ? 12 : 16,
  },
  profileImageContainer: {
    position: 'relative',
    alignSelf: 'center',
  },
  profileImage: {
    width: Platform.OS === 'android' ? 100 : 120,
    height: Platform.OS === 'android' ? 100 : 120,
    borderRadius: Platform.OS === 'android' ? 50 : 60,
    borderWidth: Platform.OS === 'android' ? 2 : 3,
    borderColor: '#20D5EC',
  },
  displayName: {
    fontSize: Platform.OS === 'android' ? 20 : 22,
    fontWeight: '700',
    color: '#000',
    marginBottom: Platform.OS === 'android' ? 16 : 20,
    textAlign: 'center',
  },
  statsCardsContainer: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    marginBottom: Platform.OS === 'android' ? 20 : 24,
    gap: Platform.OS === 'android' ? 6 : 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    padding: Platform.OS === 'android' ? 12 : 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  statCardNumber: {
    fontSize: Platform.OS === 'android' ? 16 : 18,
    fontWeight: '700',
    color: '#000',
    marginTop: Platform.OS === 'android' ? 6 : 8,
    marginBottom: Platform.OS === 'android' ? 3 : 4,
  },
  statCardLabel: {
    fontSize: Platform.OS === 'android' ? 10 : 11,
    color: '#666',
    fontWeight: '500',
  },
  bioSection: {
    width: '100%',
    marginBottom: Platform.OS === 'android' ? 16 : 20,
    paddingHorizontal: Platform.OS === 'android' ? 2 : 4,
  },
  bio: {
    fontSize: Platform.OS === 'android' ? 12 : 14,
    color: '#333',
    lineHeight: Platform.OS === 'android' ? 18 : 20,
    textAlign: 'center',
  },
  editButton: {
    width: '100%',
    backgroundColor: '#20D5EC',
    paddingVertical: Platform.OS === 'android' ? 10 : 12,
    borderRadius: Platform.OS === 'android' ? 6 : 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Platform.OS === 'android' ? 6 : 8,
  },
  editButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: Platform.OS === 'android' ? 13 : 15,
  },
  tabContainer: {
    flexDirection: 'row',
    marginTop: Platform.OS === 'android' ? 20 : 24,
    paddingHorizontal: Platform.OS === 'android' ? 16 : 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Platform.OS === 'android' ? 12 : 16,
    position: 'relative',
  },
  activeTab: {
  },
  tabIndicator: {
    position: 'absolute',
    bottom: -1,
    width: '60%',
    height: 3,
    backgroundColor: '#20D5EC',
    borderRadius: 2,
  },
  contentArea: {
    flex: 1,
    minHeight: 400,
  },
  videoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 2,
    gap: 2,
  },
  videoItem: {
    width: (width - 8) / 3,
    aspectRatio: 9/16,
    position: 'relative',
    borderRadius: 4,
    overflow: 'hidden',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f8f8f8',
  },
  videoOverlay: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  videoStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  videoStatText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 10 : 12,
    fontWeight: '600',
    marginLeft: Platform.OS === 'android' ? 3 : 4,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyStateTitle: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: '600',
    color: '#000',
    marginTop: Platform.OS === 'android' ? 12 : 16,
    marginBottom: Platform.OS === 'android' ? 6 : 8,
  },
  emptyStateText: {
    fontSize: Platform.OS === 'android' ? 12 : 14,
    color: '#666',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  loadMoreButton: {
    width: '100%',
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreText: {
    color: '#20D5EC',
    fontSize: 14,
    fontWeight: '600',
  },
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  fullScreenItem: {
    width: width,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  fullScreenImage: {
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  fullScreenVideo: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
  },
  fullScreenNavBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'ios' ? 70 : 20,
    gap: 12,
    zIndex: 10,
  },
  fullScreenBackButton: {
    padding: 4,
  },
  fullScreenSearchInput: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    color: '#fff',
    fontSize: Platform.OS === 'ios' ? 14 : 10,
    borderColor: '#fff',
    borderWidth: 1,
  },
  fullScreenSearchButton: {
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    paddingHorizontal: 12,
  },
  fullScreenSearchButtonText: {
    color: '#fff',
    fontSize: Platform.OS === 'ios' ? 14 : 10,
    fontWeight: '500',
  },
  fullScreenBottomStats: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#000',
  },
  fullScreenBottomStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullScreenBottomStatText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 12 : 14,
    fontWeight: '500',
  },
  fullScreenAnalyticsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Platform.OS === 'android' ? 4 : 6,
  },
  fullScreenAnalyticsText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 12 : 14,
    fontWeight: '500',
  },
  fullScreenActionButtons: {
    position: 'absolute',
    right: 16,
    bottom: Platform.OS === 'ios' ? 120 : 80,
    alignItems: 'center',
    gap: 20,
  },
  fullScreenActionButton: {
    alignItems: 'center',
    gap: 4,
  },
  fullScreenActionCount: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 10 : 12,
    fontWeight: '600',
    marginTop: Platform.OS === 'android' ? 3 : 4,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  menuModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingRight: 16,
  },
  menuModal: {
    backgroundColor: '#fff',
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    paddingVertical: Platform.OS === 'android' ? 6 : 8,
    minWidth: Platform.OS === 'android' ? 180 : 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Platform.OS === 'android' ? 16 : 20,
    paddingVertical: Platform.OS === 'android' ? 12 : 14,
    gap: Platform.OS === 'android' ? 10 : 12,
  },
  menuItemText: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    color: '#000',
    fontWeight: '500',
  },
  menuSeparator: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginVertical: 4,
  },
  logoutText: {
    color: '#ff3b30',
  },
  logoutModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logoutModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  logoutModalHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoutModalTitle: {
    fontSize: Platform.OS === 'android' ? 20 : 22,
    fontWeight: '700',
    color: '#000',
    marginTop: Platform.OS === 'android' ? 10 : 12,
    marginBottom: Platform.OS === 'android' ? 6 : 8,
  },
  logoutModalMessage: {
    fontSize: Platform.OS === 'android' ? 12 : 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: Platform.OS === 'android' ? 18 : 20,
  },
  logoutModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  logoutModalButton: {
    flex: 1,
    paddingVertical: Platform.OS === 'android' ? 12 : 14,
    borderRadius: Platform.OS === 'android' ? 6 : 8,
    alignItems: 'center',
  },
  logoutCancelButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  logoutConfirmButton: {
    backgroundColor: '#ff3b30',
  },
  logoutModalButtonText: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: '600',
  },
  logoutConfirmText: {
    color: '#fff',
  },
  imageModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
  },
  imageModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  profileFullScreenImage: {
    width: width,
    height: height * 0.7,
  },
  imageModalButtons: {
    position: 'absolute',
    bottom: Platform.OS === 'android' ? 80 : 100,
    flexDirection: 'row',
    gap: Platform.OS === 'android' ? 12 : 16,
    paddingHorizontal: Platform.OS === 'android' ? 16 : 20,
  },
  imageModalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Platform.OS === 'android' ? 10 : 12,
    paddingHorizontal: Platform.OS === 'android' ? 20 : 24,
    borderRadius: Platform.OS === 'android' ? 6 : 8,
    gap: Platform.OS === 'android' ? 6 : 8,
  },
  changeImageButton: {
    backgroundColor: '#20D5EC',
  },
  deleteImageButton: {
    backgroundColor: '#ff3b30',
  },
  imageModalButtonText: {
    color: 'white',
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: '600',
  },
  closeImageModalButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadPreviewContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'android' ? 160 : 180,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: Platform.OS === 'android' ? 10 : 12,
    padding: Platform.OS === 'android' ? 12 : 16,
    alignItems: 'center',
    width: width * 0.8,
  },
  uploadPreviewImage: {
    width: Platform.OS === 'android' ? 180 : 200,
    height: Platform.OS === 'android' ? 180 : 200,
    borderRadius: Platform.OS === 'android' ? 90 : 100,
    marginBottom: Platform.OS === 'android' ? 12 : 16,
  },
  uploadPreviewButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  uploadPreviewButton: {
    paddingVertical: Platform.OS === 'android' ? 8 : 10,
    paddingHorizontal: Platform.OS === 'android' ? 16 : 20,
    borderRadius: Platform.OS === 'android' ? 6 : 8,
    minWidth: Platform.OS === 'android' ? 90 : 100,
    alignItems: 'center',
  },
  cancelUploadButton: {
    backgroundColor: '#666',
  },
  confirmUploadButton: {
    backgroundColor: '#20D5EC',
  },
  uploadPreviewButtonText: {
    color: 'white',
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: '600',
  },
});