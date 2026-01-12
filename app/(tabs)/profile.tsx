import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth, setOnUnauthorizedCallback } from '@/constants/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Feather, FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Image, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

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

interface PostUserInfo {
  user_name: string;
  first_name: string;
  last_name: string;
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
  username: string;
  caption: string;
  countryFlag?: string;
  categoryName?: string;
  sourceMediaUrl?: string; // Original MP4 source media URL for downloading
}

const tabs = [
  { id: 'Videos', icon: 'grid-outline', activeIcon: 'grid' },
  { id: 'Voted', icon: 'checkmark-circle-outline', activeIcon: 'checkmark-circle' },
  { id: 'Saved', icon: 'bookmark-outline', activeIcon: 'bookmark' },
];

interface AccountDetails {
  bank_name: string;
  account_name: string;
  account_number: string;
}

interface UserData {
  id: number;
  username: string;
  displayName: string;
  bio: string;
  website: string;
  followers: string;
  following: string;
  votes: string;
  videos: number;
  isFollowing: boolean;
  isPrivate: boolean;
  profilePicture?: string;
  balanceAmount: number;
  accountDetails: AccountDetails | null;
}

export default function ProfileScreen() {
  const router = useRouter();
  const windowDimensions = useWindowDimensions();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const navBarHeight = Platform.OS === 'ios' ? 40 + insets.bottom : 20 + insets.bottom;
  
  // This is always the current user's profile page
  const [activeTab, setActiveTab] = useState('Videos');
  const [fullScreenIndex, setFullScreenIndex] = useState<number | null>(null);
  const [userData, setUserData] = useState<UserData>({
    id: 0,
    username: '',
    displayName: '',
    bio: '',
    website: '',
    followers: '0',
    following: '0',
    votes: '0',
    videos: 0,
    isFollowing: false,
    isPrivate: false,
    balanceAmount: 0,
    accountDetails: null,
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
  
  // Voted videos state
  const [votedVideos, setVotedVideos] = useState<VideoItem[]>([]);
  const [isLoadingVoted, setIsLoadingVoted] = useState(false);
  const [votedOffset, setVotedOffset] = useState(0);
  const [hasMoreVoted, setHasMoreVoted] = useState(true);
  
  // Saved videos state
  const [savedVideos, setSavedVideos] = useState<VideoItem[]>([]);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);
  const [savedOffset, setSavedOffset] = useState(0);
  const [hasMoreSaved, setHasMoreSaved] = useState(true);
  const [isSponsor, setIsSponsor] = useState(false);

  const openFullScreen = (index: number) => {
    setFullScreenIndex(index);
  };

  const closeFullScreen = () => {
    setFullScreenIndex(null);
  };

  const onFullScreenViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setFullScreenIndex(viewableItems[0].index);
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

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('[PROFILE] Error parsing JSON response:', jsonError);
        if (isInitialLoad) {
          setIsLoadingUser(false);
        }
        return;
      }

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
          : data.first_name || data.last_name || '...';
        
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

        // Check if user is sponsor
        if (data.type === 'sponsor') {
          setIsSponsor(true);
        }

        setUserData(prevData => {
          const newData = {
            id: data.id || 0,
            username: data.user_name || '',
            displayName: displayName,
            profilePicture: profilePictureUrl,
            bio: data.bio || '',
            website: data.website || '',
            followers: formatNumber(data.followers || 0),
            following: formatNumber(data.following || 0),
            votes: formatNumber(data.votes || 0),
            videos: data.videos || 0,
            isFollowing: false,
            isPrivate: false,
            balanceAmount: data.balance_amount || 0,
            accountDetails: data.account_details || null,
          };
          
          // Always update to ensure UI reflects latest changes (especially after profile edits)
          // Removed the comparison that was preventing updates when only displayName changed
          return newData;
        });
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
      try {
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          // No access token - navigate to login with a small delay to avoid navigation conflicts
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[PROFILE] Navigation error:', navError);
              // Fallback: try push instead
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[PROFILE] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return;
        }
        // Token exists - proceed with fetching user data
        fetchUserData(true);
      } catch (error) {
        console.error('[PROFILE] Error checking access token:', error);
        setIsLoadingUser(false);
      }
    };
    
    checkAccessToken();
  }, [router, fetchUserData]);

  // Set up interval to fetch user data every 10 seconds while on profile page
  useFocusEffect(
    useCallback(() => {
      const checkAndSetup = async () => {
        // Check for access token first
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          // No access token - navigate to login with a small delay to avoid navigation conflicts
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[PROFILE] Navigation error:', navError);
              // Fallback: try push instead
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[PROFILE] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return null;
        }

        // Initial fetch when page comes into focus (if not in full screen)
        // Always refetch to ensure we have the latest data (e.g., after editing profile)
        // Fetch immediately when screen comes into focus to get latest data
        if (fullScreenIndex === null) {
          // Fetch immediately - no delay needed as useFocusEffect already handles timing
          fetchUserData(false);
        }

        // Set up interval to fetch every 10 seconds (only if not in full screen)
        const intervalId = setInterval(() => {
          // Don't fetch if a video is playing in full screen
          if (fullScreenIndex === null) {
            fetchUserData(false);
          }
        }, 10000); // 10 seconds

        // Return cleanup function
        return () => {
          console.log('[PROFILE] Clearing interval');
          clearInterval(intervalId);
        };
      };

      let cleanupFn: (() => void) | null = null;
      checkAndSetup().then((cleanup) => {
        if (cleanup) cleanupFn = cleanup;
      });

      return () => {
        if (cleanupFn) cleanupFn();
      };
    }, [router, fetchUserData, fullScreenIndex])
  );

  // Fetch voted/saved videos when tab changes
  useEffect(() => {
    if (activeTab === 'Voted' && votedVideos.length === 0 && !isLoadingVoted) {
      fetchVotedVideos(0, false);
    } else if (activeTab === 'Saved' && savedVideos.length === 0 && !isLoadingSaved) {
      fetchSavedVideos(0, false);
    }
  }, [activeTab]);

  // Fetch voted videos
  const fetchVotedVideos = async (offset: number = 0, append: boolean = false) => {
    try {
      setIsLoadingVoted(true);
      
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        return;
      }

      const url = `${buildApiUrl('api/activites/votes/')}?limit=9&offset=${offset}`;
      
      const response = await fetchWithAuth(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        let data;
        try {
          data = await response.json();
        } catch (jsonError) {
          console.error('[PROFILE] Error parsing voted videos JSON:', jsonError);
          return;
        }
        
        if (data.data && data.data.length > 0) {
          const formatNumber = (num: number): string => {
            if (num >= 1000000) {
              return `${(num / 1000000).toFixed(1)}M`;
            } else if (num >= 1000) {
              return `${(num / 1000).toFixed(1)}K`;
            }
            return num.toString();
          };

          const mappedVideos: VideoItem[] = data.data.map((item: any) => {
            const post = item.post;
            if (!post) return null;
            
            const thumbnailUrl = post.thumbnail 
              ? convertGsUrlToHttps(buildStorageUrl(post.thumbnail))
              : '';
            const videoUrl = post.hls_media 
              ? convertGsUrlToHttps(buildStorageUrl(post.hls_media))
              : buildStorageUrl(post.source_media);
            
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
              username: post.user_info ? `@${post.user_info.user_name}` : '@user',
              caption: post.description || '',
              countryFlag: post.user_info ? getCountryFlag(post.user_info.country) : undefined,
              categoryName: post.category_info ? post.category_info.name : undefined,
              sourceMediaUrl: post.source_media ? convertGsUrlToHttps(buildStorageUrl(post.source_media)) : undefined,
            };
          }).filter((video: VideoItem | null) => video !== null) as VideoItem[];

          if (append) {
            setVotedVideos(prev => [...prev, ...mappedVideos]);
          } else {
            setVotedVideos(mappedVideos);
          }

          setVotedOffset(offset + mappedVideos.length);
          setHasMoreVoted(mappedVideos.length === 9);
        } else {
          setHasMoreVoted(false);
        }
      }
    } catch (error) {
      console.error('Error fetching voted videos:', error);
    } finally {
      setIsLoadingVoted(false);
    }
  };

  // Fetch saved videos
  const fetchSavedVideos = async (offset: number = 0, append: boolean = false) => {
    try {
      setIsLoadingSaved(true);
      
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        return;
      }

      const url = `${buildApiUrl('api/activites/saves/')}?limit=9&offset=${offset}`;
      
      const response = await fetchWithAuth(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        let data;
        try {
          data = await response.json();
        } catch (jsonError) {
          console.error('[PROFILE] Error parsing saved videos JSON:', jsonError);
          return;
        }
        
        if (data.data && data.data.length > 0) {
          const formatNumber = (num: number): string => {
            if (num >= 1000000) {
              return `${(num / 1000000).toFixed(1)}M`;
            } else if (num >= 1000) {
              return `${(num / 1000).toFixed(1)}K`;
            }
            return num.toString();
          };

          const mappedVideos: VideoItem[] = data.data.map((item: any) => {
            const post = item.post;
            if (!post) return null;
            
            const thumbnailUrl = post.thumbnail 
              ? convertGsUrlToHttps(buildStorageUrl(post.thumbnail))
              : '';
            const videoUrl = post.hls_media 
              ? convertGsUrlToHttps(buildStorageUrl(post.hls_media))
              : buildStorageUrl(post.source_media);
            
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
              username: post.user_info ? `@${post.user_info.user_name}` : '@user',
              caption: post.description || '',
              countryFlag: post.user_info ? getCountryFlag(post.user_info.country) : undefined,
              categoryName: post.category_info ? post.category_info.name : undefined,
              sourceMediaUrl: post.source_media ? convertGsUrlToHttps(buildStorageUrl(post.source_media)) : undefined,
            };
          }).filter((video: VideoItem | null) => video !== null) as VideoItem[];

          if (append) {
            setSavedVideos(prev => [...prev, ...mappedVideos]);
          } else {
            setSavedVideos(mappedVideos);
          }

          setSavedOffset(offset + mappedVideos.length);
          setHasMoreSaved(mappedVideos.length === 9);
        } else {
          setHasMoreSaved(false);
        }
      }
    } catch (error) {
      console.error('Error fetching saved videos:', error);
    } finally {
      setIsLoadingSaved(false);
    }
  };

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
        let data: PostsResponse;
        try {
          data = await response.json();
        } catch (jsonError) {
          console.error('[PROFILE] Error parsing posts JSON:', jsonError);
          if (showLoading) {
            setIsLoadingPosts(false);
          }
          return;
        }
        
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
            const videoUrl = post.hls_media 
              ? convertGsUrlToHttps(buildStorageUrl(post.hls_media))
              : buildStorageUrl(post.source_media);
            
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
              username: `@${post.user_info.user_name}`,
              caption: post.description || '',
              countryFlag: getCountryFlag(post.user_info.country),
              categoryName: post.category_info.name,
              sourceMediaUrl: post.source_media ? convertGsUrlToHttps(buildStorageUrl(post.source_media)) : undefined,
            };
          });

          if (append) {
            setProfileVideos(prev => [...prev, ...mappedVideos]);
          } else {
            // Only update if data actually changed to prevent unnecessary re-renders
            setProfileVideos(prev => {
              // Check if the data is actually different
              if (prev.length === mappedVideos.length) {
                const hasChanges = prev.some((oldVideo, index) => {
                  const newVideo = mappedVideos[index];
                  return !newVideo || oldVideo.id !== newVideo.id || 
                         oldVideo.votes !== newVideo.votes ||
                         oldVideo.comments !== newVideo.comments ||
                         oldVideo.saves !== newVideo.saves;
                });
                
                // If no changes, return previous array to prevent re-render
                if (!hasChanges) {
                  return prev;
                }
              }
              
              // Data changed, update with new array
              return mappedVideos;
            });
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

  // Quietly refresh posts without showing loader
  const refreshPostsQuietly = useCallback(async () => {
    await fetchUserPosts(0, false, false);
  }, []);

  // Refresh posts quietly when screen comes into focus (after first load)
  useFocusEffect(
    useCallback(() => {
      const checkAndRefresh = async () => {
        // Check for access token first
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          // No access token - navigate to login with a small delay to avoid navigation conflicts
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[PROFILE] Navigation error:', navError);
              // Fallback: try push instead
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[PROFILE] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return;
        }

        // Skip on first load - that's handled by useEffect above
        if (isFirstLoad.current) {
          return;
        }

        // Don't refresh if a video is playing in full screen
        if (fullScreenIndex !== null) {
          return;
        }

        // Also refresh posts quietly
        refreshPostsQuietly();
      };

      checkAndRefresh();
    }, [router, refreshPostsQuietly, fullScreenIndex])
  );

  // Set up interval to fetch posts every 20 seconds while on profile page
  useFocusEffect(
    useCallback(() => {
      const checkAndSetup = async () => {
        // Check for access token first
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          return null;
        }

        // Fetch posts immediately when page comes into focus (only if not in full screen)
        if (fullScreenIndex === null) {
          refreshPostsQuietly();
        }

        // Set up interval to fetch posts every 20 seconds
        const intervalId = setInterval(() => {
          // Don't refresh if a video is playing in full screen
          if (fullScreenIndex === null) {
            refreshPostsQuietly();
          }
        }, 20000); // 20 seconds

        // Return cleanup function
        return () => {
          clearInterval(intervalId);
        };
      };

      let cleanupFn: (() => void) | null = null;
      checkAndSetup().then((cleanup) => {
        if (cleanup) cleanupFn = cleanup;
      });

      return () => {
        if (cleanupFn) cleanupFn();
      };
    }, [router, refreshPostsQuietly, fullScreenIndex])
  );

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

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('[PROFILE] Error parsing refresh user data JSON:', jsonError);
        return;
      }

      if (response.ok) {
        const displayName = data.first_name && data.last_name 
          ? `${data.first_name} ${data.last_name}`.trim()
          : data.first_name || data.last_name || '...';
        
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

        setUserData(prevData => {
          const newData = {
            ...prevData,
            username: data.user_name || '',
            displayName: displayName,
            profilePicture: profilePictureUrl,
            bio: data.bio || '',
            website: data.website || '',
            followers: formatNumber(data.followers || 0),
            following: formatNumber(data.following || 0),
            votes: formatNumber(data.votes || 0),
            videos: data.videos || 0,
            balanceAmount: data.balance_amount || 0,
            accountDetails: data.account_details || null,
          };
          
          // Only update if data actually changed to prevent unnecessary re-renders
          if (prevData.id === newData.id &&
              prevData.username === newData.username &&
              prevData.bio === newData.bio &&
              prevData.website === newData.website &&
              prevData.followers === newData.followers &&
              prevData.following === newData.following &&
              prevData.votes === newData.votes &&
              prevData.videos === newData.videos &&
              prevData.balanceAmount === newData.balanceAmount) {
            return prevData; // Return previous data to prevent re-render
          }
          
          return newData;
        });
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
    website: { color: isDark ? '#20D5EC' : '#20D5EC' },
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
                <Text style={styles.videoStatText}>VOTE</Text>
                <Text style={styles.videoStatText}>{video.votes}</Text>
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
    const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const hasInitiatedPlayRef = useRef(false);
    const isManuallyPausedRef = useRef(false);
    const fullScreenInsets = useSafeAreaInsets();
    const [showShareModal, setShowShareModal] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    
    // Always use HLS directly - no caching, no MP4 conversion
    // Convert gs:// URLs to HTTPS for direct HLS streaming
    const hlsUrl = item.videoUrl ? convertGsUrlToHttps(item.videoUrl) : '';
    
    const player = useVideoPlayer(hlsUrl || '', (player) => {
      if (player) {
        player.loop = true;
        player.muted = false;
      }
    });

    // Reset play state ONLY when video item changes (not during buffering)
    // CRITICAL: Only reset when item.id changes, not when isActive changes
    // This prevents resetting during buffering which would cause the video to restart
    const lastVideoIdRef = useRef<string | null>(null);
    useEffect(() => {
      if (lastVideoIdRef.current !== item.id) {
        lastVideoIdRef.current = item.id;
        hasInitiatedPlayRef.current = false;
        isManuallyPausedRef.current = false;
      }
    }, [item.id]);

    // BULLETPROOF play/pause handler - matches index.tsx exactly
    // CRITICAL: Only call play() on initial start, never when resuming from buffering
    // The player will automatically resume from the same position when buffering completes
    useEffect(() => {
      if (!player || typeof player.play !== 'function') return;
      
      if (isActive && !isManuallyPausedRef.current) {
        // Try to play immediately if player is ready
        if (player.status === 'readyToPlay' && !hasInitiatedPlayRef.current) {
          try {
            player.muted = false;
            player.play();
            setIsPlaying(true);
            hasInitiatedPlayRef.current = true;
          } catch (error) {
            hasInitiatedPlayRef.current = false; // Reset so listener can try again
          }
        }
        
        // ALWAYS set up listener - this catches when player becomes ready
        // CRITICAL: Only add listener if we haven't already initiated play to prevent accumulation
        if (!hasInitiatedPlayRef.current) {
          const subscription = player.addListener('statusChange', (status: any) => {
            const stillActive = fullScreenIndex === index;
            
            if (status.status === 'readyToPlay' && 
                stillActive && 
                !isManuallyPausedRef.current && 
                !hasInitiatedPlayRef.current) {
              try {
                if (player && typeof player.play === 'function') {
                  player.muted = false;
                  player.play();
                  setIsPlaying(true);
                  hasInitiatedPlayRef.current = true;
                  // Remove listener after successful play to prevent accumulation
                  subscription.remove();
                }
              } catch (error) {
                hasInitiatedPlayRef.current = false; // Reset on error
              }
            }
          });
          
          return () => {
            try {
              subscription?.remove();
            } catch (error) {
              // Subscription already removed
            }
          };
        }
      } else if (!isActive && isPlaying) {
        // Video should be paused when not active
        try {
          if (player && typeof player.pause === 'function') {
            player.pause();
            player.muted = true;
            setIsPlaying(false);
            hasInitiatedPlayRef.current = false;
          }
        } catch (error) {
          // Ignore pause errors
        }
      }
    }, [player, index, isActive, isPlaying, fullScreenIndex]);

    // Toggle play/pause on tap
    const togglePlayPause = () => {
      if (!player || typeof player.play !== 'function') return;
      
      try {
        if (isPlaying) {
          if (typeof player.pause === 'function') {
            player.pause();
            player.muted = true;
            setIsPlaying(false);
            isManuallyPausedRef.current = true;
            hasInitiatedPlayRef.current = false;
          }
        } else {
          player.muted = false;
          player.play();
          setIsPlaying(true);
          isManuallyPausedRef.current = false;
          hasInitiatedPlayRef.current = true;
        }
      } catch (error) {
        // Ignore toggle errors - player might be released
        console.error('[PROFILE] Toggle play/pause error:', error);
      }
    };

    return (
      <View style={[styles.fullScreenItem, { height: windowDimensions.height }]}>
        <TouchableWithoutFeedback onPress={togglePlayPause}>
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {player && typeof player.play === 'function' ? (
              <VideoView
                player={player}
                style={styles.fullScreenVideo}
                contentFit="cover"
                nativeControls={false}
                allowsFullscreen={false}
              />
            ) : (
              <View style={styles.fullScreenVideo} />
            )}
            
            {!isPlaying && (
              <View style={styles.fullScreenPlayIconOverlay} pointerEvents="none">
                <Ionicons name="play" size={80} color="rgba(255,255,255,0.9)" />
              </View>
            )}
          </View>
        </TouchableWithoutFeedback>
        
        <View style={styles.fullScreenNavBar} pointerEvents="box-none">
          <Pressable style={styles.fullScreenBackButton} onPress={closeFullScreen}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.fullScreenActionButtons} pointerEvents="box-none">
          <Pressable 
            style={styles.fullScreenActionButton}
            onPress={async () => {
              try {
                const token = await AsyncStorage.getItem('accessToken');
                if (!token) {
                  router.replace('/auth/sign_in');
                  return;
                }
                // TODO: Implement vote functionality for profile videos
                Alert.alert('Info', 'Vote functionality coming soon');
              } catch (error) {
                console.error('[PROFILE] Error checking token for vote:', error);
                router.replace('/auth/sign_in');
              }
            }}
          >
            <Text style={styles.fullScreenVoteText}>VOTE</Text>
            <Text style={styles.fullScreenActionCount}>{item.votes}</Text>
          </Pressable>
          <Pressable 
            style={styles.fullScreenActionButton}
            onPress={async () => {
              try {
                const token = await AsyncStorage.getItem('accessToken');
                if (!token) {
                  router.replace('/auth/sign_in');
                  return;
                }
                // TODO: Implement comment functionality for profile videos
                Alert.alert('Info', 'Comment functionality coming soon');
              } catch (error) {
                console.error('[PROFILE] Error checking token for comment:', error);
                router.replace('/auth/sign_in');
              }
            }}
          >
            <Ionicons name="chatbubble" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.comments}</Text>
          </Pressable>
          <Pressable 
            style={styles.fullScreenActionButton}
            onPress={async () => {
              try {
                const token = await AsyncStorage.getItem('accessToken');
                if (!token) {
                  router.replace('/auth/sign_in');
                  return;
                }
                // TODO: Implement save functionality for profile videos
                Alert.alert('Info', 'Save functionality coming soon');
              } catch (error) {
                console.error('[PROFILE] Error checking token for save:', error);
                router.replace('/auth/sign_in');
              }
            }}
          >
            <FontAwesome name="bookmark" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.saves}</Text>
          </Pressable>
          <Pressable 
            style={styles.fullScreenActionButton}
            onPress={() => setShowShareModal(true)}
          >
            <Feather name="share" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.shares}</Text>
          </Pressable>
        </View>
        <View style={[styles.fullScreenBottomContent, { paddingBottom: Math.max(fullScreenInsets.bottom, Platform.OS === 'android' ? 16 : 20) }]} pointerEvents="box-none">
          <View style={styles.fullScreenUserInfo}>
            {/* Country flag above username */}
            {item.countryFlag && (
              <View style={styles.fullScreenFlagContainer}>
                <Text style={styles.fullScreenFlagEmoji}>{item.countryFlag}</Text>
              </View>
            )}
            <Text style={styles.fullScreenUsername}>{item.username}</Text>
            <View style={styles.fullScreenCaptionContainer}>
              {!isCaptionExpanded ? (
                <View style={styles.fullScreenCaptionRow}>
                  <Text 
                    style={styles.fullScreenCaption}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {item.caption}
                  </Text>
                  {item.caption.length > 50 && (
                    <Pressable onPress={() => setIsCaptionExpanded(true)} pointerEvents="auto">
                      <Text style={styles.fullScreenSeeMoreText}> see more</Text>
                    </Pressable>
                  )}
                </View>
              ) : (
                <View>
                  <Text style={styles.fullScreenCaption}>
                    {item.caption}
                  </Text>
                  <Pressable onPress={() => setIsCaptionExpanded(false)} pointerEvents="auto">
                    <Text style={styles.fullScreenSeeMoreText}>see less</Text>
                  </Pressable>
                </View>
              )}
            </View>
            {item.categoryName && (
              <View style={styles.fullScreenCategoryInfo}>
                <Text style={styles.fullScreenCategoryText}>{item.categoryName}</Text>
              </View>
            )}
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
                      const shareUrl = item.videoUrl || '';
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
                      const shareUrl = item.videoUrl || '';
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
                    if (!downloadUrl && item.videoUrl?.includes('.m3u8')) {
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
                        
                        const hlsUrl = item.videoUrl || '';
                        const outputPath = `${FileSystem.documentDirectory}video_${item.id}_${Date.now()}.mp4`;
                        
                        // FFmpeg command to convert HLS to MP4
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
                              router.replace('/auth/sign_in');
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

                            let responseData;
                            try {
                              responseData = await response.json();
                            } catch (jsonError) {
                              console.error('[PROFILE] Error parsing report response JSON:', jsonError);
                              Alert.alert('Error', 'Failed to report video. Please try again.');
                              return;
                            }

                            if (response.ok) {
                              Alert.alert('Success', 'Video reported successfully');
                              setShowShareModal(false);
                            } else {
                              Alert.alert('Error', 'Failed to report video. Please try again.');
                            }
                          } catch (error) {
                            console.error('[PROFILE] Error reporting video:', error);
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

  const renderFullScreenItem = ({ item, index }: { item: typeof profileVideos[0], index: number }) => {
    return <FullScreenVideoItem item={item} index={index} />;
  };

  const renderVotedContent = () => {
    if (isLoadingVoted && votedVideos.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
        </View>
      );
    }

    if (votedVideos.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="checkmark-circle-outline" size={64} color={isDark ? '#666' : '#666'} />
          <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No voted videos yet</Text>
          <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Videos you vote for will appear here</Text>
        </View>
      );
    }

    return (
      <View style={styles.videoGrid}>
        {votedVideos.map((video, index) => (
          <Pressable 
            key={video.id} 
            style={styles.videoItem}
            onPress={() => {
              // Set voted videos as profileVideos for full screen navigation
              setProfileVideos(votedVideos);
              openFullScreen(index);
            }}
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
                <Text style={styles.videoStatText}>VOTE</Text>
                <Text style={styles.videoStatText}>{video.votes}</Text>
              </View>
            </View>
          </Pressable>
        ))}
        {hasMoreVoted && (
          <Pressable style={styles.loadMoreButton} onPress={() => fetchVotedVideos(votedOffset, true)}>
            {isLoadingVoted ? (
              <ActivityIndicator size="small" color="#20D5EC" />
            ) : (
              <Text style={styles.loadMoreText}>Load More</Text>
            )}
          </Pressable>
        )}
      </View>
    );
  };

  const renderSavedContent = () => {
    if (isLoadingSaved && savedVideos.length === 0) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
        </View>
      );
    }

    if (savedVideos.length === 0) {
      return (
        <View style={styles.emptyState}>
          <FontAwesome name="bookmark-o" size={64} color={isDark ? '#666' : '#666'} />
          <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No saved videos</Text>
          <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Save videos to watch later</Text>
        </View>
      );
    }

    return (
      <View style={styles.videoGrid}>
        {savedVideos.map((video, index) => (
          <Pressable 
            key={video.id} 
            style={styles.videoItem}
            onPress={() => {
              // Set saved videos as profileVideos for full screen navigation
              setProfileVideos(savedVideos);
              openFullScreen(index);
            }}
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
                <Text style={styles.videoStatText}>VOTE</Text>
                <Text style={styles.videoStatText}>{video.votes}</Text>
              </View>
            </View>
          </Pressable>
        ))}
        {hasMoreSaved && (
          <Pressable style={styles.loadMoreButton} onPress={() => fetchSavedVideos(savedOffset, true)}>
            {isLoadingSaved ? (
              <ActivityIndicator size="small" color="#20D5EC" />
            ) : (
              <Text style={styles.loadMoreText}>Load More</Text>
            )}
          </Pressable>
        )}
      </View>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'Videos':
        return renderVideoGrid();
      case 'Voted':
        return renderVotedContent();
      case 'Saved':
        return renderSavedContent();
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
            {userData.displayName || '...'}
          </Text>

          {/* Stats Cards - Modern Card Design */}
          <View style={styles.statsCardsContainer}>
            <View style={[styles.statCard, dynamicStyles.statCard]}>
              <Ionicons name="videocam" size={20} color="#20D5EC" />
              <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.videos}</Text>
              <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Videos</Text>
            </View>
            <Pressable 
              style={[styles.statCard, dynamicStyles.statCard]}
              onPress={() => router.push('/followers')}
            >
              <Ionicons name="people" size={20} color="#20D5EC" />
              <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.followers}</Text>
              <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Followers</Text>
            </Pressable>
            <Pressable 
              style={[styles.statCard, dynamicStyles.statCard]}
              onPress={() => router.push('/following')}
            >
              <Ionicons name="person-add" size={20} color="#20D5EC" />
              <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.following}</Text>
              <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Following</Text>
            </Pressable>
            <View style={[styles.statCard, dynamicStyles.statCard]}>
              <Ionicons name="checkmark-circle" size={20} color="#20D5EC" />
              <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.votes || '0'}</Text>
              <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Votes</Text>
            </View>
          </View>

          {/* Bio Section */}
          {userData.bio && (
            <View style={styles.bioSection}>
              <Text style={[styles.bio, dynamicStyles.bio]}>{userData.bio}</Text>
            </View>
          )}

          {/* Website Section */}
          {userData.website && (
            <View style={styles.websiteSection}>
              <Ionicons name="link-outline" size={16} color="#20D5EC" style={styles.websiteIcon} />
              <Text style={[styles.website, dynamicStyles.website]}>
                {userData.website}
              </Text>
            </View>
          )}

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
            {/* Sponsor-specific menu items */}
            {isSponsor && (
              <>
                <Pressable 
                  style={styles.menuItem}
                  onPress={() => {
                    setShowMenuModal(false);
                    router.push({ pathname: '/sponsor/edit-profile' as any });
                  }}
                >
                  <Ionicons name="business-outline" size={22} color={isDark ? '#fff' : '#000'} />
                  <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Edit Company Profile</Text>
                </Pressable>
                <Pressable 
                  style={styles.menuItem}
                  onPress={() => {
                    setShowMenuModal(false);
                    router.push({ pathname: '/sponsor/plans' as any });
                  }}
                >
                  <Ionicons name="card-outline" size={22} color={isDark ? '#fff' : '#000'} />
                  <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Manage Plans</Text>
                </Pressable>
                <Pressable 
                  style={styles.menuItem}
                  onPress={() => {
                    setShowMenuModal(false);
                    router.push({ pathname: '/sponsor/analytics' as any });
                  }}
                >
                  <Ionicons name="stats-chart-outline" size={22} color={isDark ? '#fff' : '#000'} />
                  <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Analytics</Text>
                </Pressable>
                <Pressable 
                  style={styles.menuItem}
                  onPress={() => {
                    setShowMenuModal(false);
                    router.push({ pathname: '/sponsor/dashboard' as any });
                  }}
                >
                  <Ionicons name="grid-outline" size={22} color={isDark ? '#fff' : '#000'} />
                  <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Dashboard</Text>
                </Pressable>
                {/* Separator */}
                <View style={[styles.menuSeparator, { borderTopColor: isDark ? '#333' : '#f0f0f0' }]} />
              </>
            )}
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
                router.push({ pathname: '/feedback' as any });
              }}
            >
              <Ionicons name="chatbubble-outline" size={22} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Feedback</Text>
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
                    // Call logout API endpoint
                    try {
                      await fetchWithAuth(buildApiUrl('/api/user/logout/'), {
                        method: 'POST',
                        headers: {
                          'accept': 'application/json',
                        },
                      });
                    } catch (logoutError) {
                      // Continue with logout even if API call fails
                      console.error('Error calling logout API:', logoutError);
                    }
                    
                    // Clear all AsyncStorage data
                    await AsyncStorage.clear();
                    console.log('All storage data cleared');
                    // Navigate to sign in page
                    router.replace('/auth/sign_in');
                  } catch (error) {
                    console.error('Error during logout:', error);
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
  websiteSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: Platform.OS === 'android' ? 12 : 16,
    paddingHorizontal: Platform.OS === 'android' ? 2 : 4,
  },
  websiteIcon: {
    marginRight: 6,
  },
  website: {
    fontSize: Platform.OS === 'android' ? 12 : 14,
    color: '#20D5EC',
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
  },
  fullScreenPlayIconOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    pointerEvents: 'none',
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
  fullScreenBottomContent: {
    position: 'absolute',
    left: 12,
    right: 80,
    zIndex: 10,
    bottom: 0,
  },
  fullScreenUserInfo: {
    marginBottom: 12,
  },
  fullScreenFlagContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  fullScreenFlagEmoji: {
    fontSize: 14,
  },
  fullScreenUsername: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    marginBottom: Platform.OS === 'android' ? 4 : 6,
  },
  fullScreenCaptionContainer: {
    marginBottom: Platform.OS === 'android' ? 4 : 6,
  },
  fullScreenCaptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  fullScreenCaption: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 12 : 14,
    lineHeight: Platform.OS === 'android' ? 16 : 18,
    flexShrink: 1,
  },
  fullScreenSeeMoreText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 12 : 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  fullScreenCategoryInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  fullScreenCategoryText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 11 : 13,
    fontWeight: '500',
  },
  fullScreenBottomStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 0,
    paddingBottom: Platform.OS === 'ios' ? 20 : 16,
    backgroundColor: 'transparent',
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
  fullScreenVoteText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 16 : 18,
    fontWeight: '700',
    letterSpacing: 0.5,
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
    paddingBottom: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#333',
    marginBottom: 15,
  },
  shareModalTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  shareOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 15,
  },
  shareOption: {
    alignItems: 'center',
    gap: 6,
  },
  shareOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareOptionText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
  },
  shareModalDivider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 15,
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
    marginTop: 10,
  },
  shareActionButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});