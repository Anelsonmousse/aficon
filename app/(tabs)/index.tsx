import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth, setOnUnauthorizedCallback } from '@/constants/api';
import { useRefresh } from '@/contexts/RefreshContext';
import { useUpload } from '@/contexts/UploadContext';
import { Feather, FontAwesome, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { useIsFocused } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { useFocusEffect, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, GestureResponderEvent, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableWithoutFeedback, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import SignUp from '../auth/sign_up';

const { width, height } = Dimensions.get('window');

type DownloadProgress = {
  [key: string]: number;
};

type CachedVideos = {
  [key: string]: string;
};

// Memory cache for video players (LRU cache)
type MemoryCacheEntry = {
  player: any;
  lastAccessed: number;
  videoId: string;
};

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

interface PostImage {
  base: string;
  thumbnail: string;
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
  images?: PostImage[];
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
  userId: string;
  videoUrl: string; // Current playing URL (HLS manifest)
  hlsUrl?: string; // HLS manifest URL (.m3u8)
  mp4Url?: string; // HLS URL (for backward compatibility, now contains HLS URL)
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
  mediaType: 'video' | 'image'; // Distinguish between video and image posts
  images?: string[]; // Array of image URLs (base images, not thumbnails)
  countryFlag?: string; // Country flag emoji
  categoryName?: string; // Category name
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
  return countryFlags[countryName] || undefined;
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

// Convert HLS URL to progressive MP4 URL by slicing the path
// Example: hls-media/{id}/manifest.m3u8 -> hls-media/{id}/mp4/video.mp4
const convertHlsToMp4Url = (hlsUrl: string | null): string | null => {
  if (!hlsUrl) return null;
  
  // Replace manifest.m3u8 with mp4/video.mp4
  if (hlsUrl.includes('/manifest.m3u8')) {
    return hlsUrl.replace('/manifest.m3u8', '/mp4/video.mp4');
  }
  
  // If it's a different HLS format, try to extract base path and add mp4/video.mp4
  const lastSlashIndex = hlsUrl.lastIndexOf('/');
  if (lastSlashIndex === -1) return null;
  
  const basePath = hlsUrl.substring(0, lastSlashIndex);
  return `${basePath}/mp4/video.mp4`;
};

const rewriteHlsManifestForOffline = async (
  videoId: string,
  originalManifestUri: string
): Promise<string | null> => {
  try {
    // Read the cached manifest
    const manifestContent = await FileSystem.readAsStringAsync(originalManifestUri);
    const lines = manifestContent.split('\n');
    const rewrittenLines: string[] = [];
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // If it's a segment file (ends with .ts or .m4s and not a comment)
      if (trimmedLine && !trimmedLine.startsWith('#') && 
          (trimmedLine.endsWith('.ts') || trimmedLine.endsWith('.m4s'))) {
        
        // Extract just the filename
        const segmentFileName = trimmedLine.substring(trimmedLine.lastIndexOf('/') + 1);
        
        // Check if this segment exists locally
        const localSegmentPath = `${FileSystem.cacheDirectory}hls_${videoId}_${segmentFileName}`;
        const segmentInfo = await FileSystem.getInfoAsync(localSegmentPath);
        
        if (segmentInfo.exists) {
          // Use proper file:// URI format for local segments
          // Convert cache directory path to file:// URI
          const fileUri = localSegmentPath.startsWith('file://') 
            ? localSegmentPath 
            : `file://${localSegmentPath}`;
          
          // Replace with local file URI (just the filename, player will resolve relative to manifest)
          // Actually, expo-video needs absolute file:// URIs
          rewrittenLines.push(fileUri);
        } else {
          // Segment not cached, can't play offline
          console.warn(`⚠️ Segment not found: ${segmentFileName} for video ${videoId}`);
          return null;
        }
      } else {
        // Keep other lines as-is (metadata, comments, etc.)
        rewrittenLines.push(line);
      }
    }
    
    // Write the rewritten manifest to a new file
    const offlineManifestUri = `${FileSystem.cacheDirectory}${videoId}_offline.m3u8`;
    const rewrittenContent = rewrittenLines.join('\n');
    await FileSystem.writeAsStringAsync(offlineManifestUri, rewrittenContent);
    
    console.log(`✅ Rewritten HLS manifest for ${videoId} with ${rewrittenLines.filter(l => l.includes('file://')).length} local segments`);
    
    return offlineManifestUri;
  } catch (error) {
    console.error(`❌ Error rewriting HLS manifest for ${videoId}:`, error);
    return null;
  }
};

/**
 * Check if a video is fully cached and ready for offline playback
 */
const isVideoFullyCached = async (videoId: string): Promise<boolean> => {
  try {
    // Check if manifest exists
    const manifestUri = `${FileSystem.cacheDirectory}${videoId}.m3u8`;
    const manifestInfo = await FileSystem.getInfoAsync(manifestUri);
    
    if (!manifestInfo.exists) {
      return false;
    }
    
    // Read manifest and check all segments
    const manifestContent = await FileSystem.readAsStringAsync(manifestUri);
    const lines = manifestContent.split('\n');
    let segmentCount = 0;
    let missingSegments = 0;
    
    for (let i = 0; i < lines.length; i++) {
      const trimmedLine = lines[i].trim();
      
      // Check if it's a segment file (same logic as download)
      const isSegmentUrl = trimmedLine && !trimmedLine.startsWith('#') && 
                          (trimmedLine.endsWith('.ts') || trimmedLine.endsWith('.m4s') ||
                           (i > 0 && lines[i-1].trim().startsWith('#EXTINF') && !trimmedLine.startsWith('http') && !trimmedLine.startsWith('/')));
      
      if (isSegmentUrl) {
        segmentCount++;
        const segmentFileName = trimmedLine.substring(trimmedLine.lastIndexOf('/') + 1);
        const localSegmentUri = `${FileSystem.cacheDirectory}hls_${videoId}_${segmentFileName}`;
        const segmentInfo = await FileSystem.getInfoAsync(localSegmentUri);
        
        if (!segmentInfo.exists) {
          missingSegments++;
          console.warn(`⚠️ Missing segment for ${videoId}: ${segmentFileName}`);
        }
      }
    }
    
    if (segmentCount === 0) {
      console.warn(`⚠️ No segments found in manifest for ${videoId}`);
      return false;
    }
    
    if (missingSegments > 0) {
      console.warn(`⚠️ ${missingSegments}/${segmentCount} segments missing for ${videoId}`);
      return false;
    }
    
    return true; // All segments cached
  } catch (error) {
    return false;
  }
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
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress>({});
  const [cachedVideos, setCachedVideos] = useState<CachedVideos>({});
  const [preloadedVideos, setPreloadedVideos] = useState<CachedVideos>({});
  const preloadingRef = useRef(new Set<string>());
  const [videoData, setVideoData] = useState<VideoItem[]>([]);
  const [isLoadingVideos, setIsLoadingVideos] = useState(false); // Start as false - app is immediately functional
  
  // Refs to avoid dependency on state in effects (prevents cascading re-renders)
  const cachedVideosRef = useRef(cachedVideos);
  const preloadedVideosRef = useRef(preloadedVideos);
  useEffect(() => {
    cachedVideosRef.current = cachedVideos;
    preloadedVideosRef.current = preloadedVideos;
  }, [cachedVideos, preloadedVideos]);
  
  // Memory cache for video players (LRU with max 10 entries)
  const memoryCacheRef = useRef<Map<string, MemoryCacheEntry>>(new Map());
  const MAX_MEMORY_CACHE_SIZE = 10;
  
  // Network state for smart bitrate selection
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo>({
    type: 'unknown',
    isConnected: true,
    isInternetReachable: true,
    speed: 'medium',
  });

  const [showSignUpModal, setShowSignUpModal] = useState(false);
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
      setHasMorePosts(true);
      // Fetch posts quietly without showing loader
      const fetchPostsQuietly = async (offset: number = 0) => {
        try {
          // Check if user has access token - use authenticated endpoint if available
          const accessToken = await AsyncStorage.getItem('accessToken');
          const endpoint = accessToken 
            ? 'api/activites/posts/' 
            : 'api/activites/posts/open/';
          
          const url = `${buildApiUrl(endpoint)}?limit=4&offset=${offset}`;
          console.log(`[POSTS] Using ${accessToken ? 'AUTHENTICATED' : 'PUBLIC/OPEN'} endpoint (quietly):`, url);
          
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

          const data: PostsResponse = await response.json();

          if (response.ok && data.data) {
            // Map API posts to video items
            const mappedVideos: VideoItem[] = data.data.map((post) => {
              // Check if post has images (image post) or video (video post)
              const isImagePost = post.images && post.images.length > 0;
              
              if (isImagePost) {
                // Image post: map images array
                const imageUrls = post.images!.map(img => buildStorageUrl(img.base.trim()));
                
                return {
                  id: post.id.toString(),
                  userId: post.user_id.toString(),
                  videoUrl: '', // Not used for image posts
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
                  mediaType: 'image' as const,
                  images: imageUrls,
                  countryFlag: getCountryFlag(post.user_info.country),
                  categoryName: post.category_info.name,
                };
              } else {
                // Video post: Use progressive MP4 from transformed hls_media
                const hlsUrl = getHlsUrl(post.hls_media);
                const videoUrl = hlsUrl ? buildStorageUrl(hlsUrl) : (post.source_media ? buildStorageUrl(post.source_media) : null);
                // Use original HLS for adaptive streaming
                const finalVideoUrl = videoUrl || '';
                
                return {
                  id: post.id.toString(),
                  userId: post.user_id.toString(),
                  videoUrl: finalVideoUrl, // HLS manifest
                  hlsUrl: videoUrl || undefined, // HLS URL
                  mp4Url: videoUrl || undefined, // HLS URL (backward compat)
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
                  mediaType: 'video' as const,
                  countryFlag: getCountryFlag(post.user_info.country),
                  categoryName: post.category_info.name,
                };
              }
            });

            setVideoData(mappedVideos);
            // Offset increments by 6 (limit) for next page
            setPostsOffset(offset + 4);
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
  useEffect(() => {
    const getUserIPAndLocation = async () => {
      try {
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

  // Fetch posts from API on initial load
  useEffect(() => {
    fetchPosts(0, false);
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
      setHasMorePosts(true);
      fetchPosts(0, false).finally(() => {
        setIsRefreshing(false);
      });
    }
  }, [isRefreshing]);

  const [postsOffset, setPostsOffset] = useState(0);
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

      // Check if user has access token - use authenticated endpoint if available
      const accessToken = await AsyncStorage.getItem('accessToken');
      const endpoint = accessToken 
        ? 'api/activites/posts/' 
        : 'api/activites/posts/open/';
      
      const url = `${buildApiUrl(endpoint)}?limit=4&offset=${offset}`;
      console.log(`[POSTS] Using ${accessToken ? 'AUTHENTICATED' : 'PUBLIC/OPEN'} endpoint:`, url);
      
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

      const data: PostsResponse = await response.json();

      if (response.ok && data.data) {
        // Map API posts to video items
        const mappedVideos: VideoItem[] = data.data.map((post) => {
          // Check if post has images (image post) or video (video post)
          const isImagePost = post.images && post.images.length > 0;
          
          if (isImagePost) {
            // Image post: map images array
            const imageUrls = post.images!.map(img => buildStorageUrl(img.base.trim()));
            
            return {
              id: post.id.toString(),
              userId: post.user_id.toString(),
              videoUrl: '', // Not used for image posts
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
              mediaType: 'image' as const,
              images: imageUrls,
              countryFlag: getCountryFlag(post.user_info.country),
              categoryName: post.category_info.name,
            };
          } else {
            // Video post: Use progressive MP4 from transformed hls_media
            const hlsUrl = getHlsUrl(post.hls_media);
            const videoUrl = hlsUrl ? buildStorageUrl(hlsUrl) : (post.source_media ? buildStorageUrl(post.source_media) : null);
            // Use original HLS for adaptive streaming
            const finalVideoUrl = videoUrl || '';
            
            return {
              id: post.id.toString(),
              userId: post.user_id.toString(),
              videoUrl: finalVideoUrl, // HLS manifest
              hlsUrl: videoUrl || undefined, // HLS URL
              mp4Url: videoUrl || undefined, // HLS URL (backward compat)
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
              mediaType: 'video' as const,
              countryFlag: getCountryFlag(post.user_info.country),
              categoryName: post.category_info.name,
            };
          }
        });

        if (append) {
          setVideoData(prev => [...prev, ...mappedVideos]);
        } else {
          setVideoData(mappedVideos);
        }

        // Update offset and check if there are more posts
        // Offset increments by 6 (limit) for next page
        setPostsOffset(offset + 6);
        setHasMorePosts(mappedVideos.length === 4);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setIsLoadingVideos(false);
      setIsLoadingMore(false);
    }
  };

  // Check if user is logged in before showing sign up modal
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const checkLoginStatus = async () => {
      try {
        const accessToken = await AsyncStorage.getItem('accessToken');
        
        // Only show sign up modal if user is not logged in
        if (!accessToken) {
          timer = setTimeout(() => {
            setShowSignUpModal(true);
          }, 1000);
        }
      } catch (error) {
        // If there's an error, show the modal anyway
        timer = setTimeout(() => {
          setShowSignUpModal(true);
        }, 1000);
      }
    };

    checkLoginStatus();

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, []);
  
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

  // Smart bitrate selection based on network conditions
  const selectOptimalVideoUrl = useCallback((video: VideoItem, videoIndex?: number): string | null => {
    // ALL videos: Prefer cached progressive MP4, but if not cached, use live MP4 and cache in background
    const cachedUri = preloadedVideos[video.id] || cachedVideos[video.id];
    if (cachedUri && cachedUri.endsWith('.mp4')) {
      return cachedUri;
    }
    
    // Not cached yet - convert HLS to MP4 URL and use it for playback (will cache in background)
    const hlsUrl = video.hlsUrl || video.mp4Url || video.videoUrl;
    if (!hlsUrl) return null;
    
    // Convert HLS URL to progressive MP4 URL
    const mp4Url = convertHlsToMp4Url(hlsUrl);
    if (!mp4Url) return null;
    
    // Return the live MP4 URL (will be cached in background while playing)
    return convertGsUrlToHttps(mp4Url);
  }, [preloadedVideos, cachedVideos]);

  // Memory cache management (LRU eviction)
  const getFromMemoryCache = useCallback((videoId: string): any | null => {
    const entry = memoryCacheRef.current.get(videoId);
    if (entry) {
      // Update last accessed time
      entry.lastAccessed = Date.now();
      memoryCacheRef.current.set(videoId, entry);
      return entry.player;
    }
    return null;
  }, []);

  const addToMemoryCache = useCallback((videoId: string, player: any) => {
    // If cache is full, remove least recently used
    if (memoryCacheRef.current.size >= MAX_MEMORY_CACHE_SIZE) {
      let oldestKey = '';
      let oldestTime = Date.now();
      
      memoryCacheRef.current.forEach((entry, key) => {
        if (entry.lastAccessed < oldestTime) {
          oldestTime = entry.lastAccessed;
          oldestKey = key;
        }
      });
      
      if (oldestKey) {
        memoryCacheRef.current.delete(oldestKey);
        console.log(`🗑️ Evicted video ${oldestKey} from memory cache`);
      }
    }
    
    memoryCacheRef.current.set(videoId, {
      player,
      lastAccessed: Date.now(),
      videoId,
    });
    console.log(`💾 Added video ${videoId} to memory cache (size: ${memoryCacheRef.current.size})`);
  }, []);

  const clearMemoryCache = useCallback(() => {
    memoryCacheRef.current.clear();
    console.log('🗑️ Memory cache cleared');
  }, []);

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
// Manage sliding window cache: 2 videos behind, current, 3 videos ahead
  // Cache videos in their display order for better offline experience
  useEffect(() => {
    if (videoData.length === 0) return;

    // AGGRESSIVE PREFETCHING: Cache many videos ahead and behind
    const CACHE_WINDOW_BEHIND = 5; // Cache 5 videos behind
    const CACHE_WINDOW_AHEAD = 4; // Cache 4 videos ahead
    const currentIndex = currentVideoIndex;
    
    // Calculate the range of videos to keep cached
    const minIndex = Math.max(0, currentIndex - CACHE_WINDOW_BEHIND);
    const maxIndex = Math.min(videoData.length - 1, currentIndex + CACHE_WINDOW_AHEAD);
    
    // Get all video IDs that should be cached (in order)
    const videosToCache = new Set<string>();
    const orderedVideosToCache: VideoItem[] = [];
    
    for (let i = minIndex; i <= maxIndex; i++) {
      if (videoData[i]) {
        videosToCache.add(videoData[i].id);
        orderedVideosToCache.push(videoData[i]);
      }
    }
    
    // Clean up videos outside the cache window - DEFERRED to prevent blocking
    // Use setTimeout to defer heavy file operations and batch state updates
    const cleanupCache = () => {
      const allCachedIds = new Set([
        ...Object.keys(cachedVideos),
        ...Object.keys(preloadedVideos)
      ]);
      
      const videosToRemove: string[] = [];
      for (const videoId of allCachedIds) {
        if (!videosToCache.has(videoId)) {
          videosToRemove.push(videoId);
        }
      }
      
      // Batch state updates to prevent multiple re-renders
      if (videosToRemove.length > 0) {
        setCachedVideos(prev => {
          const newCache = { ...prev };
          videosToRemove.forEach(videoId => delete newCache[videoId]);
          return newCache;
        });
        setPreloadedVideos(prev => {
          const newPreload = { ...prev };
          videosToRemove.forEach(videoId => delete newPreload[videoId]);
          return newPreload;
        });
        
        // Defer file deletion to prevent blocking - run in background
        setTimeout(async () => {
          for (const videoId of videosToRemove) {
            try {
              // Clean up MP4 files (most common)
              const mp4FileUri = `${FileSystem.cacheDirectory}${videoId}.mp4`;
              const mp4FileInfo = await FileSystem.getInfoAsync(mp4FileUri);
              if (mp4FileInfo.exists) {
                await FileSystem.deleteAsync(mp4FileUri, { idempotent: true });
              }
            } catch (error) {
              // Ignore errors - cleanup is non-critical
            }
          }
        }, 0); // Defer to next tick
      }
    };
    
    // Defer cleanup to prevent blocking render
    const cleanupTimeout = setTimeout(cleanupCache, 100);
    
    // Priority: Current video > Next video > Previous video > Rest
    const prioritizedVideos: VideoItem[] = [];
    
    // 1. Current video (highest priority)
    if (videoData[currentIndex]) {
      prioritizedVideos.push(videoData[currentIndex]);
    }
    
    for (let i = currentIndex + 1; i <= maxIndex; i++) {
      if (videoData[i]) {
        prioritizedVideos.push(videoData[i]);
      }
    }
    
    for (let i = currentIndex - 1; i >= minIndex; i--) {
      if (videoData[i]) {
        prioritizedVideos.push(videoData[i]);
      }
    }
    
    // Defer preloading to prevent blocking UI
    setTimeout(() => {
      prioritizedVideos.forEach((video, priorityIndex) => {
        // Calculate actual video index in the list
        const videoIndexInList = currentIndex - CACHE_WINDOW_BEHIND + priorityIndex;
        const isAlreadyPreloading = preloadingRef.current.has(video.id);
        // Use refs to avoid dependency on state
        const isAlreadyCached = cachedVideosRef.current[video.id] || preloadedVideosRef.current[video.id];
        
        if (isAlreadyPreloading || isAlreadyCached) {
          return; 
        }
        
        // AGGRESSIVE: Cache progressive MP4 immediately for all videos (including first, but first won't use cache for playback)
        const hlsUrl = video.hlsUrl || video.mp4Url || video.videoUrl;
        if (hlsUrl) {
          preloadingRef.current.add(video.id);
          // Stagger network requests to prevent overwhelming
          const delay = priorityIndex * 100; // Increased to 100ms for better performance
          setTimeout(() => {
            preloadVideo(video, 0, videoIndexInList);
          }, delay);
        }
      });
    }, 50); // Defer initial execution
    
    return () => {
      clearTimeout(cleanupTimeout);
    };
  }, [currentVideoIndex, videoData.length]); // Removed cachedVideos/preloadedVideos deps - use refs instead
  
  // Progressive fetching: When reaching video 3 (index 2), fetch next batch and cache aggressively
  useEffect(() => {
    if (videoData.length === 0 || !hasMorePosts || isLoadingMore || isLoadingVideos) return;
    
    // When user reaches video 3 (index 2), fetch next batch (offset 4)
    // When reaching video 3 again in next batch (index 6), fetch offset 8, etc.
    // Pattern: index 2 → offset 4, index 6 → offset 8, index 10 → offset 12
    if (currentVideoIndex >= 2 && (currentVideoIndex - 2) % 4 === 0) {
      const batchNumber = Math.floor((currentVideoIndex - 2) / 4) + 1;
      const nextOffset = batchNumber * 4;
      
      // Only fetch if we haven't already fetched this offset
      if (nextOffset >= postsOffset && !videoData.some((_, idx) => idx >= nextOffset)) {
        console.log(`📥 Progressive fetch: Reached video ${currentVideoIndex + 1} (3rd in batch), fetching offset ${nextOffset}`);
        fetchPosts(nextOffset, true).then(() => {
          // After fetching, aggressively cache the next 4 videos
          // Use a longer delay to ensure videoData is updated
          setTimeout(() => {
            const nextBatchStart = nextOffset;
            const currentVideoDataLength = videoData.length;
            const nextBatchEnd = Math.min(nextBatchStart + 4, currentVideoDataLength + 4);
            console.log(`🚀 Aggressively caching videos ${nextBatchStart + 1} to ${nextBatchEnd} (after fetch)`);
            
            // Use a closure to capture the updated videoData
            const cacheNextBatch = () => {
              const updatedVideos = videoData;
              for (let i = nextBatchStart; i < nextBatchEnd && i < updatedVideos.length; i++) {
                const video = updatedVideos[i];
                if (video && !preloadingRef.current.has(video.id) && !cachedVideos[video.id] && !preloadedVideos[video.id]) {
                  const hlsUrl = video.hlsUrl || video.mp4Url || video.videoUrl;
                  if (hlsUrl) {
                    preloadingRef.current.add(video.id);
                    console.log(`🚀 Starting aggressive cache for video ${i + 1} (index ${i})`);
                    // Start immediately with minimal stagger
                    setTimeout(() => {
                      preloadVideo(video, 0, i);
                    }, (i - nextBatchStart) * 25);
                  }
                }
              }
            };
            
            // Try multiple times to catch videoData updates
            cacheNextBatch();
            setTimeout(cacheNextBatch, 300);
            setTimeout(cacheNextBatch, 600);
          }, 500); // Wait 500ms for videoData to update
        });
      }
    }
  }, [currentVideoIndex, videoData.length, hasMorePosts, isLoadingMore, isLoadingVideos, postsOffset]); // Removed videoData, cachedVideos, preloadedVideos, fetchPosts - use refs/closure instead

  // AGGRESSIVE: Cache videos 2, 3, 4 (index 1, 2, 3) immediately when data is loaded
  // FIXED: Removed cachedVideos/preloadedVideos from deps to prevent cascading re-renders
  useEffect(() => {
    if (videoData.length === 0) return;
    
    // Aggressively cache videos 2, 3, 4 (index 1, 2, 3) - skip first video (index 0)
    const videosToCache = videoData.slice(1, 4); // Videos at index 1, 2, 3
    
    // Defer to prevent blocking
    setTimeout(() => {
      videosToCache.forEach((video, relativeIndex) => {
        const actualIndex = relativeIndex + 1; // Actual index in videoData (1, 2, 3)
        
        // Skip if already preloading or cached (use refs to avoid dependency)
        if (preloadingRef.current.has(video.id) || 
            cachedVideosRef.current[video.id] || 
            preloadedVideosRef.current[video.id]) {
          return;
        }
        
        // Only cache videos with HLS URLs
        if (video.hlsUrl || video.mp4Url || video.videoUrl) {
          preloadingRef.current.add(video.id);
          console.log(`🚀 Aggressively caching video ${actualIndex + 1} (index ${actualIndex})`);
          // Start with stagger to prevent overwhelming
          setTimeout(() => {
            preloadVideo(video, 0, actualIndex);
          }, relativeIndex * 50); // Increased stagger to 50ms
        }
      });
    }, 100); // Defer initial execution
  }, [videoData.length]); // Only depend on length, not cache state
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


const preloadVideo = async (video: VideoItem, retryCount = 0, videoIndex?: number) => {
    const MAX_RETRIES = Infinity;
    
    try {
      // Cache progressive MP4 for offline playback (convert HLS URL to MP4 URL)
      const hlsUrl = video.hlsUrl || video.mp4Url || video.videoUrl;
      if (!hlsUrl || !hlsUrl.trim()) {
        preloadingRef.current.delete(video.id);
        return;
      }

      // Convert HLS URL to progressive MP4 URL
      const mp4Url = convertHlsToMp4Url(hlsUrl);
      if (!mp4Url) {
        console.warn(`⚠️ Could not convert HLS URL to MP4 for video ${video.id}`);
        preloadingRef.current.delete(video.id);
        return;
      }

      const mp4FileName = `${video.id}.mp4`;
      const mp4FileUri = `${FileSystem.cacheDirectory}${mp4FileName}`;
      
      // Check if already cached and verify it's complete
      const fileInfo = await FileSystem.getInfoAsync(mp4FileUri);
      if (fileInfo.exists) {
        // Verify file has content (size > 0)
        const fileSize = (fileInfo as any).size || 0;
        if (fileSize > 0) {
          setPreloadedVideos(prev => ({ ...prev, [video.id]: mp4FileUri }));
          setCachedVideos(prev => ({ ...prev, [video.id]: mp4FileUri }));
          const logPrefix = videoIndex === 0 ? '🔇' : '✅';
          console.log(`${logPrefix} Video ${video.id} already cached (MP4): ${mp4FileUri} (${(fileSize / 1024 / 1024).toFixed(2)} MB)`);
          preloadingRef.current.delete(video.id);
          return;
        } else {
          console.warn(`⚠️ Video ${video.id} cached file is empty - re-downloading`);
          await FileSystem.deleteAsync(mp4FileUri, { idempotent: true });
        }
      }

      // Convert gs:// URLs to HTTPS for downloading
      const httpsMp4Url = convertGsUrlToHttps(mp4Url);
      
      // Validate URL before downloading
      if (!httpsMp4Url || !httpsMp4Url.startsWith('http')) {
        preloadingRef.current.delete(video.id);
        return;
      }

      // Download progressive MP4 file
      const logPrefix = videoIndex === 0 ? '🔇' : '⬇️';
      console.log(`${logPrefix} Downloading progressive MP4 for video ${video.id}: ${httpsMp4Url}`);
      
      const downloadResumable = FileSystem.createDownloadResumable(
        httpsMp4Url,
        mp4FileUri,
        {},
        (progress) => {
          if (progress.totalBytesExpectedToWrite > 0) {
            const percent = progress.totalBytesWritten / progress.totalBytesExpectedToWrite;
            setDownloadProgress(prev => ({ ...prev, [video.id]: percent }));
          }
        }
      );

      const downloadResult = await downloadResumable.downloadAsync();
      
      if (!downloadResult || !downloadResult.uri) {
        throw new Error(`Failed to download MP4 for video ${video.id}`);
      }

      // Verify download completed successfully
      const verifyInfo = await FileSystem.getInfoAsync(mp4FileUri);
      const fileSize = (verifyInfo as any).size || 0;
      
      if (!verifyInfo.exists || fileSize === 0) {
        throw new Error(`Downloaded MP4 for video ${video.id} is empty or missing`);
      }

      // Mark as cached
      setPreloadedVideos(prev => ({ ...prev, [video.id]: mp4FileUri }));
      setCachedVideos(prev => ({ ...prev, [video.id]: mp4FileUri }));
      
      const successPrefix = videoIndex === 0 ? '🔇' : '✅';
      console.log(`${successPrefix} Video ${video.id} fully cached (progressive MP4): ${mp4FileUri} (${(fileSize / 1024 / 1024).toFixed(2)} MB)`);
      
      setDownloadProgress(prev => {
        const newProgress = { ...prev };
        delete newProgress[video.id];
        return newProgress;
      });
      preloadingRef.current.delete(video.id);
    } catch (error: any) {
      const isNetworkError = error?.message?.includes('Network') || 
                            error?.message?.includes('No address associated with hostname') ||
                            error?.message?.includes('Unable to resolve host');
      
      // Retry on network errors
      if (isNetworkError && retryCount < MAX_RETRIES) {
        // Wait before retrying (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 1000));
        return preloadVideo(video, retryCount + 1, videoIndex);
      }
      
      // Silently handle errors (especially for first video which caches quietly)
      const logPrefix = videoIndex === 0 ? '🔇' : '⚠️';
      if (videoIndex !== 0) {
        console.warn(`${logPrefix} Error caching video ${video.id}:`, error?.message || error);
      }
      
      // Clear progress indicator
      setDownloadProgress(prev => {
        const newProgress = { ...prev };
        delete newProgress[video.id];
        return newProgress;
      });
      preloadingRef.current.delete(video.id);
    }
  };
  const preloadHlsManifest = async (video: VideoItem) => {
  try {
    const hlsVideoUrl = video.hlsUrl || video.videoUrl;
    if (!hlsVideoUrl || !hlsVideoUrl.trim()) {
      preloadingRef.current.delete(video.id);
      return;
    }

    const manifestFileName = `${video.id}.m3u8`;
    const manifestUri = `${FileSystem.cacheDirectory}${manifestFileName}`;
    
    // Check if already fully cached
    const isFullyCached = await isVideoFullyCached(video.id);
    if (isFullyCached) {
      const offlineManifest = await rewriteHlsManifestForOffline(video.id, manifestUri);
      if (offlineManifest) {
        setPreloadedVideos(prev => ({ ...prev, [video.id]: offlineManifest }));
        setCachedVideos(prev => ({ ...prev, [video.id]: offlineManifest }));
        preloadingRef.current.delete(video.id);
        return;
      }
    }

    const hlsUrl = convertGsUrlToHttps(hlsVideoUrl);
    
    if (!hlsUrl || !hlsUrl.startsWith('http')) {
      preloadingRef.current.delete(video.id);
      return;
    }
    
    // Download the manifest file
    const manifestResponse = await fetch(hlsUrl);
    if (!manifestResponse.ok) {
      if (manifestResponse.status === 404) {
        preloadingRef.current.delete(video.id);
        return;
      }
      throw new Error(`Failed to fetch HLS manifest: ${manifestResponse.status}`);
    }
    
    const manifestContent = await manifestResponse.text();
    
    // Save manifest to cache
    await FileSystem.writeAsStringAsync(manifestUri, manifestContent);
    
    // Parse manifest to find segment URLs
    const segmentUrls: string[] = [];
    const lines = manifestContent.split('\n');
    const baseUrl = hlsUrl.substring(0, hlsUrl.lastIndexOf('/') + 1);
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine && !trimmedLine.startsWith('#') && 
          (trimmedLine.endsWith('.ts') || trimmedLine.endsWith('.m4s'))) {
        const segmentUrl = trimmedLine.startsWith('http') ? trimmedLine : `${baseUrl}${trimmedLine}`;
        segmentUrls.push(segmentUrl);
      }
    }
    
    // Download ALL segments for complete offline support
    const downloadPromises = segmentUrls.map(async (segmentUrl, index) => {
      try {
        const segmentFileName = segmentUrl.substring(segmentUrl.lastIndexOf('/') + 1);
        const segmentUri = `${FileSystem.cacheDirectory}hls_${video.id}_${segmentFileName}`;
        
        const segmentInfo = await FileSystem.getInfoAsync(segmentUri);
        if (!segmentInfo.exists) {
          await FileSystem.createDownloadResumable(segmentUrl, segmentUri).downloadAsync();
          
          const progress = (index + 1) / segmentUrls.length;
          setDownloadProgress(prev => ({
            ...prev,
            [`hls_${video.id}`]: progress
          }));
        }
      } catch (error) {
        throw error; // Propagate error to indicate incomplete cache
      }
    });
    
    // Wait for ALL segments - critical for offline playback
    await Promise.all(downloadPromises);
    
    // Create offline manifest
    const offlineManifest = await rewriteHlsManifestForOffline(video.id, manifestUri);
    
    if (offlineManifest) {
      setPreloadedVideos(prev => ({ ...prev, [video.id]: offlineManifest }));
      setCachedVideos(prev => ({ ...prev, [video.id]: offlineManifest }));
    }
    
    setDownloadProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[`hls_${video.id}`];
      return newProgress;
    });
    
    preloadingRef.current.delete(video.id);
  } catch (error: any) {
    // Silently handle errors
    
    setDownloadProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[`hls_${video.id}`];
      return newProgress;
    });
    
    preloadingRef.current.delete(video.id);
  }
};
  const downloadVideo = async (video: VideoItem) => {
    try {
      const fileName = `${video.id}_downloaded.mp4`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      // Convert gs:// URLs to HTTPS for downloading
      const videoUrl = convertGsUrlToHttps(video.videoUrl);
      
      const downloadResumable = FileSystem.createDownloadResumable(
        videoUrl,
        fileUri,
        {},
        (progress) => {
          const percent = progress.totalBytesWritten / progress.totalBytesExpectedToWrite;
          setDownloadProgress(prev => {
            const prevPercent = prev[`download_${video.id}`];
            if (!prevPercent || Math.abs(prevPercent - percent) > 0.05) {
              return { ...prev, [`download_${video.id}`]: percent };
            }
            return prev;
          });
        }
      );

      const result = await downloadResumable.downloadAsync();
      if (result) {
        alert('Video downloaded successfully!');
        setDownloadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[`download_${video.id}`];
          return newProgress;
        });
      }
    } catch (error) {
      alert('Download failed');
    }
  };

  const VideoItem = ({ item, index, navBarHeight, selectOptimalVideoUrl, networkInfo, addToMemoryCache, preloadVideo }: { 
    item: VideoItem, 
    index: number, 
    navBarHeight: number,
    selectOptimalVideoUrl: (video: VideoItem, videoIndex?: number) => string | null,
    networkInfo: NetworkInfo,
    addToMemoryCache: (videoId: string, player: any) => void,
    preloadVideo: (video: VideoItem, retryCount?: number, videoIndex?: number) => Promise<void>,
  }) => {
    const router = useRouter();
    const [isPlaying, setIsPlaying] = useState(false);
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
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const imageCarouselRef = useRef<FlatList>(null);
    const imageScrollStartX = useRef<number | null>(null);
    const imageSwipeStartX = useRef<number | null>(null);
    const imageSwipeStartY = useRef<number | null>(null);
    
    // Skip video player initialization for image posts
    const isImagePost = item.mediaType === 'image';
    
    // Use HLS manifest for adaptive streaming
    const hlsUrl = !isImagePost && (item.hlsUrl || item.mp4Url || item.videoUrl) ? convertGsUrlToHttps((item.hlsUrl || item.mp4Url || item.videoUrl)!) : null;
    
    // Determine if this is the current video
    const isCurrentVideo = index === currentVideoIndex && isFocused;
    
    // For CURRENT video: IMMEDIATELY use live MP4 URL for instant playback, cache in background
    // For non-current videos: Can use cache if available
    const getInitialSource = (): string => {
      if (isImagePost) return '';
      
      // For the FIRST video (index 0) when it's current: ALWAYS use live MP4 immediately
      if (isCurrentVideo && index === 0) {
        const hlsUrl = item.hlsUrl || item.mp4Url || item.videoUrl;
        if (hlsUrl) {
          const mp4Url = convertHlsToMp4Url(hlsUrl);
          if (mp4Url) {
            return convertGsUrlToHttps(mp4Url);
          }
        }
        return hlsUrl || item.videoUrl || '';
      }
      
      if (isCurrentVideo) {
        // For other current videos: Check cache first, but fallback to live immediately
        const cachedUri = preloadedVideos[item.id] || cachedVideos[item.id];
        if (cachedUri && cachedUri.endsWith('.mp4')) {
          return cachedUri;
        }
        // Not cached - use live MP4 immediately
        const hlsUrl = item.hlsUrl || item.mp4Url || item.videoUrl;
        if (hlsUrl) {
          const mp4Url = convertHlsToMp4Url(hlsUrl);
          if (mp4Url) {
            return convertGsUrlToHttps(mp4Url);
          }
        }
        return hlsUrl || item.videoUrl || '';
      }
      
      // For non-current videos, try to get URL immediately if available
      const optimalUrl = selectOptimalVideoUrl(item, index);
      return optimalUrl || hlsUrl || item.videoUrl || '';
    };
    
    const videoSource = useRef<string | null>(getInitialSource());
    const [videoSourceState, setVideoSourceState] = useState<string | null>(getInitialSource());
    const [offlineManifestUri, setOfflineManifestUri] = useState<string | null>(null);

// Initialize source - IMMEDIATELY use live MP4 for current video, cache in background
useEffect(() => {
  // Skip for image posts
  if (item.mediaType === 'image') return;
  
  const initializeVideoSource = () => {
    const isCurrentVideo = index === currentVideoIndex && isFocused;
    
    // For CURRENTLY PLAYING video: IMMEDIATELY use live MP4 URL (don't wait for cache check)
    if (isCurrentVideo) {
      // For first video (index 0): Always use live MP4 immediately
      if (index === 0) {
        const hlsUrl = item.hlsUrl || item.mp4Url || item.videoUrl;
        if (hlsUrl) {
          const mp4Url = convertHlsToMp4Url(hlsUrl);
          if (mp4Url) {
            const liveMp4Url = convertGsUrlToHttps(mp4Url);
            if (videoSourceState !== liveMp4Url) {
              videoSource.current = liveMp4Url;
              setVideoSourceState(liveMp4Url);
              console.log(`🚀 First video using live MP4 immediately:`, liveMp4Url);
              // Start caching in background (non-blocking)
              if (!preloadingRef.current.has(item.id) && !cachedVideos[item.id] && !preloadedVideos[item.id]) {
                preloadingRef.current.add(item.id);
                preloadVideo(item, 0, index);
              }
            }
          }
        }
        return;
      }
      
      // For other current videos: Check cache quickly, but use live if not cached
      const cachedUri = preloadedVideos[item.id] || cachedVideos[item.id];
      if (cachedUri && cachedUri.endsWith('.mp4')) {
        if (videoSourceState !== cachedUri) {
          videoSource.current = cachedUri;
          setVideoSourceState(cachedUri);
          console.log('✅ Current video using cached MP4:', cachedUri);
        }
        return;
      }
      
      // Not cached - use live MP4 immediately
      const hlsUrl = item.hlsUrl || item.mp4Url || item.videoUrl;
      if (hlsUrl) {
        const mp4Url = convertHlsToMp4Url(hlsUrl);
        if (mp4Url) {
          const liveMp4Url = convertGsUrlToHttps(mp4Url);
          if (videoSourceState !== liveMp4Url) {
            videoSource.current = liveMp4Url;
            setVideoSourceState(liveMp4Url);
            console.log(`🎥 Current video using live MP4 (will cache in background):`, liveMp4Url);
            // Trigger background caching if not already cached
            if (!preloadingRef.current.has(item.id) && !cachedVideos[item.id] && !preloadedVideos[item.id]) {
              preloadingRef.current.add(item.id);
              preloadVideo(item, 0, index);
            }
          }
        }
      }
      return;
    }
    
    // For NON-CURRENT videos: Use cache if available, otherwise live URL
    // Only initialize once per video ID if not current
    if (videoSource.current && lastVideoIdRef.current === item.id && !isCurrentVideo) {
      return; // Already initialized for this non-current video
    }

    lastVideoIdRef.current = item.id;
    
    // Use smart bitrate selection for non-current videos
    const optimalUrl = selectOptimalVideoUrl(item, index);
    if (optimalUrl) {
      videoSource.current = optimalUrl;
      setVideoSourceState(optimalUrl);
      if (optimalUrl.startsWith('file://') || optimalUrl.includes(FileSystem.cacheDirectory || '')) {
        console.log('✅ Non-current video using cached URL:', optimalUrl);
      } else {
        console.log(`🎥 Non-current video using live URL (${networkInfo.speed} network):`, optimalUrl);
      }
    } else {
      videoSource.current = null;
      setVideoSourceState(null);
    }
  };
  
  initializeVideoSource();
}, [item.id, preloadedVideos, cachedVideos, index, currentVideoIndex, isFocused, selectOptimalVideoUrl, preloadVideo, videoSourceState]);
    
    // Reset everything when video changes (only for video posts)
    // IMPORTANT: Always use live progressive MP4 URL for CURRENT video
    useEffect(() => {
      if (isImagePost) return;
      
      if (lastVideoIdRef.current !== item.id) {
        const isCurrentVideo = index === currentVideoIndex && isFocused;
        
        // Use smart bitrate selection for both current and non-current videos
        const optimalUrl = selectOptimalVideoUrl(item, index);
        if (optimalUrl) {
          videoSource.current = optimalUrl;
          setVideoSourceState(optimalUrl);
          if (optimalUrl.startsWith('file://') || optimalUrl.includes(FileSystem.cacheDirectory || '')) {
            console.log(`✅ ${isCurrentVideo ? 'Current' : 'Non-current'} video using cached MP4:`, optimalUrl);
          } else {
            console.log(`🎥 ${isCurrentVideo ? 'Current' : 'Non-current'} video using live MP4 (will cache in background):`, optimalUrl);
            // Trigger background caching if not already cached
            if (!preloadingRef.current.has(item.id) && !cachedVideos[item.id] && !preloadedVideos[item.id]) {
              preloadingRef.current.add(item.id);
              preloadVideo(item, 0, index);
            }
          }
        } else {
          videoSource.current = null;
          setVideoSourceState(null);
        }
        
        lastVideoIdRef.current = item.id;
        hasInitiatedPlayRef.current = false;
        isManuallyPausedRef.current = false;
        setIsPlaying(false);
      }
    }, [item.id, preloadedVideos, cachedVideos, index, currentVideoIndex, isFocused, hlsUrl, isImagePost, selectOptimalVideoUrl, preloadVideo]);
    
    
    // CRITICAL: Update source when video becomes current - IMMEDIATELY use live for first video
    useEffect(() => {
      if (isImagePost) return;
      
      const isCurrentVideo = index === currentVideoIndex && isFocused;
      if (isCurrentVideo) {
        // For first video: Always use live immediately
        if (index === 0) {
          const hlsUrl = item.hlsUrl || item.mp4Url || item.videoUrl;
          if (hlsUrl) {
            const mp4Url = convertHlsToMp4Url(hlsUrl);
            if (mp4Url) {
              const liveMp4Url = convertGsUrlToHttps(mp4Url);
              if (videoSourceState !== liveMp4Url) {
                videoSource.current = liveMp4Url;
                setVideoSourceState(liveMp4Url);
                console.log(`🚀 First video using live MP4 immediately:`, liveMp4Url);
                // Start caching in background
                if (!preloadingRef.current.has(item.id) && !cachedVideos[item.id] && !preloadedVideos[item.id]) {
                  preloadingRef.current.add(item.id);
                  preloadVideo(item, 0, index);
                }
              }
            }
          }
          return;
        }
        
        // For other videos: Check cache first, but use live if not cached
        const cachedUri = preloadedVideos[item.id] || cachedVideos[item.id];
        if (cachedUri && cachedUri.endsWith('.mp4')) {
          if (videoSourceState !== cachedUri) {
            videoSource.current = cachedUri;
            setVideoSourceState(cachedUri);
            console.log('✅ Using cached MP4:', cachedUri);
          }
        } else {
          // Not cached - use live immediately
          const hlsUrl = item.hlsUrl || item.mp4Url || item.videoUrl;
          if (hlsUrl) {
            const mp4Url = convertHlsToMp4Url(hlsUrl);
            if (mp4Url) {
              const liveMp4Url = convertGsUrlToHttps(mp4Url);
              if (videoSourceState !== liveMp4Url) {
                videoSource.current = liveMp4Url;
                setVideoSourceState(liveMp4Url);
                console.log(`🎥 Using live MP4 (will cache in background):`, liveMp4Url);
                // Trigger background caching
                if (!preloadingRef.current.has(item.id) && !cachedVideos[item.id] && !preloadedVideos[item.id]) {
                  preloadingRef.current.add(item.id);
                  preloadVideo(item, 0, index);
                }
              }
            }
          }
        }
      }
    }, [index, currentVideoIndex, isFocused, hlsUrl, item.id, isImagePost, preloadedVideos, cachedVideos, videoSourceState, selectOptimalVideoUrl, networkInfo, preloadVideo]);
    
    // Memoize the player config callback
    const playerConfigCallback = useMemo(() => {
      return (player: any) => {
        player.loop = true;
        player.muted = false;
      };
    }, []);
    
    // Create player with source from state (only for video posts)
    // Using state ensures player recreates when source changes (cache vs live)
    // Only create player if we have a valid source URL
    const playerSource = videoSourceState && videoSourceState.trim() ? videoSourceState : (hlsUrl || item.videoUrl || '');
    const player = !isImagePost ? useVideoPlayer(playerSource, playerConfigCallback) : null;
    
    // Log video URL when player is created
    useEffect(() => {
      if (player && videoSource.current && !isImagePost) {
        console.log('🎥 Video player created with URL:', videoSource.current);
      }
    }, [player, videoSource.current, isImagePost]);
    
    // Update player ref
    useEffect(() => {
      playerRef.current = player;
    }, [player]);

    // Register player in global map and memory cache - NO PLAYBACK LOGIC HERE
    useEffect(() => {
      if (player) {
        allPlayersRef.current.set(index, player);
        // Add to memory cache for faster access
        addToMemoryCache(item.id, player);
        
        return () => {
          allPlayersRef.current.delete(index);
        };
      }
    }, [player, index, item.id, addToMemoryCache]);
    
    // Get video dimensions (only for video posts)
    useEffect(() => {
      if (isImagePost || !player || !videoSource) return;

      const checkDimensions = () => {
        try {
          const naturalSize = (player as any).naturalSize;
          if (naturalSize && naturalSize.width && naturalSize.height) {
            const aspectRatio = naturalSize.width / naturalSize.height;
            setVideoAspectRatio(aspectRatio);
            return;
          }

          const currentItem = (player as any).currentItem;
          if (currentItem && currentItem.naturalSize) {
            const aspectRatio = currentItem.naturalSize.width / currentItem.naturalSize.height;
            setVideoAspectRatio(aspectRatio);
            return;
          }

          const playerAny = player as any;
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

      if (player.status === 'readyToPlay') {
        setTimeout(checkDimensions, 1000);
      }

      const subscription = player.addListener('statusChange', (status: any) => {
        if (status.status === 'readyToPlay') {
          setTimeout(checkDimensions, 1000);
        }
      });

      return () => {
        subscription?.remove();
      };
    }, [player]);
    
    // BULLETPROOF play/pause handler - Always works, no conditions that can fail
    useEffect(() => {
      if (isImagePost || !player) return;
      
      const isActive = index === currentVideoIndex && isFocused;
      
      if (isActive && !isManuallyPausedRef.current) {
        // BULLETPROOF: Always try to play immediately, then set up listener as backup
        // This ensures playback happens whether player is ready now or later
        
        // Try to play immediately if player is ready
        if (player.status === 'readyToPlay' && !hasInitiatedPlayRef.current) {
          try {
            player.muted = false;
            player.play();
            setIsPlaying(true);
            hasInitiatedPlayRef.current = true;
            console.log('🎥 Video playing (immediate) - URL:', videoSourceState || hlsUrl || item.videoUrl);
          } catch (error) {
            console.log('⚠️ Error playing video:', error);
            hasInitiatedPlayRef.current = false; // Reset so listener can try again
          }
        }
        
        // ALWAYS set up listener - this catches when player becomes ready
        // CRITICAL: Only add listener if we haven't already initiated play to prevent accumulation
        if (!hasInitiatedPlayRef.current) {
          const subscription = player.addListener('statusChange', (status: any) => {
            // Check current state directly (not closure state) to ensure accuracy
            const stillActive = index === currentVideoIndex && isFocused;
            
            if (status.status === 'readyToPlay' && 
                stillActive && 
                !isManuallyPausedRef.current && 
                !hasInitiatedPlayRef.current) {
              try {
                player.muted = false;
                player.play();
                setIsPlaying(true);
                hasInitiatedPlayRef.current = true;
                console.log('🎥 Video playing (statusChange) - URL:', videoSourceState || hlsUrl || item.videoUrl);
                // Remove listener after successful play to prevent accumulation
                subscription.remove();
              } catch (error) {
                console.log('⚠️ Error playing video:', error);
                hasInitiatedPlayRef.current = false; // Reset on error
              }
            }
          });
          
          return () => {
            subscription?.remove();
          };
        }
      } else if (!isActive && isPlaying) {
        // Video should be paused
        try {
          player.pause();
          player.muted = true;
          setIsPlaying(false);
          hasInitiatedPlayRef.current = false;
        } catch (error) {
          // Ignore
        }
      }
    }, [player, index, currentVideoIndex, isFocused, isPlaying, videoSourceState, hlsUrl, item.videoUrl, isImagePost]);

    const togglePlayPause = () => {
      // Skip for image posts
      if (isImagePost) return;
      
      try {
        const currentPlayer = playerRef.current;
        if (!currentPlayer) return;
        
        if (isPlaying) {
          currentPlayer.pause();
          currentPlayer.muted = true;
          setTimeout(() => {
            if (currentPlayer && !currentPlayer.playing) {
              currentPlayer.muted = false;
            }
          }, 200);
          setIsPlaying(false);
          isManuallyPausedRef.current = true;
          hasInitiatedPlayRef.current = false;
        } else {
          currentPlayer.muted = false;
          currentPlayer.play();
          setIsPlaying(true);
          isManuallyPausedRef.current = false;
          hasInitiatedPlayRef.current = true;
        }
      } catch (error) {
        // Toggle play/pause error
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
      if (downloadProgress[`download_${item.id}`]) {
        alert('Download already in progress');
      } else {
        downloadVideo(item);
      }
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
            // DELETE response format: { "status": "votes deleted" }
            // If response has data object, update counts
            if (responseData.data) {
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
            } else if (responseData.votes !== undefined) {
              // Fallback: if votes count is directly in response
              setVotesCount(formatNumber(responseData.votes));
            }
            // Note: If response is just { "status": "votes deleted" }, 
            // the vote state is already updated optimistically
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
            if (responseData.data) {
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
            } else if (responseData.saves !== undefined) {
              setSavesCount(formatNumber(responseData.saves));
            } else {
              // Fallback: increment saves count
              const currentCount = parseFormattedNumber(savesCount);
              setSavesCount(formatNumber(currentCount + 1));
            }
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
            if (responseData.data) {
              if (responseData.data.likes !== undefined) {
                setLikesCount(formatNumber(responseData.data.likes));
              }
              if (responseData.data.saves !== undefined) {
                setSavesCount(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotesCount(formatNumber(responseData.data.votes));
              }
            } else if (responseData.saves !== undefined) {
              // Fallback: if saves count is directly in response
              setSavesCount(formatNumber(responseData.saves));
            } else {
              // If response is just { "status": "saves deleted" }, 
              // decrement count optimistically
              const currentCount = parseFormattedNumber(savesCount);
              if (currentCount > 0) {
                setSavesCount(formatNumber(currentCount - 1));
              }
            }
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

    const handleComment = () => {
      setShowCommentModal(true);
      setCommentsOffset(0);
      setHasMoreComments(true);
      setReplyingToCommentId(null);
      setCommentText('');
      fetchCurrentUser();
      fetchComments(0, false);
    };

    const handleTouchEnd = (e: GestureResponderEvent) => {
      if (touchStartX.current !== null && touchStartY.current !== null) {
        const touchEndX = e.nativeEvent.pageX;
        const touchEndY = e.nativeEvent.pageY;
        const diffX = touchEndX - touchStartX.current;
        const diffY = touchEndY - touchStartY.current;
        
        const absDiffX = Math.abs(diffX);
        const absDiffY = Math.abs(diffY);
        
        if (absDiffX > absDiffY * 2 && diffX < -80) {
          handleProfilePress();
        }
        
        touchStartX.current = null;
        touchStartY.current = null;
      }
    };

    const containerHeight = height - navBarHeight;

    return (
      <View 
        style={[styles.videoContainer, { height: containerHeight }]}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <TouchableWithoutFeedback
          onPress={togglePlayPause}
          onLongPress={handleLongPress}
          delayLongPress={800}
        >
          <View style={StyleSheet.absoluteFill}>
        <View style={styles.videoWrapper} pointerEvents="box-none">
          {item.mediaType === 'image' && item.images && item.images.length > 0 ? (
            // Image carousel
            <View style={styles.imageCarouselContainer}>
              <FlatList
                ref={imageCarouselRef}
                data={item.images}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                keyExtractor={(img, idx) => `${item.id}-img-${idx}`}
                onScroll={(event) => {
                  const offsetX = event.nativeEvent.contentOffset.x;
                  const index = Math.round(offsetX / width);
                  setCurrentImageIndex(index);
                }}
                scrollEventThrottle={16}
                onScrollBeginDrag={(e) => {
                  // Track scroll start position
                  imageScrollStartX.current = e.nativeEvent.contentOffset.x;
                }}
                onScrollEndDrag={(e) => {
                  if (imageScrollStartX.current !== null && item.images) {
                    const scrollEndX = e.nativeEvent.contentOffset.x;
                    const scrollStartIndex = Math.round(imageScrollStartX.current / width);
                    const scrollEndIndex = Math.round(scrollEndX / width);
                    
                    // Check if user tried to swipe but FlatList couldn't scroll (at boundary)
                    // This happens when the index didn't change after the drag
                    if (scrollStartIndex === scrollEndIndex) {
                      // User is at a boundary and tried to swipe beyond it
                      if (scrollStartIndex === item.images.length - 1) {
                        // At last image, check if they tried to swipe left
                        const scrollDiff = scrollEndX - imageScrollStartX.current;
                        if (scrollDiff < -30) {
                          // Swiped left at last image - navigate to profile
                          handleProfilePress();
                        }
                      } else if (scrollStartIndex === 0) {
                        // At first image, check if they tried to swipe right
                        const scrollDiff = scrollEndX - imageScrollStartX.current;
                        if (scrollDiff > 30) {
                          // Swiped right at first image - navigate to profile
                          handleProfilePress();
                        }
                      }
                    }
                    
                    imageScrollStartX.current = null;
                  }
                }}
                onMomentumScrollEnd={(e) => {
                  // Update current index after momentum scroll ends
                  const offsetX = e.nativeEvent.contentOffset.x;
                  const index = Math.round(offsetX / width);
                  setCurrentImageIndex(index);
                }}
                renderItem={({ item: imageUrl }) => (
                  <View style={styles.imageSlide}>
                    <Image
                      source={{ uri: imageUrl }}
                      style={styles.carouselImage}
                      resizeMode="contain"
                    />
                  </View>
                )}
                getItemLayout={(data, index) => ({
                  length: width,
                  offset: width * index,
                  index,
                })}
              />
            </View>
          ) : (
            // Video player
            <>
              {videoSource.current && player ? (
                <VideoView
                  key={`${item.id}-${videoSourceState ? 'cached' : 'live'}-${videoSourceState || hlsUrl || ''}`}
                  player={player}
                  style={styles.video}
                  contentFit="cover"
                  nativeControls={false}
                  allowsFullscreen={false}
                  allowsPictureInPicture={false}
                />
              ) : (
                <View style={styles.video} />
              )}

              {!isPlaying && (
                <View style={styles.playIconOverlay} pointerEvents="none">
                  <Ionicons name="play" size={80} color="rgba(255,255,255,0.9)" />
                </View>
              )}
            </>
          )}
        </View>

        <View style={styles.overlay} pointerEvents="box-none">
          <View style={[styles.rightSidebar, { bottom: navBarHeight }]} pointerEvents="auto">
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
                      source={require('../../assets/images/User.png')} 
                      style={{ width: 48, height: 48, borderRadius: 18 }}
                    />
                  )}
                </View>
              </Pressable>
              {/* Only show follow button if not followed and not current user's own post */}
              {!item.followed && currentUserUsername && item.user_name !== currentUserUsername && (
                <View style={styles.followButton}>
                  <Ionicons name="add" size={16} color="#fff" />
                </View>
              )}
            </View>

            <View style={styles.actionButtons}>
              <Pressable style={styles.actionButton} onPress={handleVote}>
                <Text style={[styles.voteText, isVoted && styles.voteTextActive]}>VOTE</Text>
              </Pressable>

              <Pressable style={styles.actionButton} onPress={handleLike}>
                <Ionicons 
                  name={isLiked ? "heart" : "heart-outline"} 
                  size={Platform.OS === 'android' ? 28 : 32} 
                  color={isLiked ? "#ff0000" : "#fff"} 
                />
                <Text style={styles.actionCount}>{likesCount}</Text>
              </Pressable>

              <Pressable style={styles.actionButton} onPress={handleComment}>
                <Ionicons name="chatbubble" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
                <Text style={styles.actionCount}>{item.comments}</Text>
              </Pressable>

              <Pressable style={styles.actionButton} onPress={handleBookmark}>
                <FontAwesome 
                  name="bookmark" 
                  size={Platform.OS === 'android' ? 24 : 28} 
                  color={isBookmarked ? "#FFD700" : "#fff"} 
                />
                <Text style={styles.actionCount}>{savesCount}</Text>
              </Pressable>

              <Pressable style={styles.actionButton}>
                <Feather name="share" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
                <Text style={styles.actionCount}>Share</Text>
              </Pressable>

              <Pressable style={styles.musicButton}>
                <View style={styles.musicDisc} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.bottomContent, { bottom: navBarHeight }]} pointerEvents="box-none">
            {/* Image indicator - positioned above username */}
            {item.mediaType === 'image' && item.images && item.images.length > 1 && (
              <View style={styles.imageIndicatorContainer}>
                {item.images.map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.imageIndicator,
                      currentImageIndex === idx && styles.imageIndicatorActive,
                    ]}
                  />
                ))}
              </View>
            )}
            <View style={styles.userInfo}>
              {/* Country flag above username */}
              {item.countryFlag && (
                <View style={styles.flagContainer}>
                  <Text style={styles.flagEmoji}>{item.countryFlag}</Text>
                </View>
              )}
              <Pressable onPress={handleProfilePress}>
                <Text style={styles.username}>{item.username}</Text>
              </Pressable>
              <View style={styles.captionContainer}>
                {!isCaptionExpanded ? (
                  <View style={styles.captionRow}>
                    <Text 
                      style={styles.caption}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {item.caption}
                    </Text>
                    {item.caption.length > 50 && (
                      <Pressable onPress={() => setIsCaptionExpanded(true)} pointerEvents="auto">
                        <Text style={styles.seeMoreText}> see more</Text>
                      </Pressable>
                    )}
                  </View>
                ) : (
                  <View>
                    <Text style={styles.caption}>
                      {item.caption}
                    </Text>
                    <Pressable onPress={() => setIsCaptionExpanded(false)} pointerEvents="auto">
                      <Text style={styles.seeMoreText}>see less</Text>
                    </Pressable>
                  </View>
                )}
              </View>
              {item.categoryName && (
                <View style={styles.categoryInfo}>
                  <Text style={styles.categoryText}>{item.categoryName}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
        </View>
      </TouchableWithoutFeedback>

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
                            : require('../../assets/images/User.png')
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
                                  : require('../../assets/images/User.png')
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
                        : require('../../assets/images/User.png')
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

      </View>
    );
  };

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0 && isFocused) {
      setCurrentVideoIndex(viewableItems[0].index);
    }
  }).current;

  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 80
  }), []);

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
            onPress={() => router.push('/notifications' as any)}
          >
            <Ionicons name="notifications-outline" size={24} color="#fff" />
          </Pressable>
          <View style={styles.navCenterButtons}>
            <Pressable style={styles.followingButton}>
              <Text style={[styles.navText, styles.activeNav]}>Following</Text>
              <View style={styles.activeIndicator} />
            </Pressable>
            <Pressable style={styles.forYouButton}>
              <Text style={styles.navText}>For You</Text>
            </Pressable>
          </View>
          <Pressable style={styles.navIconButton}>
            <Ionicons name="search-outline" size={24} color="#fff" />
          </Pressable>
        </View>

        {/* Show loading indicator at top (non-blocking) */}
        {isLoadingVideos && videoData.length === 0 && (
          <View style={styles.topLoadingIndicator}>
            <ActivityIndicator size="small" color="#20D5EC" />
            <Text style={styles.topLoadingText}>Loading videos...</Text>
          </View>
        )}

        {/* Always show FlatList - app is immediately functional */}
        <FlatList
          ref={flatListRef}
          data={videoData}
          renderItem={({ item, index }) => (
            <VideoItem 
              item={item} 
              index={index} 
              navBarHeight={navBarHeight}
              selectOptimalVideoUrl={selectOptimalVideoUrl}
              networkInfo={networkInfo}
              addToMemoryCache={addToMemoryCache}
              preloadVideo={preloadVideo}
            />
          )}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          snapToInterval={height - navBarHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          onEndReached={() => {
            // Load more posts when user scrolls to the end
            if (hasMorePosts && !isLoadingMore && !isLoadingVideos) {
              fetchPosts(postsOffset, true);
            }
          }}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={() => {
            // Show empty state only when not loading and no data
            if (!isLoadingVideos && videoData.length === 0) {
              return (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No videos available</Text>
                </View>
              );
            }
            // Show loading state in center when loading and no data yet
            if (isLoadingVideos && videoData.length === 0) {
              return (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#20D5EC" />
                  <Text style={styles.loadingText}>Loading videos...</Text>
                </View>
              );
            }
            return null;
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
          <SignUp 
          visible={showSignUpModal} 
          onClose={() => setShowSignUpModal(false)}
          onSignInPress={() => {
            setShowSignUpModal(false);
          }}
        />
        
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
    right: 12,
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
    marginBottom: 16,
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
  musicButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    top: Platform.OS === 'android' ? -20 : 0
  },
  musicDisc: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#fff',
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
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  flagEmoji: {
    fontSize: 14,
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
    minHeight: height - 200, // Ensure it takes up space in FlatList
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 16,
  },
  topLoadingIndicator: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 90 : 65,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    zIndex: 999,
  },
  topLoadingText: {
    color: '#fff',
    marginLeft: 8,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    minHeight: height - 200, // Ensure it takes up space in FlatList
  },
  emptyText: {
    color: '#fff',
    fontSize: 16,
  },
  imageCarouselContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  imageSlide: {
    width: width,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselImage: {
    width: '100%',
    height: '100%',
  },
  imageIndicatorContainer: {
    marginBottom: 8, // Space above username
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  imageIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  imageIndicatorActive: {
    backgroundColor: '#fff',
    width: 20,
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
});