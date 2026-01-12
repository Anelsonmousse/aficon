import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth, setOnUnauthorizedCallback } from '@/constants/api';
import { useRefresh } from '@/contexts/RefreshContext';
import { useUpload } from '@/contexts/UploadContext';
import { useVideo } from '@/contexts/VideoContext';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { useIsFocused } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { useFocusEffect, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Dimensions, FlatList, GestureResponderEvent, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

// No memory cache - play directly from HLS

type NetworkInfo = {
  type: 'wifi' | 'cellular' | 'ethernet' | 'none' | 'unknown';
  isConnected: boolean;
  isInternetReachable: boolean | null;
  speed?: 'slow' | 'medium' | 'fast';
};

interface PostUserInfo {
  user_name: string;
  first_name: string | null;
  last_name: string | null;
  profile_picture: string | null;
  country: string | null;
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
  source_media: string | null;
  hls_media: string | null;
  thumbnail: string | null;
  user_info: PostUserInfo;
  category_info: PostCategoryInfo;
  created_at: string;
  updated_at: string;
}

interface Ad {
  id: number;
  description: string;
  country: string | null;
  link: string;
  user_id: number;
  clicks: number;
  views: number;
  source_media: string;
  hls_media: string | null;
  transcoded: boolean;
  user_info: PostUserInfo;
  images: any;
  state: string;
  competition_id: number | null;
  user_plan_id: number;
  category_info: { id: number | null; name: string | null };
  thumbnail: string | null;
  created_at: string;
  updated_at: string;
}

interface FYPItem {
  type: 'post' | 'ad';
  data: Post | Ad;
}

interface FYPResponse {
  data: FYPItem[];
}

interface OpenPostsResponse {
  data: Post[];
  total_count: number;
}

interface VideoItem {
  id: string;
  userId: string;
  videoUrl: string; // Current playing URL (HLS manifest)
  hlsUrl?: string; // HLS manifest URL (.m3u8)
  mp4Url?: string; // HLS URL (for backward compatibility, now contains HLS URL)
  sourceMediaUrl?: string; // Original MP4 source media URL for downloading
  dashUrl?: string; // Deprecated - no longer using DASH
  username: string;
  caption: string;
  likes: string;
  comments: string;
  saves: string;
  votes: string;
  music: string;
  profilePicture?: string;
  liked: boolean;
  saved: boolean;
  voted: boolean;
  followed: boolean;
  user_name: string; // Store user_name without @ for comparison
  countryFlag?: string; // Country flag emoji
  categoryName?: string; // Category name
  categoryId?: number; // Category ID
  type?: 'post' | 'ad'; // Item type
  link?: string; // Link for ads
  thumbnail?: string; // Thumbnail URL for buffering display
}

interface CommentUserInfo {
  user_name: string;
  first_name: string | null;
  last_name: string | null;
  profile_picture: string | null;
}

interface Comment {
  id: number;
  content: string;
  post_id: number;
  parent_id: number | null;
  likes: number;
  liked: boolean;
  replies: number;
  user_id: number;
  user_info: CommentUserInfo;
  created_at: string;
  updated_at: string;
}

interface CommentsResponse {
  data: Comment[];
  total_count: number;
}

// Country to flag emoji mapping
const countryFlags: { [key: string]: string } = {
  'Algeria': '🇩🇿',
  'Angola': '🇦🇴',
  'Benin': '🇧🇯',
  'Botswana': '🇧🇼',
  'Burkina Faso': '🇧🇫',
  'Burundi': '🇧🇮',
  'Cape Verde': '🇨🇻',
  'Cameroon': '🇨🇲',
  'Central African Republic': '🇨🇫',
  'Chad': '🇹🇩',
  'Comoros': '🇰🇲',
  'Congo': '🇨🇬',
  'DR Congo': '🇨🇩',
  'Ivory Coast': '🇨🇮',
  'Djibouti': '🇩🇯',
  'Egypt': '🇪🇬',
  'Equatorial Guinea': '🇬🇶',
  'Eritrea': '🇪🇷',
  'Eswatini': '🇸🇿',
  'Ethiopia': '🇪🇹',
  'Gabon': '🇬🇦',
  'Gambia': '🇬🇲',
  'Ghana': '🇬🇭',
  'Guinea': '🇬🇳',
  'Guinea-Bissau': '🇬🇼',
  'Kenya': '🇰🇪',
  'Lesotho': '🇱🇸',
  'Liberia': '🇱🇷',
  'Libya': '🇱🇾',
  'Madagascar': '🇲🇬',
  'Malawi': '🇲🇼',
  'Mali': '🇲🇱',
  'Mauritania': '🇲🇷',
  'Mauritius': '🇲🇺',
  'Morocco': '🇲🇦',
  'Mozambique': '🇲🇿',
  'Namibia': '🇳🇦',
  'Niger': '🇳🇪',
  'Nigeria': '🇳🇬',
  'Rwanda': '🇷🇼',
  'São Tomé and Príncipe': '🇸🇹',
  'Senegal': '🇸🇳',
  'Seychelles': '🇸🇨',
  'Sierra Leone': '🇸🇱',
  'Somalia': '🇸🇴',
  'South Africa': '🇿🇦',
  'South Sudan': '🇸🇸',
  'Sudan': '🇸🇩',
  'Tanzania': '🇹🇿',
  'Togo': '🇹🇬',
  'Tunisia': '🇹🇳',
  'Uganda': '🇺🇬',
  'Zambia': '🇿🇲',
  'Zimbabwe': '🇿🇼',
};

// Helper function to get flag emoji from country name
const getCountryFlag = (countryName: string | null | undefined): string | undefined => {
  if (!countryName) return undefined;
  // Try exact match first
  if (countryFlags[countryName]) {
    return countryFlags[countryName];
  }
  // Try case-insensitive match
  const normalizedName = countryName.trim();
  const foundKey = Object.keys(countryFlags).find(
    key => key.toLowerCase() === normalizedName.toLowerCase()
  );
  if (foundKey) {
    return countryFlags[foundKey];
  }
  return undefined;
};

// Helper function to format numbers
const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
};

// Helper function to parse formatted numbers back to integers
const parseFormattedNumber = (formatted: string): number => {
  if (formatted.includes('M')) {
    return Math.floor(parseFloat(formatted.replace('M', '')) * 1000000);
  } else if (formatted.includes('K')) {
    return Math.floor(parseFloat(formatted.replace('K', '')) * 1000);
  }
  return parseInt(formatted) || 0;
};

// Use original HLS link directly (no transformation)
const getHlsUrl = (hlsMedia: string | null): string | null => {
  if (!hlsMedia) return null;
  return hlsMedia; // Return original HLS URL
};

  // No MP4 conversion - all videos play directly from HLS

  // No caching helper functions - all videos play directly from HLS

// Ad Scroll Indicator with bouncing animation
const AdScrollIndicator = ({ isWatched }: { isWatched: boolean }) => {
  const bounceAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    if (!isWatched) {
      // Bouncing animation
      const bounce = Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(bounceAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      bounce.start();
      return () => bounce.stop();
    } else {
      bounceAnim.setValue(0);
    }
  }, [isWatched, bounceAnim]);
  
  const translateY = bounceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });
  
  return (
    <Animated.View
      style={[
        styles.adScrollIndicator,
        { transform: [{ translateY }] },
      ]}
      pointerEvents="none"
    >
      <Text style={styles.adScrollIndicatorText}>
        {isWatched ? 'You can scroll now' : 'Scroll is disabled until ad is done playing'}
      </Text>
    </Animated.View>
  );
};

// Memoized Upload Status Component - Completely isolated from video playback
const UploadStatusIndicator = memo(({ uploadStatus }: { uploadStatus: any }) => {
  if (!uploadStatus.status) return null;
  
  return (
    <View 
      style={[
        styles.uploadStatusContainer,
        uploadStatus.status === 'success' && styles.uploadStatusSuccess,
        uploadStatus.status === 'error' && styles.uploadStatusError,
        uploadStatus.status === 'uploading' && styles.uploadStatusUploading,
      ]}
      pointerEvents="none" // Critical: Don't block any touches
    >
      {uploadStatus.status === 'uploading' && (
        <ActivityIndicator size="small" color="#fff" style={styles.uploadStatusIcon} />
      )}
      {uploadStatus.status === 'success' && (
        <Ionicons name="checkmark-circle" size={16} color="#fff" style={styles.uploadStatusIcon} />
      )}
      {uploadStatus.status === 'error' && (
        <Ionicons name="close-circle" size={16} color="#fff" style={styles.uploadStatusIcon} />
      )}
      <Text style={styles.uploadStatusText}>{uploadStatus.message}</Text>
    </View>
  );
});

UploadStatusIndicator.displayName = 'UploadStatusIndicator';

