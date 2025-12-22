import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth } from '@/constants/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Feather, FontAwesome, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, GestureResponderEvent, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
  images?: PostImage[] | null;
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
  mediaType: 'video' | 'image';
  videoUrl?: string;
  hlsUrl?: string;
  mp4Url?: string;
  images?: string[];
  username: string;
  user_name: string;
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
  countryFlag?: string;
  categoryName?: string;
  sourceMediaUrl?: string; // Original MP4 source media URL for downloading
}

const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  } else if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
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

export default function CategoryVideosScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ categoryId: string; categoryName: string }>();
  const categoryId = params.categoryId ? parseInt(params.categoryId, 10) : null;
  const categoryName = params.categoryName || 'Category';
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const [videoData, setVideoData] = useState<VideoItem[]>([]);
  const [isLoadingVideos, setIsLoadingVideos] = useState(true);
  const [postsOffset, setPostsOffset] = useState(0);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [currentUserUsername, setCurrentUserUsername] = useState<string | null>(null);
  
  // Calculate bottom nav bar height (for positioning action buttons and bottom content)
  const bottomNavBarHeight = Platform.OS === 'ios' ? 40 + insets.bottom : 20 + insets.bottom;
  // Calculate header height (for video container)
  const headerHeight = Platform.OS === 'ios' ? 44 + insets.top : 56;
  // Total height to subtract from screen for video container
  const navBarHeight = headerHeight + bottomNavBarHeight;

  // Get current user username
  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const userData = await AsyncStorage.getItem('userData');
        if (userData) {
          const parsed = JSON.parse(userData);
          setCurrentUserUsername(parsed.user_name || null);
        }
      } catch (error) {
        console.error('Error getting current user:', error);
      }
    };
    getCurrentUser();
  }, []);

  // Fetch category videos
  const fetchCategoryVideos = async (offset: number = 0, append: boolean = false) => {
    if (!categoryId) return;

    try {
      if (!append) {
        setIsLoadingVideos(true);
      } else {
        setIsLoadingMore(true);
      }

      const token = await AsyncStorage.getItem('accessToken');
      const url = `${buildApiUrl(`api/activites/posts/categories/${categoryId}/`)}?limit=6&offset=${offset}`;
      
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

      const data: PostsResponse = await response.json();

      if (response.ok && data.data) {
        const mappedVideos: VideoItem[] = data.data.map((post) => {
          const isImagePost = post.images && post.images.length > 0;
          
          if (isImagePost) {
            const imageUrls = post.images!.map(img => buildStorageUrl(img.base.trim()));
            
            return {
              id: post.id.toString(),
              userId: post.user_id.toString(),
              videoUrl: '',
              username: `@${post.user_info.user_name}`,
              user_name: post.user_info.user_name,
              caption: post.description || '',
              likes: formatNumber(post.likes),
              comments: formatNumber(post.comments),
              saves: formatNumber(post.saves),
              votes: formatNumber(post.votes),
              music: 'Original Sound',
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
            const hlsUrl = post.hls_media ? buildStorageUrl(post.hls_media) : null;
            const mp4Url = post.source_media ? buildStorageUrl(post.source_media) : null;
            const videoUrl = hlsUrl || mp4Url || '';
            
            return {
              id: post.id.toString(),
              userId: post.user_id.toString(),
              videoUrl: videoUrl,
              hlsUrl: hlsUrl || undefined,
              mp4Url: mp4Url || undefined,
              username: `@${post.user_info.user_name}`,
              user_name: post.user_info.user_name,
              caption: post.description || '',
              likes: formatNumber(post.likes),
              comments: formatNumber(post.comments),
              saves: formatNumber(post.saves),
              votes: formatNumber(post.votes),
              music: 'Original Sound',
              profilePicture: post.user_info.profile_picture ? buildStorageUrl(post.user_info.profile_picture) : undefined,
              liked: post.liked || false,
              saved: post.saved || false,
              voted: post.voted || false,
              followed: post.followed || false,
              mediaType: 'video' as const,
              countryFlag: getCountryFlag(post.user_info.country),
              categoryName: post.category_info.name,
              sourceMediaUrl: post.source_media ? convertGsUrlToHttps(buildStorageUrl(post.source_media)) : undefined,
            };
          }
        });

        if (append) {
          setVideoData(prev => [...prev, ...mappedVideos]);
        } else {
          setVideoData(mappedVideos);
        }

        setPostsOffset(offset + 6);
        setHasMorePosts(mappedVideos.length === 6);
      }
    } catch (error) {
      console.error('Error fetching category videos:', error);
    } finally {
      setIsLoadingVideos(false);
      setIsLoadingMore(false);
    }
  };

  // Initial load
  useEffect(() => {
    if (categoryId) {
      fetchCategoryVideos(0, false);
    }
  }, [categoryId]);

  const VideoItem = ({ item, index, navBarHeight, headerHeight }: { item: VideoItem, index: number, navBarHeight: number, headerHeight: number }) => {
    const router = useRouter();
    const [isPlaying, setIsPlaying] = useState(false);
    const [isSaved, setIsSaved] = useState(item.saved || false);
    const [isVoted, setIsVoted] = useState(item.voted || false);
    const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
    const [saves, setSaves] = useState(item.saves);
    const [votes, setVotes] = useState(item.votes);
    const [showComments, setShowComments] = useState(false);
    const [comments, setComments] = useState<any[]>([]);
    const [isLoadingComments, setIsLoadingComments] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [isPostingComment, setIsPostingComment] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const imageCarouselRef = useRef<FlatList>(null);
    const imageScrollStartX = useRef<number | null>(null);
    const [showShareModal, setShowShareModal] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    
    const isImagePost = item.mediaType === 'image';
    const videoSource = useRef<string>(item.videoUrl || '');
    const player = !isImagePost ? useVideoPlayer(videoSource.current || '', (player) => {
      player.loop = true;
      player.muted = false;
    }) : null;

    // Video container should fill the entire screen minus header
    const containerHeight = height - headerHeight;

    // Handle play/pause based on focus
    useEffect(() => {
      if (!isImagePost && player) {
        try {
          if (isFocused && index === currentVideoIndex) {
            player.play();
            setIsPlaying(true);
          } else {
            player.pause();
            setIsPlaying(false);
          }
        } catch (error) {
          // Player might be released, ignore
          console.error('[CATEGORY-VIDEOS] Player error:', error);
        }
      }
      
      return () => {
        // Cleanup: pause player when component unmounts
        try {
          if (!isImagePost && player) {
            player.pause();
          }
        } catch (error) {
          // Player already released, ignore
        }
      };
    }, [isFocused, currentVideoIndex, index, player, isImagePost]);

    const togglePlayPause = () => {
      if (!isImagePost && player) {
        try {
          // Check if player is still valid before using it
          if (!player || typeof player.play !== 'function') {
            return;
          }
          
          // On Android, check player state directly for more reliable behavior
          const currentlyPlaying = Platform.OS === 'android' 
            ? player.playing 
            : isPlaying;
          
          if (currentlyPlaying) {
            player.pause();
            setIsPlaying(false);
          } else {
            player.play();
            setIsPlaying(true);
          }
        } catch (error) {
          // Player might be released, ignore
          console.error('[CATEGORY-VIDEOS] Toggle play/pause error:', error);
        }
      }
    };

    const handleProfilePress = () => {
      router.push({
        pathname: '/user-profile',
        params: { userId: item.userId },
      });
    };

    const handleSave = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          router.replace('/auth/sign_in');
          return;
        }

        const newBookmarkedState = !isSaved;
        setIsSaved(newBookmarkedState);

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
              if (responseData.data.saves !== undefined) {
                setSaves(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotes(formatNumber(responseData.data.votes));
              }
            } else if (responseData.saves !== undefined) {
              setSaves(formatNumber(responseData.saves));
            } else {
              // Fallback: increment saves count
              const currentCount = parseFormattedNumber(saves);
              setSaves(formatNumber(currentCount + 1));
            }
          } else {
            console.log('[SAVE] Save failed:', response.status);
            setIsSaved(!newBookmarkedState);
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
              if (responseData.data.saves !== undefined) {
                setSaves(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotes(formatNumber(responseData.data.votes));
              }
            } else if (responseData.saves !== undefined) {
              // Fallback: if saves count is directly in response
              setSaves(formatNumber(responseData.saves));
            } else {
              // If response is just { "status": "saves deleted" }, 
              // decrement count optimistically
              const currentCount = parseFormattedNumber(saves);
              if (currentCount > 0) {
                setSaves(formatNumber(currentCount - 1));
              }
            }
          } else {
            console.log('[SAVE] Unsave failed:', response.status);
            setIsSaved(!newBookmarkedState);
          }
        }
      } catch (error) {
        setIsSaved(!isSaved);
      }
    };

    const handleVote = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          router.replace('/auth/sign_in');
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
              if (responseData.data.saves !== undefined) {
                setSaves(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotes(formatNumber(responseData.data.votes));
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
              if (responseData.data.saves !== undefined) {
                setSaves(formatNumber(responseData.data.saves));
              }
              if (responseData.data.votes !== undefined) {
                setVotes(formatNumber(responseData.data.votes));
              }
            } else if (responseData.votes !== undefined) {
              // Fallback: if votes count is directly in response
              setVotes(formatNumber(responseData.votes));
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

    const fetchComments = async (offset: number = 0, append: boolean = false) => {
      try {
        setIsLoadingComments(true);
        const token = await AsyncStorage.getItem('accessToken');
        
        const endpoint = token 
          ? `api/activites/comments/${item.id}/`
          : `api/activites/comments/open/${item.id}/`;
        
        const commentsLimit = 10;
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
          const data = await response.json();
          if (append) {
            setComments(prev => [...prev, ...data.data]);
          } else {
            setComments(data.data);
          }
        }
      } catch (error) {
        // Error fetching comments
      } finally {
        setIsLoadingComments(false);
      }
    };

    const handleCommentPress = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          router.replace('/auth/sign_in');
          return;
        }
        setShowComments(true);
        if (comments.length === 0) {
          fetchComments(0, false);
        }
      } catch (error) {
        console.error('[CATEGORY-VIDEOS] Error checking token for comments:', error);
        router.replace('/auth/sign_in');
      }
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
          router.replace('/auth/sign_in');
          return;
        }

        // Prepare request body
        const requestBody: { content: string; post_id: number } = {
          content: commentText.trim(),
          post_id: parseInt(item.id),
        };

        const response = await fetchWithAuth(buildApiUrl('api/activites/comments/'), {
          method: 'POST',
          headers: {
            'accept': 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });

        if (response.ok) {
          setCommentText('');
          // Refresh all comments
          fetchComments(0, false);
        } else {
          // Handle error
        }
      } catch (error) {
        // Handle error
      } finally {
        setIsPostingComment(false);
      }
    };

    const handleShare = () => {
      setShowShareModal(true);
    };

    const touchStartX = useRef<number | null>(null);
    const touchStartY = useRef<number | null>(null);

    const handleTouchStart = (e: GestureResponderEvent) => {
      touchStartX.current = e.nativeEvent.pageX;
      touchStartY.current = e.nativeEvent.pageY;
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
          if (Platform.OS === 'android' && !isImagePost) {
            togglePlayPause();
          }
        }
        
        touchStartX.current = null;
        touchStartY.current = null;
      }
    };

    return (
      <View 
        style={[styles.videoContainer, { height: containerHeight }]}
      >
        <Pressable
          onPress={isImagePost ? undefined : togglePlayPause}
          onTouchStart={isImagePost ? undefined : handleTouchStart}
          onTouchEnd={isImagePost ? undefined : handleTouchEnd}
          style={StyleSheet.absoluteFill}
          android_ripple={null}
          delayLongPress={800}
        >
            <View style={styles.videoWrapper} pointerEvents="box-none">
              {isImagePost && item.images && item.images.length > 0 ? (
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
                      imageScrollStartX.current = e.nativeEvent.contentOffset.x;
                    }}
                    onScrollEndDrag={(e) => {
                      if (imageScrollStartX.current !== null && item.images) {
                        const scrollEndX = e.nativeEvent.contentOffset.x;
                        const scrollStartIndex = Math.round(imageScrollStartX.current / width);
                        const scrollEndIndex = Math.round(scrollEndX / width);
                        
                        if (scrollStartIndex === scrollEndIndex) {
                          if (scrollStartIndex === item.images.length - 1) {
                            const scrollDiff = scrollEndX - imageScrollStartX.current;
                            if (scrollDiff < -30) {
                              handleProfilePress();
                            }
                          } else if (scrollStartIndex === 0) {
                            const scrollDiff = scrollEndX - imageScrollStartX.current;
                            if (scrollDiff > 30) {
                              handleProfilePress();
                            }
                          }
                        }
                        
                        imageScrollStartX.current = null;
                      }
                    }}
                    onMomentumScrollEnd={(e) => {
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
                <>
                  {videoSource.current && player && typeof player.play === 'function' ? (
                    <VideoView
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

                  {!isPlaying && (
                    <View style={styles.playIconOverlay} pointerEvents="none">
                      <Ionicons name="play" size={80} color="rgba(255,255,255,0.9)" />
                    </View>
                  )}
                </>
              )}
            </View>

            <View style={styles.overlay} pointerEvents="box-none">
              <View style={[styles.rightSidebar, { bottom: bottomNavBarHeight - 40 }]} pointerEvents="auto">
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
                          source={require('../assets/images/user.png')} 
                          style={{ width: 48, height: 48, borderRadius: 18 }}
                        />
                      )}
                    </View>
                  </Pressable>
                  {!item.followed && currentUserUsername && item.user_name !== currentUserUsername && (
                    <View style={styles.followButton}>
                      <Ionicons name="add" size={16} color="#fff" />
                    </View>
                  )}
                </View>

                <View style={styles.actionButtons}>
                  <Pressable 
                    style={styles.actionButton} 
                    onPress={handleVote}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Text style={[styles.voteText, isVoted && styles.voteTextActive]}>VOTE</Text>
                    <Text style={styles.actionCount}>{votes}</Text>
                  </Pressable>

                  <Pressable 
                    style={styles.actionButton} 
                    onPress={handleCommentPress}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="chatbubble" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
                    <Text style={styles.actionCount}>{item.comments}</Text>
                  </Pressable>

                  <Pressable 
                    style={styles.actionButton} 
                    onPress={handleSave}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <FontAwesome 
                      name="bookmark" 
                      size={Platform.OS === 'android' ? 24 : 28} 
                      color={isSaved ? "#FFD700" : "#fff"} 
                    />
                    <Text style={styles.actionCount}>{saves}</Text>
                  </Pressable>

                  <Pressable 
                    style={styles.actionButton}
                    onPress={handleShare}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather name="share" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
                    <Text style={styles.actionCount}>Share</Text>
                  </Pressable>

                  <Pressable style={styles.musicButton}>
                    <View style={styles.musicDisc} />
                  </Pressable>
                </View>
              </View>

              <View style={[styles.bottomContent, { bottom: bottomNavBarHeight - 40 }]} pointerEvents="box-none">
                {/* Image indicator - positioned above username */}
                {isImagePost && item.images && item.images.length > 1 && (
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
        </Pressable>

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

        {/* Comments Modal */}
        <Modal
          visible={showComments}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowComments(false)}
        >
          <KeyboardAvoidingView
            style={styles.modalContainer}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Comments</Text>
                <Pressable onPress={() => setShowComments(false)}>
                  <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
                </Pressable>
              </View>

              <ScrollView style={styles.commentsList}>
                {isLoadingComments ? (
                  <View style={styles.commentsLoadingContainer}>
                    <ActivityIndicator size="small" color="#20D5EC" />
                  </View>
                ) : comments.length === 0 ? (
                  <View style={styles.commentsEmptyContainer}>
                    <Text style={styles.commentsEmptyText}>No comments yet</Text>
                  </View>
                ) : (
                  comments.map((comment) => (
                    <View key={comment.id} style={styles.commentItem}>
                      <Image 
                        source={
                          comment.user_info?.profile_picture 
                            ? { uri: buildStorageUrl(comment.user_info.profile_picture) }
                            : require('../assets/images/user.png')
                        }
                        style={styles.commentAvatar}
                      />
                      <View style={styles.commentContent}>
                        <Text style={styles.commentUsername}>@{comment.user_info?.user_name || 'user'}</Text>
                        <Text style={styles.commentText}>{comment.content}</Text>
                      </View>
                    </View>
                  ))
                )}
              </ScrollView>

              <View style={styles.commentInputContainer}>
                <TextInput
                  style={styles.commentInput}
                  placeholder="Add a comment..."
                  placeholderTextColor="#999"
                  value={commentText}
                  onChangeText={setCommentText}
                  multiline
                />
                <Pressable
                  style={[styles.postCommentButton, !commentText.trim() && styles.postCommentButtonDisabled]}
                  onPress={handlePostComment}
                  disabled={!commentText.trim() || isPostingComment}
                >
                  {isPostingComment ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.postCommentText}>Post</Text>
                  )}
                </Pressable>
              </View>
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

  // Set navigation title and hide back button text
  useEffect(() => {
    navigation.setOptions({
      title: categoryName,
      headerBackTitle: '',
      headerBackTitleVisible: false,
      headerLeft: () => (
        <Pressable
          onPress={() => router.back()}
          style={{ marginLeft: Platform.OS === 'ios' ? 0 : 16 }}
        >
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </Pressable>
      ),
    });
  }, [categoryName, navigation, router]);

  return (
    <View style={styles.safeArea}>
      <View style={styles.container}>
        {isLoadingVideos ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#20D5EC" />
            <Text style={styles.loadingText}>Loading videos...</Text>
          </View>
        ) : videoData.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No videos available in this category</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={videoData}
            renderItem={({ item, index }) => <VideoItem item={item} index={index} navBarHeight={navBarHeight} headerHeight={headerHeight} />}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            snapToInterval={height - headerHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            contentContainerStyle={{ paddingTop: 0, paddingBottom: 0 }}
            ListHeaderComponent={null}
            removeClippedSubviews={false}
            onEndReached={() => {
              if (hasMorePosts && !isLoadingMore && !isLoadingVideos) {
                fetchCategoryVideos(postsOffset, true);
              }
            }}
            onEndReachedThreshold={0.5}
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
              length: height - headerHeight,
              offset: (height - headerHeight) * index,
              index,
            })}
          />
        )}
      </View>
    </View>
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
    marginTop: 0,
    paddingTop: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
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
  videoContainer: {
    width: width,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  videoWrapper: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  playIconOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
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
  imageIndicatorContainer: {
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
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
  imageIndicatorContainerAboveUsername: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    zIndex: 20,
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
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    flex: 1,
    backgroundColor: '#000',
    marginTop: 100,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  commentsList: {
    flex: 1,
    padding: 16,
  },
  commentsLoadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  commentsEmptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  commentsEmptyText: {
    color: '#999',
    fontSize: 14,
  },
  commentItem: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  commentContent: {
    flex: 1,
    gap: 4,
  },
  commentUsername: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  commentText: {
    color: '#fff',
    fontSize: 14,
  },
  commentInputContainer: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#333',
    gap: 12,
    alignItems: 'flex-end',
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 14,
    maxHeight: 100,
  },
  postCommentButton: {
    backgroundColor: '#20D5EC',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  postCommentButtonDisabled: {
    opacity: 0.5,
  },
  postCommentText: {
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