export default function HomeScreen() {
  const router = useRouter();
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused(); // Track if screen is focused
  const { uploadStatus, clearUploadStatus } = useUpload();
  const allPlayersRef = useRef<Map<number, any>>(new Map()); // Track all video players
  const { isRefreshing, setIsRefreshing } = useRefresh();
  const { setCurrentVideoItem } = useVideo();
  const [videoData, setVideoData] = useState<VideoItem[]>([]);
  const [isLoadingVideos, setIsLoadingVideos] = useState(false); // Start as false to allow UI to render immediately
  const [isSponsor, setIsSponsor] = useState(false);
  const [showSponsorDashboard, setShowSponsorDashboard] = useState(false);
  const videoDataRef = useRef<VideoItem[]>([]); // Ref for videoData to access in callbacks
  const [watchedAds, setWatchedAds] = useState<Set<string>>(new Set()); // Track which ads have been watched

  // Update video data when vote/bookmark state changes
  const updateVideoData = useCallback((videoId: string, updates: Partial<VideoItem>) => {
    setVideoData(prev => {
      const newData = prev.map(video => 
        video.id === videoId ? { ...video, ...updates } : video
      );
      videoDataRef.current = newData;
      return newData;
    });
  }, []);
  
  // No memory cache - play directly from HLS
  
  // Network state for smart bitrate selection
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo>({
    type: 'unknown',
    isConnected: true,
    isInternetReachable: true,
    speed: 'medium',
  });

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<number | null>(null);
  const deleteCommentHandlerRef = useRef<((commentId: number) => Promise<void>) | null>(null);
  const uploadStatusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-dismiss upload status after a few seconds - ISOLATED: Uses refs to prevent re-renders
  const uploadStatusRef = useRef(uploadStatus);
  useEffect(() => {
    uploadStatusRef.current = uploadStatus;
  }, [uploadStatus]);
  
  useEffect(() => {
    // Use ref to avoid dependency on uploadStatus (prevents re-renders)
    const currentStatus = uploadStatusRef.current;
    if (currentStatus.status) {
      // Clear any existing timeout
      if (uploadStatusTimeoutRef.current) {
        clearTimeout(uploadStatusTimeoutRef.current);
      }
      
      // Set timeout based on status type
      const timeoutDuration = currentStatus.status === 'uploading' ? 0 : // Don't auto-dismiss while uploading
                             currentStatus.status === 'success' ? 3000 : // 3 seconds for success
                             4000; // 4 seconds for error
      
      if (timeoutDuration > 0) {
        uploadStatusTimeoutRef.current = setTimeout(() => {
          clearUploadStatus();
          uploadStatusTimeoutRef.current = null;
        }, timeoutDuration);
      }
    }
    
    // Cleanup timeout on unmount
    return () => {
      if (uploadStatusTimeoutRef.current) {
        clearTimeout(uploadStatusTimeoutRef.current);
        uploadStatusTimeoutRef.current = null;
      }
    };
  }, [uploadStatus.status, clearUploadStatus]); // Only depend on status, not entire object

  // Handle unauthorized (401) refresh token - switch to open endpoint quietly
  useEffect(() => {
    setOnUnauthorizedCallback(() => {
      // Clear user details and switch to open endpoint without showing loader
      // Reset to open endpoint (already using it, but refresh the data)
      setPostsOffset(0);
      postsOffsetRef.current = 0; // Reset ref as well
      setHasMorePosts(true);
      // Fetch posts quietly without showing loader
      const fetchPostsQuietly = async (offset: number = 0) => {
        try {
          // Use FYP endpoint for logged in users, open endpoint for non-logged in users
          const accessToken = await AsyncStorage.getItem('accessToken');
          const isLoggedIn = !!accessToken;
          const endpoint = isLoggedIn ? 'api/activites/fyp/' : 'api/activites/posts/open/';
          
          const url = `${buildApiUrl(endpoint)}?limit=4&offset=${offset}`;
          console.log(`[${isLoggedIn ? 'FYP' : 'OPEN'}] Using ${isLoggedIn ? 'FYP' : 'open'} endpoint (quietly):`, url);
          
          const response = accessToken
            ? await fetchWithAuth(url, {
                method: 'GET',
                headers: {
                  'accept': 'application/json',
                },
              })
            : await fetch(url, {
                method: 'GET',
                headers: {
                  'accept': 'application/json',
                },
              });

          // Check content type before parsing JSON
          const contentType = response.headers.get('content-type');
          let data: FYPResponse | OpenPostsResponse;
          
          if (contentType && contentType.includes('application/json')) {
            try {
              data = await response.json();
            } catch (jsonError) {
              console.error(`[${isLoggedIn ? 'FYP' : 'OPEN'}-REFRESH] Error parsing JSON response:`, jsonError);
              const responseText = await response.text().catch(() => 'Unable to read response');
              console.error(`[${isLoggedIn ? 'FYP' : 'OPEN'}-REFRESH] Response text:`, responseText.substring(0, 200));
              return;
            }
          } else {
            const responseText = await response.text().catch(() => 'Unknown error');
            console.error(`[${isLoggedIn ? 'FYP' : 'OPEN'}-REFRESH] Non-JSON response received:`, responseText.substring(0, 200));
            return;
          }

          if (response.ok && data.data) {
            // Map API items to video items
            // For logged in users: FYP format with type and data
            // For non-logged in users: Direct posts array
            const mappedVideos: VideoItem[] = isLoggedIn
              ? (data as FYPResponse).data.map((item) => {
                  if (item.type === 'post') {
                    const post = item.data as Post;
                // Video post: Use progressive MP4 from transformed hls_media
                const hlsUrl = getHlsUrl(post.hls_media);
                const videoUrl = hlsUrl ? buildStorageUrl(hlsUrl) : (post.source_media ? buildStorageUrl(post.source_media) : null);
                // Use original HLS for adaptive streaming
                const finalVideoUrl = videoUrl || '';
                // Store source_media URL for downloading
                const sourceMediaUrl = post.source_media ? convertGsUrlToHttps(buildStorageUrl(post.source_media)) : undefined;
                
                return {
                  id: (post.id ?? 0).toString(),
                  userId: (post.user_id ?? 0).toString(),
                  videoUrl: finalVideoUrl, // HLS manifest
                  hlsUrl: videoUrl || undefined, // HLS URL
                  mp4Url: videoUrl || undefined, // HLS URL (backward compat)
                  sourceMediaUrl: sourceMediaUrl, // Original MP4 for downloading
                  dashUrl: undefined, // No longer using DASH
                  username: `@${post.user_info.user_name}`,
                  user_name: post.user_info.user_name, // Store without @ for comparison
                  caption: post.description || '',
                  likes: formatNumber(post.likes),
                  comments: formatNumber(post.comments),
                  saves: formatNumber(post.saves),
                  votes: formatNumber(post.votes),
                  music: post.category_info.name || '',
                  profilePicture: post.user_info.profile_picture ? buildStorageUrl(post.user_info.profile_picture) : undefined,
                  liked: post.liked || false,
                  saved: post.saved || false,
                  voted: post.voted || false,
                  followed: post.followed || false,
                  countryFlag: getCountryFlag(post.user_info.country),
                  categoryName: post.category_info.name,
                  categoryId: post.category_info.id,
                  type: 'post' as const,
                };
              } else {
                // Handle ad
                const ad = item.data as Ad;
                const hlsUrl = getHlsUrl(ad.hls_media);
                const videoUrl = hlsUrl ? buildStorageUrl(hlsUrl) : (ad.source_media ? buildStorageUrl(ad.source_media) : null);
                const finalVideoUrl = videoUrl || '';
                
                return {
                  id: (ad.id ?? 0).toString(),
                  userId: (ad.user_id ?? 0).toString(),
                  videoUrl: finalVideoUrl,
                  hlsUrl: videoUrl || undefined,
                  mp4Url: videoUrl || undefined,
                  username: `@${ad.user_info.user_name}`,
                  user_name: ad.user_info.user_name,
                  caption: ad.description || '',
                  likes: '0',
                  comments: '0',
                  saves: '0',
                  votes: '0',
                  music: '',
                  profilePicture: ad.user_info.profile_picture ? buildStorageUrl(ad.user_info.profile_picture) : undefined,
                  liked: false,
                  saved: false,
                  voted: false,
                  followed: false,
                  countryFlag: getCountryFlag(ad.user_info.country),
                  categoryName: undefined,
                  categoryId: undefined,
                  type: 'ad' as const,
                  link: ad.link,
                  thumbnail: ad.thumbnail ? buildStorageUrl(ad.thumbnail) : undefined,
                };
              }
            })
              : (data as OpenPostsResponse).data.map((post) => {
                  // Map open endpoint posts (direct post objects, no type/data wrapper)
                  const hlsUrl = getHlsUrl(post.hls_media);
                  const videoUrl = hlsUrl ? buildStorageUrl(hlsUrl) : (post.source_media ? buildStorageUrl(post.source_media) : null);
                  const finalVideoUrl = videoUrl || '';
                  const sourceMediaUrl = post.source_media ? convertGsUrlToHttps(buildStorageUrl(post.source_media)) : undefined;
                  
                  return {
                    id: (post.id ?? 0).toString(),
                    userId: (post.user_id ?? 0).toString(),
                    videoUrl: finalVideoUrl,
                    hlsUrl: videoUrl || undefined,
                    mp4Url: videoUrl || undefined,
                    sourceMediaUrl: sourceMediaUrl,
                    dashUrl: undefined,
                    username: `@${post.user_info.user_name}`,
                    user_name: post.user_info.user_name,
                    caption: post.description || '',
                    likes: formatNumber(post.likes),
                    comments: formatNumber(post.comments),
                    saves: formatNumber(post.saves),
                    votes: formatNumber(post.votes),
                    music: post.category_info.name || '',
                    profilePicture: post.user_info.profile_picture ? buildStorageUrl(post.user_info.profile_picture) : undefined,
                    liked: post.liked || false,
                    saved: post.saved || false,
                    voted: post.voted || false,
                    followed: post.followed || false,
                    countryFlag: getCountryFlag(post.user_info.country),
                    categoryName: post.category_info.name,
                    categoryId: post.category_info.id,
                    type: 'post' as const,
                    thumbnail: post.thumbnail ? buildStorageUrl(post.thumbnail) : undefined,
                  };
                });

            setVideoData(mappedVideos);
            // Offset increments by 4 (limit) for next page
            const newOffset = offset + 4;
            setPostsOffset(newOffset);
            postsOffsetRef.current = newOffset; // Update ref as well
            setHasMorePosts(mappedVideos.length === 4);
          }
        } catch (error) {
          // Silently handle errors
        }
      };
      
      fetchPostsQuietly(0).catch(() => {
        // Silently handle errors
      });
    });

    // Cleanup on unmount
    return () => {
      setOnUnauthorizedCallback(null);
    };
  }, []);

  // Get user IP address and location, save it, and only update when IP changes
  // Only check location when user is NOT logged in
  useEffect(() => {
    const getUserIPAndLocation = async () => {
      try {
        // Check if user is logged in - skip IP location check if logged in
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (accessToken) {
          console.log('✅ User is logged in - skipping IP location check');
          return;
        }
        
        // User is not logged in - proceed with IP location check
        // First, get the user's IP address
        const ipResponse = await fetch('https://api.ipify.org?format=json');
        const ipData = await ipResponse.json();
        const userIP = ipData.ip;
        console.log('🌐 User IP Address:', userIP);
        
        // Check if we have a saved IP and country
        const savedIP = await AsyncStorage.getItem('userIP');
        const savedCountry = await AsyncStorage.getItem('userCountry');
        
        // If IP hasn't changed, use saved country and skip API call
        if (savedIP === userIP && savedCountry) {
          console.log('🌍 User Country (from cache):', savedCountry);
          return;
        }
        
        // IP has changed or no saved data - get location from API
        console.log('🔄 IP changed or no saved data, fetching location...');
        const locationResponse = await fetch(
          `https://api.ip2location.io/?key=172A3FFFEBE20E4BB8476EE11D999C19&ip=${userIP}`
        );
        const locationData = await locationResponse.json();
        
        if (locationData.country_name) {
          // Save the new IP and country
          await AsyncStorage.setItem('userIP', userIP);
          await AsyncStorage.setItem('userCountry', locationData.country_name);
          console.log('🌍 User Country (new):', locationData.country_name);
        } else {
          console.log('⚠️ Country name not found in response:', locationData);
        }
      } catch (error) {
        console.error('❌ Error fetching IP address or location:', error);
        // Fallback to alternative IP service
        try {
          // Check again if user is logged in before fallback
          const accessToken = await AsyncStorage.getItem('accessToken');
          if (accessToken) {
            console.log('✅ User is logged in - skipping IP location check (fallback)');
            return;
          }
          
          const fallbackResponse = await fetch('https://api.ip.sb/ip');
          const ip = await fallbackResponse.text();
          const userIP = ip.trim();
          console.log('🌐 User IP Address (fallback):', userIP);
          
          // Check if we have a saved IP and country
          const savedIP = await AsyncStorage.getItem('userIP');
          const savedCountry = await AsyncStorage.getItem('userCountry');
          
          // If IP hasn't changed, use saved country and skip API call
          if (savedIP === userIP && savedCountry) {
            console.log('🌍 User Country (from cache, fallback):', savedCountry);
            return;
          }
          
          // IP has changed or no saved data - get location from API
          const locationResponse = await fetch(
            `https://api.ip2location.io/?key=172A3FFFEBE20E4BB8476EE11D999C19&ip=${userIP}`
          );
          const locationData = await locationResponse.json();
          
          if (locationData.country_name) {
            // Save the new IP and country
            await AsyncStorage.setItem('userIP', userIP);
            await AsyncStorage.setItem('userCountry', locationData.country_name);
            console.log('🌍 User Country (new, fallback):', locationData.country_name);
          }
        } catch (fallbackError) {
          console.error('❌ Error fetching IP address or location (fallback):', fallbackError);
        }
      }
    };
    
    getUserIPAndLocation();
  }, []);

  // Fetch posts from API on initial load - DEFERRED to ensure UI renders first
  useEffect(() => {
    // Defer to next tick to ensure UI is rendered and clickable first
    setTimeout(() => {
      fetchPosts(0, false);
    }, 0);
  }, []);


  // Pause all videos when screen loses focus, resume when it gains focus
  useFocusEffect(
    useCallback(() => {
      // Screen is focused - videos will auto-play based on currentVideoIndex
      return () => {
        // Screen lost focus - pause all videos and mute them
        allPlayersRef.current.forEach((player) => {
          try {
            if (player) {
              player.pause();
              player.muted = true; // Mute to stop audio immediately
            }
          } catch (error) {
            // Error pausing video
          }
        });
      };
    }, [])
  );

  // Handle refresh when triggered from tab button click (only when already on home page)
  useEffect(() => {
    if (isRefreshing) {
      // Scroll to top immediately
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
      }, 100);
      setCurrentVideoIndex(0);
      
      // Reset offset and fetch fresh posts
      setPostsOffset(0);
      postsOffsetRef.current = 0; // Reset ref as well
      setHasMorePosts(true);
      fetchPosts(0, false).finally(() => {
        setIsRefreshing(false);
      });
    }
  }, [isRefreshing]);

  const [postsOffset, setPostsOffset] = useState(0);
  const postsOffsetRef = useRef(0); // Use ref to track current offset to avoid stale closures
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchPosts = async (offset: number = 0, append: boolean = false) => {
    try {
      // Only show main loading indicator on initial load (not when appending)
      if (!append) {
        setIsLoadingVideos(true);
      } else {
        setIsLoadingMore(true);
      }

      // Use FYP endpoint for logged in users, open endpoint for non-logged in users
      const accessToken = await AsyncStorage.getItem('accessToken');
      const isLoggedIn = !!accessToken;
      const endpoint = isLoggedIn ? 'api/activites/fyp/' : 'api/activites/posts/open/';
      
      const url = `${buildApiUrl(endpoint)}?limit=4&offset=${offset}`;
      console.log(`[${isLoggedIn ? 'FYP' : 'OPEN'}] Using ${isLoggedIn ? 'FYP' : 'open'} endpoint:`, url);
      
      const response = accessToken
        ? await fetchWithAuth(url, {
            method: 'GET',
            headers: {
              'accept': 'application/json',
            },
          })
        : await fetch(url, {
            method: 'GET',
            headers: {
              'accept': 'application/json',
            },
          });

      // Check content type before parsing JSON
      const contentType = response.headers.get('content-type');
      let data: FYPResponse | OpenPostsResponse;
      
      if (contentType && contentType.includes('application/json')) {
        try {
          data = await response.json();
        } catch (jsonError) {
          console.error(`[${isLoggedIn ? 'FYP' : 'OPEN'}] Error parsing JSON response:`, jsonError);
          // Try to get response text for debugging
          const responseText = await response.text().catch(() => 'Unable to read response');
          console.error(`[${isLoggedIn ? 'FYP' : 'OPEN'}] Response text:`, responseText.substring(0, 200));
          
          if (!append) {
            setIsLoadingVideos(false);
          } else {
            setIsLoadingMore(false);
          }
          return;
        }
      } else {
        // Response is not JSON, likely an error page
        const responseText = await response.text().catch(() => 'Unknown error');
        console.error(`[${isLoggedIn ? 'FYP' : 'OPEN'}] Non-JSON response received:`, responseText.substring(0, 200));
        
        if (!append) {
          setIsLoadingVideos(false);
        } else {
          setIsLoadingMore(false);
        }
        return;
      }

      if (response.ok && data.data) {
        // Map API items to video items
        // For logged in users: FYP format with type and data
        // For non-logged in users: Direct posts array
        const mappedVideos: VideoItem[] = isLoggedIn
          ? (data as FYPResponse).data.map((item) => {
              if (item.type === 'post') {
                const post = item.data as Post;
            // Video post: Use progressive MP4 from transformed hls_media
            const hlsUrl = getHlsUrl(post.hls_media);
            const videoUrl = hlsUrl ? buildStorageUrl(hlsUrl) : (post.source_media ? buildStorageUrl(post.source_media) : null);
            // Use original HLS for adaptive streaming
            const finalVideoUrl = videoUrl || '';
            // Store source_media URL for downloading
            const sourceMediaUrl = post.source_media ? convertGsUrlToHttps(buildStorageUrl(post.source_media)) : undefined;
            
            return {
              id: (post.id ?? 0).toString(),
              userId: (post.user_id ?? 0).toString(),
              videoUrl: finalVideoUrl, // HLS manifest
              hlsUrl: videoUrl || undefined, // HLS URL
              mp4Url: videoUrl || undefined, // HLS URL (backward compat)
              sourceMediaUrl: sourceMediaUrl, // Original MP4 for downloading
              dashUrl: undefined, // No longer using DASH
              username: `@${post.user_info.user_name}`,
              user_name: post.user_info.user_name, // Store without @ for comparison
              caption: post.description || '',
              likes: formatNumber(post.likes),
              comments: formatNumber(post.comments),
              saves: formatNumber(post.saves),
              votes: formatNumber(post.votes),
              music: post.category_info.name || '',
              profilePicture: post.user_info.profile_picture ? buildStorageUrl(post.user_info.profile_picture) : undefined,
              liked: post.liked || false,
              saved: post.saved || false,
              voted: post.voted || false,
              followed: post.followed || false,
              countryFlag: getCountryFlag(post.user_info.country),
              categoryName: post.category_info.name,
              categoryId: post.category_info.id,
              type: 'post' as const,
              thumbnail: post.thumbnail ? buildStorageUrl(post.thumbnail) : undefined,
            };
          } else {
            // Handle ad
            const ad = item.data as Ad;
            const hlsUrl = getHlsUrl(ad.hls_media);
            const videoUrl = hlsUrl ? buildStorageUrl(hlsUrl) : (ad.source_media ? buildStorageUrl(ad.source_media) : null);
            const finalVideoUrl = videoUrl || '';
            
            return {
              id: (ad.id ?? 0).toString(),
              userId: (ad.user_id ?? 0).toString(),
              videoUrl: finalVideoUrl,
              hlsUrl: videoUrl || undefined,
              mp4Url: videoUrl || undefined,
              username: `@${ad.user_info.user_name}`,
              user_name: ad.user_info.user_name,
              caption: ad.description || '',
              likes: '0',
              comments: '0',
              saves: '0',
              votes: '0',
              music: '',
              profilePicture: ad.user_info.profile_picture ? buildStorageUrl(ad.user_info.profile_picture) : undefined,
              liked: false,
              saved: false,
              voted: false,
              followed: false,
              countryFlag: getCountryFlag(ad.user_info.country),
              categoryName: undefined,
              categoryId: undefined,
              type: 'ad' as const,
              link: ad.link,
              thumbnail: ad.thumbnail ? buildStorageUrl(ad.thumbnail) : undefined,
            };
          }
        })
          : (data as OpenPostsResponse).data.map((post) => {
              // Map open endpoint posts (direct post objects, no type/data wrapper)
              const hlsUrl = getHlsUrl(post.hls_media);
              const videoUrl = hlsUrl ? buildStorageUrl(hlsUrl) : (post.source_media ? buildStorageUrl(post.source_media) : null);
              const finalVideoUrl = videoUrl || '';
              const sourceMediaUrl = post.source_media ? convertGsUrlToHttps(buildStorageUrl(post.source_media)) : undefined;
              
              return {
                id: (post.id ?? 0).toString(),
                userId: (post.user_id ?? 0).toString(),
                videoUrl: finalVideoUrl,
                hlsUrl: videoUrl || undefined,
                mp4Url: videoUrl || undefined,
                sourceMediaUrl: sourceMediaUrl,
                dashUrl: undefined,
                username: `@${post.user_info.user_name}`,
                user_name: post.user_info.user_name,
                caption: post.description || '',
                likes: formatNumber(post.likes),
                comments: formatNumber(post.comments),
                saves: formatNumber(post.saves),
                votes: formatNumber(post.votes),
                music: post.category_info.name || '',
                profilePicture: post.user_info.profile_picture ? buildStorageUrl(post.user_info.profile_picture) : undefined,
                liked: post.liked || false,
                saved: post.saved || false,
                voted: post.voted || false,
                followed: post.followed || false,
                countryFlag: getCountryFlag(post.user_info.country),
                categoryName: post.category_info.name,
                categoryId: post.category_info.id,
                type: 'post' as const,
                thumbnail: post.thumbnail ? buildStorageUrl(post.thumbnail) : undefined,
              };
            });

        if (append) {
          setVideoData(prev => [...prev, ...mappedVideos]);
        } else {
          setVideoData(mappedVideos);
        }

        // Update offset and check if there are more posts
        // Offset increments by 4 (limit) for next page
        const newOffset = offset + 4;
        setPostsOffset(newOffset);
        postsOffsetRef.current = newOffset; // Update ref immediately
        setHasMorePosts(mappedVideos.length === 4);
        console.log('📊 Updated offset:', newOffset, 'Has more:', mappedVideos.length === 4);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setIsLoadingVideos(false);
      setIsLoadingMore(false);
    }
  };

  
  // Calculate nav bar height once at parent level for consistency
  // Include system navigation bar for both iOS and Android
  const navBarHeight = Platform.OS === 'ios' ? 40 + insets.bottom : 20 + insets.bottom;

  // Monitor network state for smart bitrate selection
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const networkType = state.type === 'wifi' ? 'wifi' :
                         state.type === 'cellular' ? 'cellular' :
                         state.type === 'ethernet' ? 'ethernet' :
                         state.type === 'none' ? 'none' : 'unknown';
      
      // Determine network speed based on connection type and details
      let speed: 'slow' | 'medium' | 'fast' = 'medium';
      if (networkType === 'wifi' || networkType === 'ethernet') {
        speed = 'fast';
      } else if (networkType === 'cellular') {
        // Check cellular generation if available
        const cellularGeneration = (state.details as any)?.cellularGeneration;
        if (cellularGeneration === '5g' || cellularGeneration === '4g') {
          speed = 'fast';
        } else if (cellularGeneration === '3g') {
          speed = 'medium';
        } else {
          speed = 'slow';
        }
      } else if (networkType === 'none') {
        speed = 'slow';
      }
      
      setNetworkInfo({
        type: networkType,
        isConnected: state.isConnected ?? false,
        isInternetReachable: state.isInternetReachable,
        speed,
      });
      
      console.log('🌐 Network state:', { type: networkType, isConnected: state.isConnected, speed });
    });

    // Get initial network state
    NetInfo.fetch().then((state: NetInfoState) => {
      const networkType = state.type === 'wifi' ? 'wifi' :
                         state.type === 'cellular' ? 'cellular' :
                         state.type === 'ethernet' ? 'ethernet' :
                         state.type === 'none' ? 'none' : 'unknown';
      
      let speed: 'slow' | 'medium' | 'fast' = 'medium';
      if (networkType === 'wifi' || networkType === 'ethernet') {
        speed = 'fast';
      } else if (networkType === 'cellular') {
        const cellularGeneration = (state.details as any)?.cellularGeneration;
        if (cellularGeneration === '5g' || cellularGeneration === '4g') {
          speed = 'fast';
        } else if (cellularGeneration === '3g') {
          speed = 'medium';
        } else {
          speed = 'slow';
        }
      }
      
      setNetworkInfo({
        type: networkType,
        isConnected: state.isConnected ?? false,
        isInternetReachable: state.isInternetReachable,
        speed,
      });
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // No caching - all videos play directly from HLS

  // Memory cache management (LRU eviction)
  // No memory cache - play directly from HLS

  // Manage sliding window cache: 2 videos behind, current, 2 videos ahead
  // useEffect(() => {
  //   if (videoData.length === 0) return;

  //   const CACHE_WINDOW_BEHIND = 2;
  //   const CACHE_WINDOW_AHEAD = 2;
  //   const currentIndex = currentVideoIndex;
    
  //   // Calculate the range of videos to keep cached
  //   const minIndex = Math.max(0, currentIndex - CACHE_WINDOW_BEHIND);
  //   const maxIndex = Math.min(videoData.length - 1, currentIndex + CACHE_WINDOW_AHEAD);
    
  //   // Get all video IDs that should be cached
  //   const videosToCache = new Set<string>();
  //   for (let i = minIndex; i <= maxIndex; i++) {
  //     videosToCache.add(videoData[i].id);
  //   }
    
  //   // Clean up videos outside the cache window
  //   const cleanupCache = async () => {
  //     const allCachedIds = new Set([
  //       ...Object.keys(cachedVideos),
  //       ...Object.keys(preloadedVideos)
  //     ]);
      
  //     for (const videoId of allCachedIds) {
  //       if (!videosToCache.has(videoId)) {
  //         // Remove from state
  //         setCachedVideos(prev => {
  //           const newCache = { ...prev };
  //           delete newCache[videoId];
  //           return newCache;
  //         });
  //         setPreloadedVideos(prev => {
  //           const newPreload = { ...prev };
  //           delete newPreload[videoId];
  //           return newPreload;
  //         });
          
  //         // Delete file from cache
  //         try {
  //           const fileName = `${videoId}.mp4`;
  //           const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
  //           const fileInfo = await FileSystem.getInfoAsync(fileUri);
  //           if (fileInfo.exists) {
  //             await FileSystem.deleteAsync(fileUri, { idempotent: true });
  //           }
            
  //           // Also clean up HLS manifest cache if exists
  //           const manifestUri = `${FileSystem.cacheDirectory}${videoId}.m3u8`;
  //           const manifestInfo = await FileSystem.getInfoAsync(manifestUri);
  //           if (manifestInfo.exists) {
  //             await FileSystem.deleteAsync(manifestUri, { idempotent: true });
  //           }
            
  //           // Clean up HLS segment files (files starting with hls_${videoId}_)
  //           try {
  //             const cacheDir = FileSystem.cacheDirectory;
  //             if (cacheDir) {
  //               const files = await FileSystem.readDirectoryAsync(cacheDir);
  //               for (const file of files) {
  //                 if (file.startsWith(`hls_${videoId}_`)) {
  //                   await FileSystem.deleteAsync(`${cacheDir}${file}`, { idempotent: true });
  //                 }
  //               }
  //             }
  //           } catch (segmentError) {
  //             // Ignore errors when cleaning segments
  //             console.log(`Error cleaning HLS segments for ${videoId}:`, segmentError);
  //           }
  //         } catch (error) {
  //           console.error(`Error cleaning up cache for video ${videoId}:`, error);
  //         }
  //       }
  //     }
  //   };
    
  //   cleanupCache();
    
  //   // Preload videos in the cache window that aren't already cached
  //   // TikTok-style: Cache MP4 for better quality and offline playback
  //   for (let i = minIndex; i <= maxIndex; i++) {
  //     const video = videoData[i];
  //     if (!video) continue; // Skip if video is missing
      
  //     const isAlreadyPreloading = preloadingRef.current.has(video.id);
  //     const isAlreadyCached = cachedVideos[video.id] || preloadedVideos[video.id];
      
  //     // TikTok-style: Always cache MP4 if available (better quality, works offline)
  //     // HLS is used for immediate playback, MP4 is cached in background
  //     if (video.mp4Url && !isAlreadyPreloading && !isAlreadyCached) {
  //       preloadingRef.current.add(video.id);
  //       preloadVideo(video);
  //     } else if (video.hlsUrl && !isAlreadyCached && !isAlreadyPreloading) {
  //       // Also cache HLS manifest for faster HLS playback
  //       preloadingRef.current.add(video.id);
  //       preloadHlsManifest(video);
  //     }
  //   }
  // }, [currentVideoIndex, videoData, cachedVideos, preloadedVideos]);
  // No caching - all videos play directly from HLS

  // No caching - all videos play directly from HLS
  // const preloadVideo = async (video: VideoItem) => {
  //   try {
  //     // TikTok-style: Cache MP4 (not HLS) for better quality and offline playback
  //     if (!video.mp4Url || !video.mp4Url.trim()) {
  //       preloadingRef.current.delete(video.id);
  //       return;
  //     }

  //     const fileName = `${video.id}.mp4`;
  //     const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
      
  //     const fileInfo = await FileSystem.getInfoAsync(fileUri);
  //     if (fileInfo.exists) {
  //       setPreloadedVideos(prev => ({ ...prev, [video.id]: fileUri }));
  //       setCachedVideos(prev => ({ ...prev, [video.id]: fileUri }));
  //       preloadingRef.current.delete(video.id);
  //       return;
  //     }

  //     // Convert gs:// URLs to HTTPS for downloading
  //     const mp4Url = convertGsUrlToHttps(video.mp4Url);
      
  //     // Validate URL before downloading
  //     if (!mp4Url || !mp4Url.startsWith('http')) {
  //       preloadingRef.current.delete(video.id);
  //       return;
  //     }

  //     const downloadResumable = FileSystem.createDownloadResumable(
  //       mp4Url,
  //       fileUri,
  //       {},
  //       (progress) => {
  //         const percent = progress.totalBytesWritten / progress.totalBytesExpectedToWrite;
  //         setDownloadProgress(prev => {
  //           const prevPercent = prev[video.id];
  //           if (!prevPercent || Math.abs(prevPercent - percent) > 0.05) {
  //             return { ...prev, [video.id]: percent };
  //           }
  //           return prev;
  //         });
  //       }
  //     );

  //     const result = await downloadResumable.downloadAsync();
  //     if (result) {
  //       setPreloadedVideos(prev => ({ ...prev, [video.id]: result.uri }));
  //       setCachedVideos(prev => ({ ...prev, [video.id]: result.uri }));
  //       setDownloadProgress(prev => {
  //         const newProgress = { ...prev };
  //         delete newProgress[video.id];
  //         return newProgress;
  //       });
  //     }
  //     preloadingRef.current.delete(video.id);
  //   } catch (error: any) {
  //     // Only log errors that aren't network/404 errors (expected when videos aren't loaded yet)
  //     if (error?.message && !error.message.includes('404') && !error.message.includes('Network')) {
  //       console.error(`Error preloading video ${video.id}:`, error);
  //     }
  //     preloadingRef.current.delete(video.id);
  //   }
  // };

  // Preload HLS manifest and initial segments
  // const preloadHlsManifest = async (video: VideoItem) => {
  //   try {
  //     // Validate video URL - use hlsUrl if available
  //     const hlsVideoUrl = video.hlsUrl || video.videoUrl;
  //     if (!hlsVideoUrl || !hlsVideoUrl.trim()) {
  //       preloadingRef.current.delete(video.id);
  //       return;
  //     }

  //     const manifestFileName = `${video.id}.m3u8`;
  //     const manifestUri = `${FileSystem.cacheDirectory}${manifestFileName}`;
      
  //     // Check if manifest is already cached
  //     const manifestInfo = await FileSystem.getInfoAsync(manifestUri);
  //     if (manifestInfo.exists) {
  //       // Mark as cached with LOCAL manifest path
  //       setPreloadedVideos(prev => ({ ...prev, [video.id]: manifestUri }));
  //       setCachedVideos(prev => ({ ...prev, [video.id]: manifestUri }));
  //       preloadingRef.current.delete(video.id);
  //       return;
  //     }

  //     // Convert gs:// URLs to HTTPS
  //     const hlsUrl = convertGsUrlToHttps(hlsVideoUrl);
      
  //     // Validate URL before fetching
  //     if (!hlsUrl || !hlsUrl.startsWith('http')) {
  //       preloadingRef.current.delete(video.id);
  //       return;
  //     }
      
  //     // Download the manifest file
  //     const manifestResponse = await fetch(hlsUrl);
  //     if (!manifestResponse.ok) {
  //       // Handle 404 gracefully - video might not be available yet
  //       if (manifestResponse.status === 404) {
  //         // Silently skip - video doesn't exist or isn't ready yet
  //         preloadingRef.current.delete(video.id);
  //         return;
  //       }
  //       throw new Error(`Failed to fetch HLS manifest: ${manifestResponse.status}`);
  //     }
      
  //     const manifestContent = await manifestResponse.text();
      
  //     // Save manifest to cache
  //     await FileSystem.writeAsStringAsync(manifestUri, manifestContent);
      
  //     // Parse manifest to find segment URLs
  //     const segmentUrls: string[] = [];
  //     const lines = manifestContent.split('\n');
  //     const baseUrl = hlsUrl.substring(0, hlsUrl.lastIndexOf('/') + 1);
      
  //     for (let i = 0; i < lines.length; i++) {
  //       const line = lines[i].trim();
  //       // Look for segment files (not starting with # and ending with .ts or .m4s)
  //       if (line && !line.startsWith('#') && (line.endsWith('.ts') || line.endsWith('.m4s'))) {
  //         // Resolve relative URLs
  //         const segmentUrl = line.startsWith('http') ? line : `${baseUrl}${line}`;
  //         segmentUrls.push(segmentUrl);
  //       }
  //     }
      
  //     // Prefetch first 15 segments (larger initial buffer) for smooth playback start
  //     // This prevents the small pause at the beginning by having more content ready
  //     const segmentsToPrefetch = segmentUrls;
      
  //     // Download segments in parallel for faster caching
  //     const downloadPromises = segmentsToPrefetch.map(async (segmentUrl, index) => {
  //       try {
  //         const segmentFileName = segmentUrl.substring(segmentUrl.lastIndexOf('/') + 1);
  //         const segmentUri = `${FileSystem.cacheDirectory}hls_${video.id}_${segmentFileName}`;
          
  //         // Check if segment already cached
  //         const segmentInfo = await FileSystem.getInfoAsync(segmentUri);
  //         if (!segmentInfo.exists) {
  //           // Download segment - prioritize first few segments
  //           await FileSystem.createDownloadResumable(segmentUrl, segmentUri).downloadAsync();
            
  //           // Update progress
  //           const progress = (index + 1) / segmentsToPrefetch.length;
  //           setDownloadProgress(prev => {
  //             const prevPercent = prev[`hls_${video.id}`];
  //             if (!prevPercent || Math.abs(prevPercent - progress) > 0.05) {
  //               return { ...prev, [`hls_${video.id}`]: progress };
  //             }
  //             return prev;
  //           });
  //         }
  //       } catch (error) {
  //         // Continue with other segments even if one fails
  //         // Don't log errors for background downloads to reduce noise
  //       }
  //     });
      
  //     // Wait for ALL segments to complete
  //     await Promise.all(downloadPromises);
      
  //     // Clear progress indicator
  //     setDownloadProgress(prev => {
  //       const newProgress = { ...prev };
  //       delete newProgress[`hls_${video.id}`];
  //       return newProgress;
  //     });
      
  //     // Mark as cached with LOCAL manifest path
  //     setPreloadedVideos(prev => ({ ...prev, [video.id]: manifestUri }));
  //     setCachedVideos(prev => ({ ...prev, [video.id]: manifestUri }));
  //     preloadingRef.current.delete(video.id);
  //   } catch (error: any) {
  //     // Only log errors that aren't 404s (expected when videos aren't loaded yet)
  //     if (error?.message && !error.message.includes('404')) {
  //       console.error(`Error preloading HLS manifest for video ${video.id}:`, error);
  //     }
  //     // Clear progress on error
  //     setDownloadProgress(prev => {
  //       const newProgress = { ...prev };
  //       delete newProgress[`hls_${video.id}`];
  //       return newProgress;
  //     });
  //     // Still mark as attempted so we don't retry immediately
  //     preloadingRef.current.delete(video.id);
  //   }
  // };


  // No caching functions - all videos play directly from HLS
  const downloadVideo = async (video: VideoItem) => {
    try {
      const fileName = `${video.id}_downloaded.mp4`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      // Convert gs:// URLs to HTTPS for downloading
      const videoUrl = convertGsUrlToHttps(video.videoUrl);
      
      const downloadResumable = FileSystem.createDownloadResumable(
        videoUrl,
        fileUri
      );

      const result = await downloadResumable.downloadAsync();
      if (result) {
        alert('Video downloaded successfully!');
      }
    } catch (error) {
      alert('Download failed');
    }
  };

  const VideoItem = ({ item, index, navBarHeight, onVideoUpdate, onAdComplete, isAdWatched }: { 
    item: VideoItem, 
    index: number, 
    navBarHeight: number,
    onVideoUpdate?: (videoId: string, updates: Partial<VideoItem>) => void,
    onAdComplete?: (adId: string) => void,
    isAdWatched?: boolean,
  }) => {
    const router = useRouter();
    const { setActionHandlers } = useVideo();
    const [isPlaying, setIsPlaying] = useState(false);
    const [isBuffering, setIsBuffering] = useState(false);
    const [showSeekBar, setShowSeekBar] = useState(false);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
    const [isLiked, setIsLiked] = useState(item.liked || false);
    const [likesCount, setLikesCount] = useState(item.likes);
    const [isVoted, setIsVoted] = useState(item.voted || false);
    const [votesCount, setVotesCount] = useState(item.votes);
    const [isBookmarked, setIsBookmarked] = useState(item.saved || false);
    const [savesCount, setSavesCount] = useState(item.saves);

    // Sync isVoted state when item.id changes (new video), not when item.voted changes
    // This prevents resetting state during API calls
    useEffect(() => {
      setIsVoted(item.voted || false);
    }, [item.id]);
    const [showCommentModal, setShowCommentModal] = useState(false);
    const [showShareModal, setShowShareModal] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [comments, setComments] = useState<Comment[]>([]);
    const [isLoadingComments, setIsLoadingComments] = useState(false);
    const [commentsOffset, setCommentsOffset] = useState(0);
    const [hasMoreComments, setHasMoreComments] = useState(true);
    const [isPostingComment, setIsPostingComment] = useState(false);
    const [currentUserUsername, setCurrentUserUsername] = useState<string | null>(null);
    const [currentUserProfilePicture, setCurrentUserProfilePicture] = useState<string | null>(null);
    const [expandedReplies, setExpandedReplies] = useState<Set<number>>(new Set());
    const [commentReplies, setCommentReplies] = useState<{ [key: number]: Comment[] }>({});
    const [loadingReplies, setLoadingReplies] = useState<{ [key: number]: boolean }>({});
    const [replyingToCommentId, setReplyingToCommentId] = useState<number | null>(null);
    const [isUserLoggedIn, setIsUserLoggedIn] = useState(false);
    const commentsLimit = 10;
    const [videoAspectRatio, setVideoAspectRatio] = useState<number | null>(null);
    const hideSeekBarTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const playerRef = useRef<any>(null);
    const hasInitiatedPlayRef = useRef(false);
    const isManuallyPausedRef = useRef(false);
    const touchStartX = useRef<number | null>(null);
    const touchStartY = useRef<number | null>(null);
    const lastVideoIdRef = useRef<string | null>(null);
    const watchedVideosRef = useRef<Set<string>>(new Set()); // Track which videos have been marked as watched
    // Use HLS manifest for adaptive streaming
    const hlsUrl = (item.hlsUrl || item.mp4Url || item.videoUrl) ? convertGsUrlToHttps((item.hlsUrl || item.mp4Url || item.videoUrl)!) : null;
    
    // Determine if this is the current video
    const isCurrentVideo = index === currentVideoIndex && isFocused;
    
    // Always use HLS directly - no caching, no MP4 conversion
    const getInitialSource = (): string => {
      // Always use HLS URL directly
      const hlsUrl = item.hlsUrl || item.mp4Url || item.videoUrl;
      if (hlsUrl) {
        return convertGsUrlToHttps(hlsUrl);
      }
      return '';
    };
    
    const videoSource = useRef<string | null>(getInitialSource());
    const [videoSourceState, setVideoSourceState] = useState<string | null>(getInitialSource());
    const [offlineManifestUri, setOfflineManifestUri] = useState<string | null>(null);
    const lastSetSourceRef = useRef<string | null>(null); // Track last set source to prevent infinite loops

// Initialize source - Always use HLS directly, no caching
useEffect(() => {
  const initializeVideoSource = () => {
    // Always use HLS URL directly - no caching, no MP4 conversion
    const hlsUrl = item.hlsUrl || item.mp4Url || item.videoUrl;
    if (hlsUrl) {
      const liveHlsUrl = convertGsUrlToHttps(hlsUrl);
      if (lastSetSourceRef.current !== liveHlsUrl) {
        videoSource.current = liveHlsUrl;
        lastSetSourceRef.current = liveHlsUrl;
        setVideoSourceState(liveHlsUrl);
        console.log(`🎥 Video ${index} using HLS directly:`, liveHlsUrl);
      }
    } else {
      if (lastSetSourceRef.current !== null) {
        videoSource.current = null;
        lastSetSourceRef.current = null;
        setVideoSourceState(null);
      }
    }
  };
  
  initializeVideoSource();
}, [item.id, item.hlsUrl, item.mp4Url, item.videoUrl, index]);
    
    // Reset everything when video changes
    useEffect(() => {
      if (lastVideoIdRef.current !== item.id) {
        lastVideoIdRef.current = item.id;
        hasInitiatedPlayRef.current = false;
        isManuallyPausedRef.current = false;
        setIsPlaying(false);
        setIsBuffering(true); // Start with buffering state when video changes
      }
    }, [item.id, index]);

    // Mark video as watched when it starts playing
    const markVideoAsWatched = async (postId: string) => {
      try {
        // Check if already marked as watched
        if (watchedVideosRef.current.has(postId)) {
          return;
        }

        // Check if user is logged in
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          return; // Only mark as watched for logged-in users
        }

        // Mark as watched immediately to prevent duplicate calls
        watchedVideosRef.current.add(postId);

        const response = await fetchWithAuth(buildApiUrl('api/activites/watch/'), {
          method: 'POST',
          headers: {
            'accept': 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            post_id: parseInt(postId),
          }),
        });

        if (response.ok) {
          // 200 status - successfully marked as watched
          console.log(`✅ Video ${postId} marked as watched`);
        } else if (response.status === 500) {
          // 500 status - video already marked as watched, handle gracefully
          console.log(`ℹ️ Video ${postId} already marked as watched (500)`);
        } else {
          // Other error - remove from set so it can be retried if needed
          watchedVideosRef.current.delete(postId);
          console.log(`⚠️ Failed to mark video ${postId} as watched: ${response.status}`);
        }
      } catch (error) {
        // On error, remove from set so it can be retried
        watchedVideosRef.current.delete(postId);
        console.error(`❌ Error marking video ${postId} as watched:`, error);
      }
    };
    
    
    // Memoize the player config callback
    const playerConfigCallback = useMemo(() => {
      return (player: any) => {
        // Disable loop for ads so they can complete
        player.loop = item.type !== 'ad';
        player.muted = false;
      };
    }, [item.type]);
    
    // Create player with source from state
    // Using state ensures player recreates when source changes (cache vs live)
    // Only create player if we have a valid source URL
    const playerSource = videoSourceState && videoSourceState.trim() ? videoSourceState : (hlsUrl || item.videoUrl || '');
    // Only create player if we have a valid non-empty source
    const player = useVideoPlayer(playerSource && playerSource.trim() ? playerSource : '', playerConfigCallback);
    
    // Log video URL when player is created
    useEffect(() => {
      if (player && videoSource.current) {
        console.log('🎥 Video player created with URL:', videoSource.current);
      }
    }, [player, videoSource.current]);
    
    // Update player ref and check initial status
    useEffect(() => {
      // Only update ref if player is valid
      if (player && typeof player.play === 'function' && typeof player.pause === 'function') {
        playerRef.current = player;
        
        // Check initial player status for buffering state
        try {
          const playerStatus = player.status;
          if (playerStatus === 'readyToPlay') {
            setIsBuffering(false);
          } else if (playerStatus === 'loading' || playerStatus === 'idle') {
            setIsBuffering(true);
          }
        } catch (error) {
          // Player might not have status yet, default to buffering
          setIsBuffering(true);
        }
      } else {
        playerRef.current = null;
        setIsBuffering(true);
      }
    }, [player]);

    // Register player in global map - NO CACHING, play directly from HLS
    useEffect(() => {
      if (player) {
        allPlayersRef.current.set(index, player);
        
        return () => {
          allPlayersRef.current.delete(index);
        };
      }
    }, [player, index]);
    
    // Get video dimensions
    useEffect(() => {
      if (!player || typeof player.addListener !== 'function' || !videoSource) return;

      const checkDimensions = () => {
        try {
          const currentPlayer = playerRef.current;
          if (!currentPlayer) {
            setVideoAspectRatio(9 / 16);
            return;
          }
          
          const naturalSize = (currentPlayer as any).naturalSize;
          if (naturalSize && naturalSize.width && naturalSize.height) {
            const aspectRatio = naturalSize.width / naturalSize.height;
            setVideoAspectRatio(aspectRatio);
            return;
          }

          const currentItem = (currentPlayer as any).currentItem;
          if (currentItem && currentItem.naturalSize) {
            const aspectRatio = currentItem.naturalSize.width / currentItem.naturalSize.height;
            setVideoAspectRatio(aspectRatio);
            return;
          }

          const playerAny = currentPlayer as any;
          if (playerAny.width && playerAny.height) {
            const aspectRatio = playerAny.width / playerAny.height;
            setVideoAspectRatio(aspectRatio);
            return;
          }

          const playerInternal = playerAny._nativeRef || playerAny.nativeRef || playerAny._player;
          if (playerInternal) {
            const size = playerInternal.naturalSize || playerInternal.videoSize || playerInternal.size;
            if (size && size.width && size.height) {
              const aspectRatio = size.width / size.height;
              setVideoAspectRatio(aspectRatio);
              return;
            }
          }

          setVideoAspectRatio(9 / 16);
        } catch (error) {
          setVideoAspectRatio(9 / 16);
        }
      };

      let playerStatus: string | undefined;
      try {
        playerStatus = player.status;
      } catch (error) {
        // Player might be released, skip
        return;
      }

      if (playerStatus === 'readyToPlay') {
        setTimeout(checkDimensions, 1000);
      }

      let subscription: any = null;
      try {
        subscription = player.addListener('statusChange', (status: any) => {
          if (status.status === 'readyToPlay') {
            setTimeout(checkDimensions, 1000);
          }
        });
      } catch (error) {
        // Player might be released, can't add listener
        return;
      }

      return () => {
        try {
          if (subscription && typeof subscription.remove === 'function') {
            subscription.remove();
          }
        } catch (error) {
          // Subscription already removed or player released
        }
      };
    }, [player]);
    
    // BULLETPROOF play/pause handler - Always works, no conditions that can fail
    useEffect(() => {
      if (!player || typeof player.play !== 'function' || typeof player.pause !== 'function') {
        return;
      }
      
      const isActive = index === currentVideoIndex && isFocused;
      
      if (isActive && !isManuallyPausedRef.current) {
        // BULLETPROOF: Always try to play immediately, then set up listener as backup
        // This ensures playback happens whether player is ready now or later
        
        // Try to play immediately if player is ready
        // Validate player.status access
        let playerStatus: string | undefined;
        try {
          playerStatus = player.status;
        } catch (error) {
          // Player might be released, skip immediate play
          return;
        }
        
        if (playerStatus === 'readyToPlay' && !hasInitiatedPlayRef.current) {
          try {
            player.muted = false;
            player.play();
            setIsPlaying(true);
            setIsBuffering(false);
            hasInitiatedPlayRef.current = true;
            console.log('🎥 Video playing (immediate) - URL:', videoSourceState || hlsUrl || item.videoUrl);
            // Mark video as watched when it starts playing
            markVideoAsWatched(item.id);
          } catch (error) {
            console.log('⚠️ Error playing video:', error);
            hasInitiatedPlayRef.current = false; // Reset so listener can try again
          }
        } else if (playerStatus === 'loading' || playerStatus === 'idle') {
          setIsBuffering(true);
        } else if (playerStatus === 'readyToPlay') {
          setIsBuffering(false);
        }
        
        // ALWAYS set up listener - this catches when player becomes ready
        // CRITICAL: Only add listener if we haven't already initiated play to prevent accumulation
        if (!hasInitiatedPlayRef.current) {
          let subscription: any = null;
          try {
            subscription = player.addListener('statusChange', (status: any) => {
              // Check current state directly (not closure state) to ensure accuracy
              const stillActive = index === currentVideoIndex && isFocused;
              
              // Validate player is still valid before using it
              const currentPlayer = playerRef.current;
              if (!currentPlayer || typeof currentPlayer.play !== 'function') {
                return;
              }
              
              // Track buffering state
              const playerStatus = status.status;
              if (playerStatus === 'readyToPlay') {
                setIsBuffering(false);
              } else if (playerStatus === 'loading' || playerStatus === 'idle') {
                setIsBuffering(true);
              }
              
              if (status.status === 'readyToPlay' && 
                  stillActive && 
                  !isManuallyPausedRef.current && 
                  !hasInitiatedPlayRef.current) {
                try {
                  currentPlayer.muted = false;
                  currentPlayer.play();
                  setIsPlaying(true);
                  setIsBuffering(false);
                  hasInitiatedPlayRef.current = true;
                  console.log('🎥 Video playing (statusChange) - URL:', videoSourceState || hlsUrl || item.videoUrl);
                  // Mark video as watched when it starts playing
                  markVideoAsWatched(item.id);
                  // Remove listener after successful play to prevent accumulation
                  if (subscription) {
                    subscription.remove();
                  }
                } catch (error) {
                  console.log('⚠️ Error playing video:', error);
                  hasInitiatedPlayRef.current = false; // Reset on error
                }
              }
            });
          } catch (error) {
            // Player might be released, can't add listener
            console.log('⚠️ Error adding listener:', error);
          }
          
          return () => {
            try {
              if (subscription && typeof subscription.remove === 'function') {
                subscription.remove();
              }
            } catch (error) {
              // Subscription already removed or player released
            }
          };
        }
      } else if (!isActive && isPlaying) {
        // Video should be paused
        try {
          const currentPlayer = playerRef.current;
          if (currentPlayer && typeof currentPlayer.pause === 'function') {
            currentPlayer.pause();
            currentPlayer.muted = true;
            setIsPlaying(false);
            hasInitiatedPlayRef.current = false;
          }
        } catch (error) {
          // Ignore - player might be released
        }
      }
    }, [player, index, currentVideoIndex, isFocused, videoSourceState, hlsUrl, item.videoUrl]);

    // Track video completion for ads
    const adWatchedRef = useRef(false); // Track if this ad has been marked as watched
    const totalPlayTimeRef = useRef(0); // Track total time played (to handle looping)
    const lastPlayTimeRef = useRef(0); // Track last play time to detect loops
    const startTimeRef = useRef<number | null>(null); // Track when ad started playing
    
    useEffect(() => {
      if (item.type === 'ad' && player && isCurrentVideo && onAdComplete && !adWatchedRef.current) {
        // Mark start time when ad becomes active
        if (startTimeRef.current === null) {
          startTimeRef.current = Date.now();
        }
        
        const interval = setInterval(() => {
          try {
            const currentPlayer = playerRef.current;
            if (currentPlayer && currentPlayer.duration && currentPlayer.currentTime !== undefined) {
              const currentTime = currentPlayer.currentTime;
              const videoDuration = currentPlayer.duration;
              
              // Detect if video looped (currentTime went backwards significantly)
              if (currentTime < lastPlayTimeRef.current - 1) {
                // Video looped, add the previous duration to total
                totalPlayTimeRef.current += lastPlayTimeRef.current;
              }
              lastPlayTimeRef.current = currentTime;
              
              // Check if we've watched the full duration
              // Method 1: Reached end of video (if loop is disabled)
              // Method 2: Total play time >= duration (handles looping)
              const totalWatched = totalPlayTimeRef.current + currentTime;
              const hasReachedEnd = currentTime >= videoDuration - 1 && videoDuration > 0;
              const hasWatchedFullDuration = totalWatched >= videoDuration && videoDuration > 0;
              
              if (hasReachedEnd || hasWatchedFullDuration) {
                if (!adWatchedRef.current) {
                  adWatchedRef.current = true;
                  console.log('✅ Ad completed:', item.id, 'Duration:', videoDuration, 'CurrentTime:', currentTime, 'TotalWatched:', totalWatched);
                  onAdComplete(item.id);
                }
                clearInterval(interval);
              }
            }
          } catch (error) {
            // Player might be released, ignore
            console.log('⚠️ Error checking ad completion:', error);
          }
        }, 200); // Check every 200ms for better reliability

        return () => clearInterval(interval);
      }
    }, [item.type, item.id, player, isCurrentVideo, onAdComplete]);
    
    // Reset ad watched ref and play time when video changes
    useEffect(() => {
      if (lastVideoIdRef.current !== item.id) {
        adWatchedRef.current = false;
        totalPlayTimeRef.current = 0;
        lastPlayTimeRef.current = 0;
        startTimeRef.current = null;
      }
    }, [item.id]);

    const togglePlayPause = () => {
      try {
        const currentPlayer = playerRef.current;
        if (!currentPlayer || typeof currentPlayer.play !== 'function' || typeof currentPlayer.pause !== 'function') {
          return;
        }
        
        // On Android, check player state directly for more reliable behavior
        // But validate player is still valid before accessing properties
        let currentlyPlaying: boolean;
        try {
          currentlyPlaying = Platform.OS === 'android' 
            ? (currentPlayer.playing || false)
            : isPlaying;
        } catch (error) {
          // Player might be released, use state instead
          currentlyPlaying = isPlaying;
        }
        
        if (currentlyPlaying) {
          try {
            currentPlayer.pause();
            currentPlayer.muted = true;
            setTimeout(() => {
              try {
                const playerInTimeout = playerRef.current;
                if (playerInTimeout && 
                    typeof playerInTimeout.pause === 'function' && 
                    typeof playerInTimeout.playing !== 'undefined') {
                  // Check if player is still valid before accessing playing property
                  if (!playerInTimeout.playing) {
                    playerInTimeout.muted = false;
                  }
                }
              } catch (error) {
                // Player was released, ignore
              }
            }, 200);
          } catch (error) {
            // Player might be released, ignore
          }
          setIsPlaying(false);
          isManuallyPausedRef.current = true;
          hasInitiatedPlayRef.current = false;
        } else {
          try {
            currentPlayer.muted = false;
            currentPlayer.play();
            setIsPlaying(true);
            isManuallyPausedRef.current = false;
            hasInitiatedPlayRef.current = true;
          } catch (error) {
            // Player might be released, ignore
          }
        }
      } catch (error) {
        console.error('[HOME] Toggle play/pause error:', error);
      }
    };

    const handleSeek = (value: number) => {
      try {
        const currentPlayer = playerRef.current;
        if (currentPlayer) {
          currentPlayer.currentTime = value / 1000;
        }
      } catch (error) {
        // Seek error
      }
    };

    const formatTime = (millis: number) => {
      const totalSeconds = Math.floor(millis / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const handleLongPress = () => {
      downloadVideo(item);
    };

    const handleProfilePress = () => {
      router.push({
        pathname: '/user-profile',
        params: { userId: item.userId, username: item.username }
      });
    };

    const handleTouchStart = (e: GestureResponderEvent) => {
      touchStartX.current = e.nativeEvent.pageX;
      touchStartY.current = e.nativeEvent.pageY;
    };

    const handleLike = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          return;
        }

        const newLikedState = !isLiked;
        setIsLiked(newLikedState);

        if (newLikedState) {
          const response = await fetchWithAuth(buildApiUrl('api/activites/likes/'), {
            method: 'POST',
            headers: {
              'accept': 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              post_id: parseInt(item.id),
            }),
          });

          if (response.ok) {
            const responseData = await response.json();
            // New response format: { status: "created", data: { likes, saves, votes } }
            if (responseData.data) {
              // Update all counts from the response
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
            } else if (responseData.likes !== undefined) {
              // Fallback for old response format
              setLikesCount(formatNumber(responseData.likes));
            } else {
              // Fallback: increment likes count
              const currentCount = parseFormattedNumber(likesCount);
              setLikesCount(formatNumber(currentCount + 1));
            }
          } else {
            setIsLiked(!newLikedState);
          }
        } else {
          const response = await fetchWithAuth(buildApiUrl(`api/activites/likes/?post_id=${parseInt(item.id)}`), {
            method: 'DELETE',
            headers: {
              'accept': 'application/json',
            },
          });

          if (response.ok) {
            const responseData = await response.json();
            // Check if DELETE also returns the new format
            if (responseData.data) {
              // Update all counts from the response
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
            } else {
              // Fallback: decrement likes count
              const currentCount = parseFormattedNumber(likesCount);
              if (currentCount > 0) {
                setLikesCount(formatNumber(currentCount - 1));
              }
            }
          } else {
            setIsLiked(!newLikedState);
          }
        }
      } catch (error) {
        setIsLiked(!isLiked);
      }
    };

    const handleVote = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[HOME] Navigation error:', navError);
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[HOME] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return;
        }

        const newVotedState = !isVoted;
        setIsVoted(newVotedState);

        if (newVotedState) {
          // Vote (POST) - use new endpoint
          const response = await fetchWithAuth(
            buildApiUrl('api/activites/votes/'),
            {
              method: 'POST',
              headers: {
                'accept': 'application/json',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                post_id: parseInt(item.id),
              }),
            }
          );

          if (response.ok) {
            const responseData = await response.json();
            console.log('[VOTE] Vote response:', responseData);
            // New response format: { status: "voted succesfully", data: { likes, saves, votes } }
            if (responseData.data) {
              // Update all counts from the response
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
            }
            // Update parent videoData to persist voted state
            onVideoUpdate?.(item.id, { 
              voted: true,
              votes: responseData.data?.votes !== undefined ? formatNumber(responseData.data.votes) : item.votes,
              saves: responseData.data?.saves !== undefined ? formatNumber(responseData.data.saves) : item.saves,
              likes: responseData.data?.likes !== undefined ? formatNumber(responseData.data.likes) : item.likes,
            });
          } else {
            // Revert on error
            console.log('[VOTE] Vote failed:', response.status);
            setIsVoted(!newVotedState);
          }
        } else {
          // Unvote (DELETE) - use new endpoint
          const response = await fetchWithAuth(
            buildApiUrl(`api/activites/votes/${item.id}`),
            {
              method: 'DELETE',
              headers: {
                'accept': 'application/json',
              },
            }
          );

          if (response.ok) {
            const responseData = await response.json();
            console.log('[VOTE] Unvote response:', responseData);
            // DELETE response format: { "status": "vote deleted", "data": { "likes": 0, "saves": 0, "votes": 1 } }
            // Response always includes data object with updated counts
            if (responseData.data) {
              // Update all counts from the response
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
              // Update parent videoData to persist unvoted state with all updated counts
              onVideoUpdate?.(item.id, { 
                voted: false,
                votes: formatNumber(responseData.data.votes),
                saves: formatNumber(responseData.data.saves),
                likes: formatNumber(responseData.data.likes),
              });
            }
          } else {
            // Revert on error
            console.log('[VOTE] Unvote failed:', response.status);
            setIsVoted(!newVotedState);
          }
        }
      } catch (error) {
        // Revert on error
        console.error('[VOTE] Error:', error);
        setIsVoted(!isVoted);
      }
    };

    const handleBookmark = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[HOME] Navigation error:', navError);
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[HOME] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return;
        }

        const newBookmarkedState = !isBookmarked;
        setIsBookmarked(newBookmarkedState);

        if (newBookmarkedState) {
          const response = await fetchWithAuth(buildApiUrl('api/activites/saves/'), {
            method: 'POST',
            headers: {
              'accept': 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              post_id: parseInt(item.id),
            }),
          });

          if (response.ok) {
            const responseData = await response.json();
            console.log('[SAVE] Save response:', responseData);
            // Update counts if response has data object
            let updatedSaves = item.saves;
            if (responseData.data) {
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
                updatedSaves = formatNumber(responseData.data.saves);
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
            } else if (responseData.saves !== undefined) {
              setSavesCount(formatNumber(responseData.saves));
              updatedSaves = formatNumber(responseData.saves);
            } else {
              // Fallback: increment saves count
              const currentCount = parseFormattedNumber(savesCount);
              setSavesCount(formatNumber(currentCount + 1));
              updatedSaves = formatNumber(currentCount + 1);
            }
            // Update parent videoData to persist saved state
            onVideoUpdate?.(item.id, { 
              saved: true,
              saves: updatedSaves,
              votes: responseData.data?.votes !== undefined ? formatNumber(responseData.data.votes) : item.votes,
              likes: responseData.data?.likes !== undefined ? formatNumber(responseData.data.likes) : item.likes,
            });
          } else {
            console.log('[SAVE] Save failed:', response.status);
            setIsBookmarked(!newBookmarkedState);
          }
        } else {
          // Unsave (DELETE) - use new endpoint
          const response = await fetchWithAuth(buildApiUrl(`api/activites/saves/${item.id}`), {
            method: 'DELETE',
            headers: {
              'accept': 'application/json',
            },
          });

          if (response.ok) {
            const responseData = await response.json();
            console.log('[SAVE] Unsave response:', responseData);
            // DELETE response format: { "status": "saves deleted" }
            // If response has data object, update counts
            let updatedSaves = item.saves;
            if (responseData.data) {
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
                updatedSaves = formatNumber(responseData.data.saves);
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
            } else if (responseData.saves !== undefined) {
              // Fallback: if saves count is directly in response
              setSavesCount(formatNumber(responseData.saves));
              updatedSaves = formatNumber(responseData.saves);
            } else {
              // If response is just { "status": "saves deleted" }, 
              // decrement count optimistically
              const currentCount = parseFormattedNumber(savesCount);
              if (currentCount > 0) {
                setSavesCount(formatNumber(currentCount - 1));
                updatedSaves = formatNumber(currentCount - 1);
              }
            }
            // Update parent videoData to persist unsaved state
            onVideoUpdate?.(item.id, { 
              saved: false,
              saves: updatedSaves,
              votes: responseData.data?.votes !== undefined ? formatNumber(responseData.data.votes) : item.votes,
              likes: responseData.data?.likes !== undefined ? formatNumber(responseData.data.likes) : item.likes,
            });
          } else {
            console.log('[SAVE] Unsave failed:', response.status);
            setIsBookmarked(!newBookmarkedState);
          }
        }
      } catch (error) {
        setIsBookmarked(!isBookmarked);
      }
    };

    const formatTimeAgo = (dateString: string): string => {
      const now = new Date();
      const commentDate = new Date(dateString);
      const diffInSeconds = Math.floor((now.getTime() - commentDate.getTime()) / 1000);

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

    const fetchComments = async (offset: number = 0, append: boolean = false) => {
      try {
        setIsLoadingComments(true);
        const token = await AsyncStorage.getItem('accessToken');
        
        const endpoint = token 
          ? `api/activites/comments/${item.id}/`
          : `api/activites/comments/open/${item.id}/`;
        
        const url = `${buildApiUrl(endpoint)}?limit=${commentsLimit}&offset=${offset}`;
        
        const response = token
          ? await fetchWithAuth(url, {
              method: 'GET',
              headers: {
                'accept': 'application/json',
              },
            })
          : await fetch(url, {
              method: 'GET',
              headers: {
                'accept': 'application/json',
              },
            });

        if (response.ok) {
          const data: CommentsResponse = await response.json();
          if (append) {
            setComments(prev => [...prev, ...data.data]);
          } else {
            setComments(data.data);
          }
          setHasMoreComments(data.data.length === commentsLimit);
          setCommentsOffset(offset + data.data.length);
        }
      } catch (error) {
        // Error fetching comments
      } finally {
        setIsLoadingComments(false);
      }
    };

    const loadMoreComments = () => {
      if (!isLoadingComments && hasMoreComments) {
        fetchComments(commentsOffset, true);
      }
    };

    const fetchReplies = async (parentId: number) => {
      try {
        setLoadingReplies(prev => ({ ...prev, [parentId]: true }));
        const token = await AsyncStorage.getItem('accessToken');
        
        const endpoint = token 
          ? `api/activites/comments/${parentId}/replies`
          : `api/activites/comments/open/${parentId}/replies`;
        
        const url = `${buildApiUrl(endpoint)}?limit=10&offset=0`;
        
        const response = token
          ? await fetchWithAuth(url, {
              method: 'GET',
              headers: {
                'accept': 'application/json',
              },
            })
          : await fetch(url, {
              method: 'GET',
              headers: {
                'accept': 'application/json',
              },
            });

        if (response.ok) {
          const data: CommentsResponse = await response.json();
          setCommentReplies(prev => ({ ...prev, [parentId]: data.data }));
        }
      } catch (error) {
        // Error fetching replies
      } finally {
        setLoadingReplies(prev => ({ ...prev, [parentId]: false }));
      }
    };

    const toggleReplies = (commentId: number) => {
      if (expandedReplies.has(commentId)) {
        setExpandedReplies(prev => {
          const newSet = new Set(prev);
          newSet.delete(commentId);
          return newSet;
        });
      } else {
        setExpandedReplies(prev => new Set(prev).add(commentId));
        if (!commentReplies[commentId]) {
          fetchReplies(commentId);
        }
      }
    };

    const handleReply = (commentId: number) => {
      setReplyingToCommentId(commentId);
      // Scroll to input or focus it
    };

    const handleCancelReply = () => {
      setReplyingToCommentId(null);
      setCommentText('');
    };

    const handlePostComment = async () => {
      if (!commentText.trim() || isPostingComment) {
        return;
      }

      try {
        setIsPostingComment(true);
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          setIsPostingComment(false);
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[HOME] Navigation error:', navError);
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[HOME] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return;
        }

        // Prepare request body - include parent_id if replying
        const requestBody: { content: string; post_id: number; parent_id?: number } = {
          content: commentText.trim(),
          post_id: parseInt(item.id),
        };

        if (replyingToCommentId) {
          requestBody.parent_id = replyingToCommentId;
        }

        const response = await fetchWithAuth(buildApiUrl('api/activites/comments/'), {
          method: 'POST',
          headers: {
            'accept': 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });

        if (response.ok) {
          const data = await response.json();
          const currentReplyingToId = replyingToCommentId; // Store before clearing
          setCommentText('');
          setReplyingToCommentId(null);
          
          // If replying, refresh replies for the parent comment
          if (currentReplyingToId) {
            // Find if we're replying to a top-level comment or a reply
            const parentComment = comments.find(c => c.id === currentReplyingToId);
            const parentReply = Object.values(commentReplies).flat().find(r => r.id === currentReplyingToId);
            
            if (parentComment) {
              // Replying to a top-level comment - refresh its replies
              fetchReplies(currentReplyingToId);
              // Increment the replies count
              setComments(prev => prev.map(comment => 
                comment.id === currentReplyingToId 
                  ? { ...comment, replies: comment.replies + 1 }
                  : comment
              ));
            } else if (parentReply) {
              // Replying to a reply - refresh replies for the parent comment
              const topLevelCommentId = parentReply.parent_id;
              if (topLevelCommentId) {
                fetchReplies(topLevelCommentId);
                // Increment the replies count for the top-level comment
                setComments(prev => prev.map(comment => 
                  comment.id === topLevelCommentId 
                    ? { ...comment, replies: comment.replies + 1 }
                    : comment
                ));
              }
            }
          } else {
            // Regular comment - refresh all comments
            setCommentsOffset(0);
            setHasMoreComments(true);
            fetchComments(0, false);
          }
        } else {
          // Handle error
        }
      } catch (error) {
        // Handle error
      } finally {
        setIsPostingComment(false);
      }
    };

    const fetchCurrentUser = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          setIsUserLoggedIn(false);
          return;
        }

        setIsUserLoggedIn(true);
        const response = await fetchWithAuth(buildApiUrl('/user/me/'), {
          method: 'GET',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.user_name) {
            setCurrentUserUsername(data.user_name);
          }
          if (data.profile_picture) {
            setCurrentUserProfilePicture(buildStorageUrl(data.profile_picture));
          }
          // Check if user is sponsor
          if (data.type === 'sponsor') {
            setIsSponsor(true);
          }
        }
      } catch (error) {
        setIsUserLoggedIn(false);
        // Error fetching user
      }
    };

    // Fetch current user on mount and check login status
    useEffect(() => {
      // First try to get from AsyncStorage for immediate availability
      const getCurrentUserFromStorage = async () => {
        try {
          const token = await AsyncStorage.getItem('accessToken');
          if (token) {
            setIsUserLoggedIn(true);
          }
          
          const userData = await AsyncStorage.getItem('userData');
          if (userData) {
            const parsed = JSON.parse(userData);
            if (parsed.user_name) {
              setCurrentUserUsername(parsed.user_name);
            }
            // Check if user is sponsor from stored data
            if (parsed.type === 'sponsor') {
              setIsSponsor(true);
            }
          }
        } catch (error) {
          // Ignore storage errors
        }
      };
      
      getCurrentUserFromStorage();
      // Then fetch from API to ensure it's up to date
      fetchCurrentUser();
    }, []);

    const handleDeleteComment = async (commentId: number) => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          return;
        }

        const response = await fetchWithAuth(buildApiUrl(`api/activites/comments/${commentId}`), {
          method: 'DELETE',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          setComments(prev => prev.filter(comment => comment.id !== commentId));
          setCommentReplies(prev => {
            const updated = { ...prev };
            for (const key in updated) {
              updated[key] = updated[key].filter(reply => reply.id !== commentId);
            }
            return updated;
          });
          setShowDeleteModal(false);
          setCommentToDelete(null);
        } else {
          setShowDeleteModal(false);
          setCommentToDelete(null);
        }
      } catch (error) {
        setShowDeleteModal(false);
        setCommentToDelete(null);
      }
    };

    const handleComment = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[HOME] Navigation error:', navError);
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[HOME] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return;
        }
        setShowCommentModal(true);
        setCommentsOffset(0);
        setHasMoreComments(true);
        setReplyingToCommentId(null);
        setCommentText('');
        fetchCurrentUser();
        fetchComments(0, false);
      } catch (error) {
        console.error('[HOME] Error checking token for comments:', error);
        setTimeout(() => {
          try {
            router.replace('/auth/sign_in');
          } catch (navError) {
            console.error('[HOME] Navigation error:', navError);
            try {
              router.push('/auth/sign_in');
            } catch (pushError) {
              console.error('[HOME] Push navigation also failed:', pushError);
            }
          }
        }, 100);
      }
    };

    const handleTouchEnd = (e: GestureResponderEvent) => {
      if (touchStartX.current !== null && touchStartY.current !== null) {
        const touchEndX = e.nativeEvent.pageX;
        const touchEndY = e.nativeEvent.pageY;
        const diffX = touchEndX - touchStartX.current;
        const diffY = touchEndY - touchStartY.current;
        
        const absDiffX = Math.abs(diffX);
        const absDiffY = Math.abs(diffY);
        
        // Check if it's a swipe (large horizontal movement)
        if (absDiffX > absDiffY * 2 && absDiffX > 80 && diffX < -80) {
          // It's a swipe - navigate to profile
          handleProfilePress();
        } else if (absDiffX < 10 && absDiffY < 10) {
          // It's a tap - toggle play/pause
          // On Android, onPress might not fire reliably with touch handlers,
          // so we manually trigger it for taps
          if (Platform.OS === 'android') {
            togglePlayPause();
          }
        }
        
        touchStartX.current = null;
        touchStartY.current = null;
      }
    };
    
    // Handler refs removed - right sidebar removed from layout
    
    // NO CONTEXT UPDATES - removed to prevent infinite loops

    const containerHeight = height - navBarHeight;

    return (
      <View 
        style={[styles.videoContainer, { height: containerHeight }]}
      >
        <Pressable
          onPress={togglePlayPause}
          onLongPress={handleLongPress}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          delayLongPress={800}
          style={StyleSheet.absoluteFill}
          android_ripple={null}
        >
        <View style={styles.videoWrapper} pointerEvents="box-none">
          {/* Thumbnail background when buffering */}
          {isBuffering && item.thumbnail && (
            <Image
              source={{ uri: convertGsUrlToHttps(item.thumbnail) }}
              style={[styles.video, styles.thumbnailBackground]}
              resizeMode="cover"
            />
          )}
          
          {/* Video player */}
          {(videoSourceState || hlsUrl || item.videoUrl) && player && typeof player.play === 'function' && playerSource && playerSource.trim() ? (
            <VideoView
              key={`${item.id}-${videoSourceState ? 'cached' : 'live'}-${videoSourceState || hlsUrl || item.videoUrl || ''}`}
              player={player}
              style={styles.video}
              contentFit="cover"
              nativeControls={false}
              allowsFullscreen={false}
              allowsPictureInPicture={false}
              pointerEvents="none"
            />
          ) : (
            <View style={styles.video} />
          )}

          {/* Buffering animation */}
          {isBuffering && (
            <View style={styles.bufferingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color="#20D5EC" />
            </View>
          )}

          {/* Play button - only show when paused (not playing) and not buffering */}
          {!isPlaying && !isBuffering && (
            <View style={styles.playIconOverlay} pointerEvents="none">
              <Ionicons name="play" size={80} color="rgba(255,255,255,0.9)" />
            </View>
          )}
          
          {/* Ad scroll indicator with bouncing effect */}
          {item.type === 'ad' && (
            <AdScrollIndicator isWatched={isAdWatched || false} />
          )}
        </View>

        <View style={styles.overlay} pointerEvents="box-none">
          {/* Right sidebar */}
          <View style={[styles.rightSidebar, { bottom: navBarHeight + 40 }]}>
            {/* Don't show profile picture for ads */}
            {item.type !== 'ad' && (
              <View style={styles.profileContainer}>
                <Pressable onPress={handleProfilePress}>
                  <View style={styles.profileImage}>
                    {item.profilePicture ? (
                      <Image 
                        source={{ uri: item.profilePicture }} 
                        style={{ width: 48, height: 48, borderRadius: 18 }}
                      />
                    ) : (
                      <Image 
                        source={require('../../assets/images/user.png')} 
                        style={{ width: 48, height: 48, borderRadius: 18 }}
                      />
                    )}
                  </View>
                </Pressable>
                {/* Only show follow button if not followed and not current user's own post */}
                {!item.followed && item.user_name && item.user_name !== currentUserUsername && (
                  <View style={styles.followButton}>
                    <Ionicons name="add" size={16} color="#fff" />
                  </View>
                )}
              </View>
            )}

            {/* Show action buttons for posts, link button for ads */}
            {item.type === 'ad' ? (
              <Pressable 
                style={styles.adLinkButton}
                onPress={() => {
                  if (item.link) {
                    Linking.openURL(item.link).catch(err => console.error('Error opening link:', err));
                  }
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.adLinkButtonText}>Visit Website</Text>
              </Pressable>
            ) : (
              <View style={styles.actionButtons}>
                <Pressable 
                  style={styles.actionButton} 
                  onPress={handleVote}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={[styles.voteText, isVoted && styles.voteTextActive]}>VOTE</Text>
                  <Text style={styles.actionCount}>{votesCount}</Text>
                </Pressable>

                <Pressable 
                  style={styles.actionButton} 
                  onPress={handleComment}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="chatbubble" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
                  <Text style={styles.actionCount}>{item.comments}</Text>
                </Pressable>

                <Pressable 
                  style={styles.actionButton} 
                  onPress={handleBookmark}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons 
                    name="bookmark" 
                    size={Platform.OS === 'android' ? 24 : 28} 
                    color={isBookmarked ? "#FFD700" : "#fff"} 
                  />
                  <Text style={styles.actionCount}>{savesCount}</Text>
                </Pressable>

                <Pressable 
                  style={styles.actionButton}
                  onPress={() => setShowShareModal(true)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="share" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
                  <Text style={styles.actionCount}>Share</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Pressable>

      {/* Comment Modal */}
      <Modal
        visible={showCommentModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowCommentModal(false);
          setReplyingToCommentId(null);
          setCommentText('');
        }}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => {
              setShowCommentModal(false);
              setReplyingToCommentId(null);
              setCommentText('');
            }}
          />
          <View style={styles.commentModalContainer}>
            <View style={styles.commentModalHeader}>
              <Text style={styles.commentModalTitle}>Comments</Text>
              <Pressable onPress={() => {
                setShowCommentModal(false);
                setReplyingToCommentId(null);
                setCommentText('');
              }}>
                <Ionicons name="close" size={24} color="#000" />
              </Pressable>
            </View>
            
            <ScrollView 
              style={styles.commentsList} 
              showsVerticalScrollIndicator={false}
              onScroll={({ nativeEvent }) => {
                const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
                const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 20;
                if (isCloseToBottom && hasMoreComments && !isLoadingComments) {
                  loadMoreComments();
                }
              }}
              scrollEventThrottle={400}
            >
              {isLoadingComments && comments.length === 0 ? (
                <View style={styles.commentsLoadingContainer}>
                  <ActivityIndicator size="small" color="#20D5EC" />
                </View>
              ) : comments.length === 0 ? (
                <View style={styles.commentsEmptyContainer}>
                  <Text style={styles.commentsEmptyText}>No comments yet</Text>
                </View>
              ) : (
                comments.map((comment) => (
                  <View key={comment.id}>
                    <View style={styles.commentItem}>
                      <Image 
                        source={
                          comment.user_info.profile_picture 
                            ? { uri: buildStorageUrl(comment.user_info.profile_picture) }
                            : require('../../assets/images/user.png')
                        }
                        style={styles.commentAvatar}
                      />
                      <View style={styles.commentContent}>
                        <View style={styles.commentHeaderRow}>
                          <Text style={styles.commentUsername}>{comment.user_info.user_name}</Text>
                        </View>
                        <Text style={styles.commentText}>{comment.content}</Text>
                        <Text style={styles.commentTime}>{formatTimeAgo(comment.created_at)}</Text>
                        <View style={styles.commentActionsRow}>
                          {isUserLoggedIn && (
                            <Pressable 
                              style={styles.replyButton}
                              onPress={() => handleReply(comment.id)}
                            >
                              <Text style={styles.replyText}>Reply</Text>
                            </Pressable>
                          )}
                          {comment.replies > 0 && (
                            <Pressable 
                              style={styles.replyButton}
                              onPress={() => toggleReplies(comment.id)}
                            >
                              {loadingReplies[comment.id] ? (
                                <ActivityIndicator size="small" color="#20D5EC" />
                              ) : (
                                <Text style={styles.replyText}>
                                  {expandedReplies.has(comment.id) ? 'Hide' : 'View'} {comment.replies} {comment.replies === 1 ? 'reply' : 'replies'}
                                </Text>
                              )}
                            </Pressable>
                          )}
                        </View>
                        {currentUserUsername && comment.user_info.user_name === currentUserUsername && (
                          <Pressable 
                            style={styles.deleteCommentButton}
                            onPress={() => {
                              setCommentToDelete(comment.id);
                              deleteCommentHandlerRef.current = handleDeleteComment;
                              setShowDeleteModal(true);
                            }}
                          >
                            <Ionicons name="trash-outline" size={16} color="#ff4444" />
                          </Pressable>
                        )}
                      </View>
                    </View>
                    {expandedReplies.has(comment.id) && commentReplies[comment.id] && (
                      <View style={styles.repliesContainer}>
                        {commentReplies[comment.id].map((reply) => (
                          <View key={reply.id} style={styles.replyItem}>
                            <Image 
                              source={
                                reply.user_info.profile_picture 
                                  ? { uri: buildStorageUrl(reply.user_info.profile_picture) }
                                  : require('../../assets/images/user.png')
                              }
                              style={styles.replyAvatar}
                            />
                            <View style={styles.replyContent}>
                              <View style={styles.commentHeaderRow}>
                                <Text style={styles.commentUsername}>@{reply.user_info.user_name}</Text>
                              </View>
                              <Text style={styles.commentText}>{reply.content}</Text>
                              <Text style={styles.commentTime}>{formatTimeAgo(reply.created_at)}</Text>
                              {isUserLoggedIn && (
                                <Pressable 
                                  style={styles.replyButton}
                                  onPress={() => handleReply(reply.id)}
                                >
                                  <Text style={styles.replyText}>Reply</Text>
                                </Pressable>
                              )}
                              {currentUserUsername && reply.user_info.user_name === currentUserUsername && (
                                <Pressable 
                                  style={styles.deleteCommentButton}
                                  onPress={() => {
                                    setCommentToDelete(reply.id);
                                    deleteCommentHandlerRef.current = handleDeleteComment;
                                    setShowDeleteModal(true);
                                  }}
                                >
                                  <Ionicons name="trash-outline" size={16} color="#ff4444" />
                                </Pressable>
                              )}
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))
              )}
              {isLoadingComments && comments.length > 0 && (
                <View style={styles.commentsLoadingMoreContainer}>
                  <ActivityIndicator size="small" color="#20D5EC" />
                </View>
              )}
            </ScrollView>

            {isUserLoggedIn ? (
              <View style={styles.commentInputContainer}>
                {replyingToCommentId && (() => {
                  // Find the comment or reply being replied to
                  const parentComment = comments.find(c => c.id === replyingToCommentId);
                  const parentReply = Object.values(commentReplies).flat().find(r => r.id === replyingToCommentId);
                  const target = parentComment || parentReply;
                  return target ? (
                    <View style={styles.replyingToContainer}>
                      <Text style={styles.replyingToText}>
                        Replying to @{target.user_info.user_name}
                      </Text>
                      <Pressable onPress={handleCancelReply}>
                        <Ionicons name="close-circle" size={18} color="#999" />
                      </Pressable>
                    </View>
                  ) : null;
                })()}
                <View style={styles.commentInputRow}>
                  <Image 
                    source={
                      currentUserProfilePicture 
                        ? { uri: currentUserProfilePicture }
                        : require('../../assets/images/user.png')
                    } 
                    style={styles.inputAvatar}
                  />
                  <TextInput
                    style={styles.commentInput}
                    placeholder={replyingToCommentId ? "Add a reply..." : "Add a comment..."}
                    placeholderTextColor="#999"
                    value={commentText}
                    onChangeText={setCommentText}
                    multiline
                  />
                  <Pressable 
                    style={[styles.sendButton, (!commentText.trim() || isPostingComment) && styles.sendButtonDisabled]}
                    disabled={!commentText.trim() || isPostingComment}
                    onPress={handlePostComment}
                  >
                    {isPostingComment ? (
                      <ActivityIndicator size="small" color="#20D5EC" />
                    ) : (
                      <Ionicons name="send" size={20} color={commentText.trim() ? "#20D5EC" : "#ccc"} />
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.loginPromptContainer}>
                <Text style={styles.loginPromptText}>Please log in to make a comment</Text>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Share Modal */}
      <Modal
        visible={showShareModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowShareModal(false)}
      >
        <Pressable 
          style={styles.shareModalOverlay}
          onPress={() => setShowShareModal(false)}
        >
          <Pressable 
            style={styles.shareModalContent}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.shareModalHeader}>
              <Text style={styles.shareModalTitle}>Share</Text>
              <Pressable onPress={() => setShowShareModal(false)}>
                <Ionicons name="close" size={18} color="#fff" />
              </Pressable>
            </View>

            <View style={styles.shareOptionsContainer}>
              <Pressable 
                style={styles.shareOption}
                onPress={async () => {
                  try {
                    const shareUrl = item.videoUrl || item.hlsUrl || '';
                    const shareMessage = `Check out this video on Africon!\n${shareUrl}`;
                    
                    const result = await Share.share({
                      message: shareMessage,
                      url: shareUrl,
                      title: item.caption || 'Video from Africon',
                    });
                    
                    if (result.action === Share.sharedAction) {
                      setShowShareModal(false);
                    }
                  } catch (error) {
                    console.error('Error sharing:', error);
                    Alert.alert('Error', 'Failed to share video. Please try again.');
                  }
                }}
              >
                <View style={styles.shareOptionIcon}>
                  <Ionicons name="share-social" size={20} color="#20D5EC" />
                </View>
                <Text style={styles.shareOptionText}>Share</Text>
              </Pressable>

              <Pressable 
                style={styles.shareOption}
                onPress={async () => {
                  try {
                    const shareUrl = item.videoUrl || item.hlsUrl || '';
                    const result = await Share.share({
                      message: shareUrl,
                    });
                    if (result.action === Share.sharedAction || result.action === Share.dismissedAction) {
                      setShowShareModal(false);
                    }
                  } catch (error: any) {
                    if (error.message !== 'User did not share') {
                      console.error('Error sharing URL:', error);
                      Alert.alert('Error', 'Failed to share link. Please try again.');
                    }
                  }
                }}
              >
                <View style={styles.shareOptionIcon}>
                  <Ionicons name="link" size={20} color="#20D5EC" />
                </View>
                <Text style={styles.shareOptionText}>Copy</Text>
              </Pressable>
            </View>

            <View style={styles.shareModalDivider} />

            <Pressable 
              style={styles.shareActionButton}
              onPress={async () => {
                try {
                  setIsDownloading(true);
                  
                  // First, try to get source_media URL (original MP4)
                  let downloadUrl = item.sourceMediaUrl;
                  
                  // If source_media not available, try to fetch post details
                  if (!downloadUrl) {
                    try {
                      const token = await AsyncStorage.getItem('accessToken');
                      if (token) {
                        const response = await fetchWithAuth(
                          buildApiUrl(`api/activites/posts/${item.id}/`),
                          {
                            method: 'GET',
                            headers: {
                              'accept': 'application/json',
                            },
                          }
                        );
                        
                        if (response.ok) {
                          const postData = await response.json();
                          if (postData.source_media) {
                            downloadUrl = convertGsUrlToHttps(buildStorageUrl(postData.source_media));
                          }
                        }
                      }
                    } catch (fetchError) {
                      console.log('Could not fetch post details:', fetchError);
                    }
                  }
                  
                  // If still no source_media and it's HLS, try to convert HLS to MP4
                  if (!downloadUrl && (item.videoUrl?.includes('.m3u8') || item.hlsUrl?.includes('.m3u8'))) {
                    try {
                      // Try to use FFmpeg to convert HLS to MP4
                      let RNFFmpeg: any = null;
                      try {
                        RNFFmpeg = require('react-native-ffmpeg');
                      } catch (e) {
                        throw new Error('FFmpeg not available. Cannot convert HLS to MP4.');
                      }
                      
                      if (!RNFFmpeg || typeof RNFFmpeg.executeAsync !== 'function') {
                        throw new Error('FFmpeg not properly configured.');
                      }
                      
                      const hlsUrl = item.videoUrl || item.hlsUrl || '';
                      const outputPath = `${FileSystem.documentDirectory}video_${item.id}_${Date.now()}.mp4`;
                      
                      // FFmpeg command to convert HLS to MP4
                      // -i: input HLS URL, -c copy: copy codecs (fast), -bsf:a aac_adtstoasc: fix audio
                      const command = `-i "${convertGsUrlToHttps(hlsUrl)}" -c copy -bsf:a aac_adtstoasc "${outputPath}"`;
                      
                      console.log('Converting HLS to MP4 with command:', command);
                      
                      const returnCode = await RNFFmpeg.executeAsync(command);
                      
                      if (returnCode === 0) {
                        Alert.alert(
                          'Success', 
                          'Video downloaded and converted successfully!',
                          [
                            { text: 'OK', onPress: () => setShowShareModal(false) }
                          ]
                        );
                        setIsDownloading(false);
                        return;
                      } else {
                        throw new Error(`FFmpeg returned code ${returnCode}`);
                      }
                    } catch (ffmpegError: any) {
                      console.error('FFmpeg conversion error:', ffmpegError);
                      Alert.alert(
                        'Download Not Available',
                        'HLS videos require conversion which is not available. Please use the source video if available.',
                        [{ text: 'OK' }]
                      );
                      setIsDownloading(false);
                      return;
                    }
                  }
                  
                  // If no download URL available at all
                  if (!downloadUrl) {
                    Alert.alert('Error', 'Video source not available for download');
                    setIsDownloading(false);
                    return;
                  }
                  
                  // Download the MP4 file
                  const fileName = `video_${item.id}_${Date.now()}.mp4`;
                  const fileUri = `${FileSystem.documentDirectory}${fileName}`;

                  const downloadResult = await FileSystem.downloadAsync(downloadUrl, fileUri);
                  
                  if (downloadResult.uri) {
                    Alert.alert(
                      'Success', 
                      'Video downloaded successfully! The video has been saved to your device.',
                      [
                        { text: 'OK', onPress: () => setShowShareModal(false) }
                      ]
                    );
                  }
                } catch (error: any) {
                  console.error('Error downloading video:', error);
                  Alert.alert('Error', 'Failed to download video. Please try again.');
                } finally {
                  setIsDownloading(false);
                }
              }}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="download" size={16} color="#fff" />
              )}
              <Text style={styles.shareActionButtonText}>
                {isDownloading ? 'Downloading...' : 'Download'}
              </Text>
            </Pressable>

            <Pressable 
              style={[styles.shareActionButton, styles.reportButton]}
              onPress={async () => {
                Alert.alert(
                  'Report Video',
                  'Are you sure you want to report this video?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Report',
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          const token = await AsyncStorage.getItem('accessToken');
                          if (!token) {
                            Alert.alert('Error', 'Please log in to report videos');
                            return;
                          }

                          const response = await fetchWithAuth(
                            buildApiUrl(`api/activites/posts/${item.id}/report/`),
                            {
                              method: 'POST',
                              headers: {
                                'accept': 'application/json',
                                'Content-Type': 'application/json',
                              },
                              body: JSON.stringify({
                                reason: 'Inappropriate content',
                              }),
                            }
                          );

                          if (response.ok) {
                            Alert.alert('Success', 'Video reported successfully');
                            setShowShareModal(false);
                          } else {
                            Alert.alert('Error', 'Failed to report video. Please try again.');
                          }
                        } catch (error) {
                          console.error('Error reporting video:', error);
                          Alert.alert('Error', 'Failed to report video. Please try again.');
                        }
                      },
                    },
                  ]
                );
              }}
            >
              <Ionicons name="flag-outline" size={16} color="#fff" />
              <Text style={styles.shareActionButtonText}>Report</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      </View>
    );
  };

  // Note: Context is updated in onViewableItemsChanged when video index changes
  
  // Track last video ID we updated context for - prevents infinite loops
  const lastContextVideoIdRef = useRef<string | null>(null);
  const isUpdatingContextRef = useRef(false);
  const contextUpdateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastUpdateTimeRef = useRef<number>(0);
  
  // Store setCurrentVideoItem in a ref to avoid dependency issues
  const setCurrentVideoItemRef = useRef(setCurrentVideoItem);
  useEffect(() => {
    setCurrentVideoItemRef.current = setCurrentVideoItem;
  }, [setCurrentVideoItem]);
  
  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0 && isFocused) {
      const newIndex = viewableItems[0].index;
      setCurrentVideoIndex(newIndex);
      
      // Preload next 2 videos to reduce loading delay when scrolling
      setTimeout(() => {
        if (videoDataRef.current.length > 0) {
          // Preload next 2 videos
          for (let i = 1; i <= 2; i++) {
            const nextIndex = newIndex + i;
            if (nextIndex < videoDataRef.current.length) {
              const nextPlayer = allPlayersRef.current.get(nextIndex);
              if (nextPlayer && typeof nextPlayer.play === 'function' && typeof nextPlayer.pause === 'function') {
                try {
                  // Start loading by playing muted briefly, then pausing
                  // This triggers buffering without actually playing the video
                  nextPlayer.muted = true;
                  nextPlayer.play().then(() => {
                    // Immediately pause to keep it buffering in background
                    setTimeout(() => {
                      try {
                        nextPlayer.pause();
                      } catch (error) {
                        // Player might be released, ignore
                      }
                    }, 100);
                  }).catch(() => {
                    // Video not ready yet, will buffer when it becomes ready
                  });
                } catch (error) {
                  // Player not ready, will buffer later
                }
              }
            }
          }
        }
      }, 300); // Delay slightly to avoid interfering with current video playback
      
      // Update context ONLY when video index changes - use current data from videoData array
      const currentItem = videoDataRef.current[newIndex];
      const now = Date.now();
      
      // Multiple guards to prevent infinite loops:
      // 1. Video ID must be different
      // 2. Not currently updating
      // 3. At least 200ms since last update (rate limiting - reduced for better responsiveness)
      if (currentItem && 
          lastContextVideoIdRef.current !== currentItem.id && 
          !isUpdatingContextRef.current &&
          (now - lastUpdateTimeRef.current) > 200) {
        
        // Clear any pending update
        if (contextUpdateTimeoutRef.current) {
          clearTimeout(contextUpdateTimeoutRef.current);
        }
        
        lastContextVideoIdRef.current = currentItem.id;
        isUpdatingContextRef.current = true;
        lastUpdateTimeRef.current = now;
        
        // Use a shorter timeout to batch updates and prevent rapid re-triggers
        contextUpdateTimeoutRef.current = setTimeout(() => {
          // Update context with data from videoData array (not from VideoItem state)
          // This prevents infinite loops because we're not reading from VideoItem's changing state
          setCurrentVideoItemRef.current({
            id: currentItem.id,
            username: currentItem.username,
            caption: currentItem.caption,
            countryFlag: currentItem.countryFlag,
            categoryName: currentItem.categoryName,
            categoryId: currentItem.categoryId,
            userId: currentItem.userId,
            profilePicture: currentItem.profilePicture,
            followed: currentItem.followed,
            user_name: currentItem.user_name,
            votesCount: currentItem.votes,
            savesCount: currentItem.saves,
            comments: currentItem.comments,
            isVoted: currentItem.voted,
            isBookmarked: currentItem.saved,
            type: currentItem.type,
            link: currentItem.link,
          });
          
          // Reset flag after a delay to allow React to finish rendering
          setTimeout(() => {
            isUpdatingContextRef.current = false;
          }, 200);
        }, 200);
      }
    }
  }).current;

  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 80
  }), []);

  // Update context when videoData loads or currentVideoIndex changes (initial load)
  useEffect(() => {
    if (videoData.length > 0 && currentVideoIndex >= 0 && currentVideoIndex < videoData.length && isFocused) {
      const currentItem = videoData[currentVideoIndex];
      const now = Date.now();
      
      // For initial load, skip rate limiting - only check if ID is different
      if (currentItem && lastContextVideoIdRef.current !== currentItem.id && !isUpdatingContextRef.current) {
        // Clear any pending update
        if (contextUpdateTimeoutRef.current) {
          clearTimeout(contextUpdateTimeoutRef.current);
        }
        
        lastContextVideoIdRef.current = currentItem.id;
        isUpdatingContextRef.current = true;
        lastUpdateTimeRef.current = now;
        
        // Immediate update for initial load (no delay)
        setCurrentVideoItemRef.current({
          id: currentItem.id,
          username: currentItem.username,
          caption: currentItem.caption,
          countryFlag: currentItem.countryFlag,
          categoryName: currentItem.categoryName,
          categoryId: currentItem.categoryId,
          userId: currentItem.userId,
          profilePicture: currentItem.profilePicture,
          followed: currentItem.followed,
          user_name: currentItem.user_name,
          votesCount: currentItem.votes,
          savesCount: currentItem.saves,
          comments: currentItem.comments,
          isVoted: currentItem.voted,
          isBookmarked: currentItem.saved,
          type: currentItem.type,
          link: currentItem.link,
        });
        
        // Reset flag after a delay
        setTimeout(() => {
          isUpdatingContextRef.current = false;
        }, 100);
      }
    }
  }, [videoData.length, currentVideoIndex, isFocused]);

  // Compute scrollEnabled based on current video - use useMemo for immediate updates
  const scrollEnabledValue = useMemo(() => {
    if (videoData.length > 0 && currentVideoIndex >= 0 && currentVideoIndex < videoData.length) {
      const currentItem = videoData[currentVideoIndex];
      if (currentItem && currentItem.type === 'ad') {
        // Only enable scrolling if this ad has been watched
        const isWatched = watchedAds.has(currentItem.id);
        console.log('🔒 Scroll check for ad:', currentItem.id, 'Watched:', isWatched, 'ScrollEnabled:', isWatched);
        return isWatched;
      }
    }
    return true;
  }, [videoData, currentVideoIndex, watchedAds]);

  // Force context update when screen regains focus (e.g., navigating back from profile)
  useFocusEffect(
    useCallback(() => {
      // When screen gains focus, update context for current video
      // Add a small delay to ensure videoData is ready
      const updateContextOnFocus = setTimeout(() => {
        if (videoData.length > 0 && currentVideoIndex >= 0 && currentVideoIndex < videoData.length) {
          const currentItem = videoData[currentVideoIndex];
          if (currentItem && !isUpdatingContextRef.current) {
            // Clear any pending update
            if (contextUpdateTimeoutRef.current) {
              clearTimeout(contextUpdateTimeoutRef.current);
            }
            
            // Force update even if ID is the same (screen regained focus)
            lastContextVideoIdRef.current = currentItem.id;
            isUpdatingContextRef.current = true;
            lastUpdateTimeRef.current = Date.now();
            
            // Immediate update when regaining focus
        setCurrentVideoItemRef.current({
          id: currentItem.id,
          username: currentItem.username,
          caption: currentItem.caption,
          countryFlag: currentItem.countryFlag,
          categoryName: currentItem.categoryName,
          categoryId: currentItem.categoryId,
          userId: currentItem.userId,
          profilePicture: currentItem.profilePicture,
          followed: currentItem.followed,
          user_name: currentItem.user_name,
          votesCount: currentItem.votes,
          savesCount: currentItem.saves,
          comments: currentItem.comments,
          isVoted: currentItem.voted,
          isBookmarked: currentItem.saved,
          type: currentItem.type,
          link: currentItem.link,
        });
            
            // Reset flag after a delay
            setTimeout(() => {
              isUpdatingContextRef.current = false;
            }, 100);
          }
        }
      }, 100); // Small delay to ensure data is ready
      
      return () => {
        clearTimeout(updateContextOnFocus);
      };
    }, [videoData, currentVideoIndex])
  );

  // Memoize upload status to prevent unnecessary re-renders
  const memoizedUploadStatus = useMemo(() => uploadStatus, [uploadStatus.status, uploadStatus.message]);
  
  // Calculate topNav position - FIXED to prevent layout shifts that affect video
  const topNavTop = useMemo(() => {
    return Platform.OS === 'ios' ? 40 : 15;
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Upload Status Indicator - Completely isolated with pointerEvents="none" */}
        <UploadStatusIndicator uploadStatus={memoizedUploadStatus} />
        
        <View style={[styles.topNav, { top: topNavTop }]}>
          <Pressable 
            style={styles.navIconButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={async () => {
              try {
                const token = await AsyncStorage.getItem('accessToken');
                if (!token) {
                  setTimeout(() => {
                    try {
                      router.replace('/auth/sign_in');
                    } catch (navError) {
                      console.error('[HOME] Navigation error:', navError);
                      try {
                        router.push('/auth/sign_in');
                      } catch (pushError) {
                        console.error('[HOME] Push navigation also failed:', pushError);
                      }
                    }
                  }, 100);
                  return;
                }
                router.push('/notifications');
              } catch (error) {
                console.error('[HOME] Error checking token for notifications:', error);
                setTimeout(() => {
                  try {
                    router.replace('/auth/sign_in');
                  } catch (navError) {
                    console.error('[HOME] Navigation error:', navError);
                    try {
                      router.push('/auth/sign_in');
                    } catch (pushError) {
                      console.error('[HOME] Push navigation also failed:', pushError);
                    }
                  }
                }, 100);
              }
            }}
          >
            <Ionicons name="notifications-outline" size={24} color="#fff" />
          </Pressable>
          <View style={{ flex: 1 }} />
          {isSponsor && (
            <Pressable 
              style={styles.navIconButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => router.push({ pathname: '/sponsor/dashboard' as any })}
            >
              <Ionicons name="bar-chart-outline" size={24} color="#fff" />
            </Pressable>
          )}
          <Pressable 
            style={styles.navIconButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="search-outline" size={24} color="#fff" />
          </Pressable>
        </View>

        {/* Always render FlatList - UI is always clickable */}
        <View style={{ flex: 1 }}>
          <FlatList
            ref={flatListRef}
            data={videoData}
            renderItem={({ item, index }) => (
              <VideoItem 
                item={item} 
                index={index} 
                navBarHeight={navBarHeight}
                onVideoUpdate={updateVideoData}
                onAdComplete={(adId: string) => {
                  // Mark ad as watched to enable scrolling (don't auto-scroll)
                  console.log('🎯 Marking ad as watched:', adId);
                  setWatchedAds(prev => {
                    const newSet = new Set([...prev, adId]);
                    console.log('📋 Watched ads:', Array.from(newSet));
                    return newSet;
                  });
                }}
                isAdWatched={item.type === 'ad' ? watchedAds.has(item.id) : undefined}
              />
            )}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            pagingEnabled
            scrollEnabled={scrollEnabledValue}
            showsVerticalScrollIndicator={false}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            snapToInterval={height - navBarHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            onEndReached={() => {
              // Load more posts when user scrolls to the end
              // Use ref to get the latest offset value to avoid stale closures
              const currentOffset = postsOffsetRef.current;
              console.log('📜 onEndReached triggered. Current offset:', currentOffset, 'Has more:', hasMorePosts, 'Loading:', isLoadingMore || isLoadingVideos);
              if (hasMorePosts && !isLoadingMore && !isLoadingVideos) {
                console.log('🔄 Fetching more posts with offset:', currentOffset);
                fetchPosts(currentOffset, true);
              }
            }}
            onEndReachedThreshold={0.5}
            ListEmptyComponent={() => {
              // Show empty or loading state - but UI is still clickable
              if (isLoadingVideos) {
                return (
                  <View style={styles.emptyContainer}>
                    <ActivityIndicator size="large" color="#20D5EC" />
                    <Text style={styles.emptyText}>Loading videos...</Text>
                  </View>
                );
              }
              return (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No videos available</Text>
                </View>
              );
            }}
            ListFooterComponent={() => {
              if (isLoadingMore) {
                return (
                  <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#20D5EC" />
                  </View>
                );
              }
              return null;
            }}
            getItemLayout={(data, index) => ({
              length: height - navBarHeight,
              offset: (height - navBarHeight) * index,
              index,
            })}
          />
        </View>
        
        {/* Delete Comment Confirmation Modal */}
        <Modal
          visible={showDeleteModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => {
            setShowDeleteModal(false);
            setCommentToDelete(null);
            deleteCommentHandlerRef.current = null;
          }}
        >
          <View style={styles.deleteModalOverlay}>
            <View style={styles.deleteModalContainer}>
              <Text style={styles.deleteModalTitle}>Delete Comment</Text>
              <Text style={styles.deleteModalText}>Are you sure you want to delete this comment? This action cannot be undone.</Text>
              <View style={styles.deleteModalButtons}>
                <Pressable 
                  style={[styles.deleteModalButton, styles.deleteModalCancelButton]}
                  onPress={() => {
                    setShowDeleteModal(false);
                    setCommentToDelete(null);
                    deleteCommentHandlerRef.current = null;
                  }}
                >
                  <Text style={styles.deleteModalCancelText}>Cancel</Text>
                </Pressable>
                <Pressable 
                  style={[styles.deleteModalButton, styles.deleteModalConfirmButton]}
                  onPress={async () => {
                    if (commentToDelete && deleteCommentHandlerRef.current) {
                      await deleteCommentHandlerRef.current(commentToDelete);
                      deleteCommentHandlerRef.current = null;
                    }
                  }}
                >
                  <Text style={styles.deleteModalConfirmText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000',
  },
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoContainer: {
    width: width,
    height: height,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  videoWrapper: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  playIconOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    pointerEvents: 'none',
  },
  thumbnailBackground: {
    position: 'absolute',
    zIndex: 1,
  },
  bufferingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    zIndex: 5,
    pointerEvents: 'none',
  },
  seekButton: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 8,
    borderRadius: 20,
    zIndex: 100,
  },
  seekBarContainer: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    zIndex: 50,
  },
  slider: {
    flex: 1,
    marginHorizontal: 10,
    height: 40,
  },
  timeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  downloadProgressContainer: {
    position: 'absolute',
    top: 20,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 10,
    borderRadius: 8,
    zIndex: 100,
  },
  downloadProgressText: {
    color: '#fff',
    marginLeft: 8,
    fontSize: 12,
  },
  preloadIndicator: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 8,
    borderRadius: 20,
    zIndex: 100,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
    pointerEvents: 'box-none',
  },
  uploadStatusContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    zIndex: 10000, // Very high z-index but pointerEvents="none" ensures it doesn't block
    // Note: pointerEvents="none" is set in component JSX to prevent blocking touches
  },
  uploadStatusUploading: {
    backgroundColor: '#20D5EC',
  },
  uploadStatusSuccess: {
    backgroundColor: '#4CAF50',
  },
  uploadStatusError: {
    backgroundColor: '#F44336',
  },
  uploadStatusIcon: {
    marginRight: 8,
  },
  uploadStatusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  topNav: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 40 : 15,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 1000,
  },
  navIconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navCenterButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  followingButton: {
    marginRight: 30,
    alignItems: 'center',
  },
  forYouButton: {
    alignItems: 'center',
  },
  navText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 16,
    fontWeight: '600',
  },
  activeNav: {
    color: '#fff',
    fontWeight: 'bold',
  },
  activeIndicator: {
    width: 30,
    height: 4,
    backgroundColor: '#fff',
    borderRadius: 2,
    marginTop: 4,
  },
  rightSidebar: {
    position: 'absolute',
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  profileContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    marginBottom: 8,
  },
  followButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#20D5EC',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    bottom: -4,
    alignSelf: 'center',
  },
  actionButtons: {
    alignItems: 'center',
  },
  actionButton: {
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
  },
  actionCount: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 10 : 12,
    marginTop: Platform.OS === 'android' ? 2 : 4,
    fontWeight: '600',
  },
  voteText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 16 : 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  voteTextActive: {
    color: '#20D5EC',
  },
  adLinkButton: {
    backgroundColor: '#20D5EC',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
    marginTop: 8,
  },
  adLinkButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  adScrollIndicator: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
    pointerEvents: 'none',
  },
  adScrollIndicatorText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  }, 
  bottomContent: {
    position: 'absolute',
    left: 12,
    right: 80,
    zIndex: 10,
    paddingBottom: Platform.OS === 'android' ? 20 : 0,
  },
  userInfo: {
    marginBottom: 0,
  },
  flagContainer: {
    width: Platform.OS === 'android' ? 32 : 28,
    height: Platform.OS === 'android' ? 32 : 28,
    borderRadius: Platform.OS === 'android' ? 16 : 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 8 : 6,
  },
  flagEmoji: {
    fontSize: Platform.OS === 'android' ? 18 : 14,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  username: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    marginBottom: Platform.OS === 'android' ? 4 : 6,
  },
  captionContainer: {
    marginBottom: Platform.OS === 'android' ? 4 : 6,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  caption: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 12 : 14,
    lineHeight: Platform.OS === 'android' ? 16 : 18,
    flexShrink: 1,
  },
  seeMoreText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 12 : 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  categoryInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  categoryText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 11 : 13,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  commentModalContainer: {
    height: height * 0.7,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingHorizontal: 16,
  },
  commentModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  commentModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  commentsList: {
    flex: 1,
    marginTop: 16,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 12,
  },
  commentContent: {
    flex: 1,
    position: 'relative',
  },
  commentUsername: {
    fontSize: 10,
    fontWeight: '600',
    color: '#000',
    marginBottom: 0,
  },
  commentText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 4,
  },
  commentTime: {
    fontSize: 12,
    color: '#999',
    marginBottom: 8,
  },
  replyButton: {
    marginTop: 4,
  },
  replyText: {
    fontSize: 12,
    color: '#20D5EC',
    fontWeight: '600',
  },
  commentInputContainer: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#000',
    maxHeight: 100,
  },
  sendButton: {
    marginLeft: 8,
    padding: 8,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  repliesContainer: {
    marginLeft: 48,
    marginTop: 8,
    marginBottom: 8,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: '#e0e0e0',
  },
  replyItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  replyAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  replyContent: {
    flex: 1,
    position: 'relative',
  },
  replyUsername: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  replyCommentText: {
    fontSize: 13,
    color: '#333',
    lineHeight: 18,
    marginBottom: 2,
  },
  replyTime: {
    fontSize: 11,
    color: '#999',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    zIndex: 1,
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  emptyText: {
    color: '#fff',
    fontSize: 16,
  },
  commentsLoadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentsEmptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentsEmptyText: {
    color: '#999',
    fontSize: 14,
  },
  commentsLoadingMoreContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  deleteCommentButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    padding: 4,
  },
  replyingToContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f5f5f5',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  replyingToText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  loginPromptContainer: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  loginPromptText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteModalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: width * 0.85,
    maxWidth: 400,
  },
  deleteModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
  },
  deleteModalText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
    lineHeight: 20,
  },
  deleteModalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  deleteModalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  deleteModalCancelButton: {
    backgroundColor: '#f5f5f5',
  },
  deleteModalCancelText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteModalConfirmButton: {
    backgroundColor: '#ff4444',
  },
  deleteModalConfirmText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  shareModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareModalContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 20,
    width: width * 0.75,
    maxWidth: 320,
  },
  shareModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  shareModalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  shareOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  shareOption: {
    alignItems: 'center',
    gap: 6,
  },
  shareOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(32, 213, 236, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareOptionText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '500',
  },
  shareModalDivider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 12,
  },
  shareActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#20D5EC',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 8,
    marginBottom: 8,
  },
  reportButton: {
    backgroundColor: '#FF6B6B',
  },
  shareActionButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },
});