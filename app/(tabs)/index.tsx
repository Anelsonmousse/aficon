import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps } from '@/constants/api';
import { useUpload } from '@/contexts/UploadContext';
import { Feather, FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEffect, useMemo, useRef, useState } from 'react';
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

interface PostUserInfo {
  user_name: string;
  first_name: string | null;
  last_name: string | null;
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
  media_type: string;
  source_media: string;
  hls_media: string | null;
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
  videoUrl: string;
  username: string;
  caption: string;
  likes: string;
  comments: string;
  saves: string;
  votes: string;
  music: string;
  profilePicture?: string;
}

// Helper function to format numbers
const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
};

export default function HomeScreen() {
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const flatListRef = useRef(null);
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { uploadStatus } = useUpload();
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress>({});
  const [cachedVideos, setCachedVideos] = useState<CachedVideos>({});
  const [preloadedVideos, setPreloadedVideos] = useState<CachedVideos>({});
  const preloadingRef = useRef(new Set<string>());
  const [videoData, setVideoData] = useState<VideoItem[]>([]);
  const [isLoadingVideos, setIsLoadingVideos] = useState(true);

 const [showSignUpModal, setShowSignUpModal] = useState(false);

  // Fetch posts from API
  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      setIsLoadingVideos(true);
      const token = await AsyncStorage.getItem('accessToken');
      
      if (!token) {
        setIsLoadingVideos(false);
        return;
      }

      const url = `${buildApiUrl('api/activites/posts/')}?limit=10&offset=0`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data: PostsResponse = await response.json();

      if (response.ok && data.data) {
        // Map API posts to video items
        const mappedVideos: VideoItem[] = data.data.map((post) => {
          // Use hls_media if available, otherwise use source_media
          const mediaPath = post.hls_media || post.source_media;
          const videoUrl = buildStorageUrl(mediaPath);
          
          return {
            id: post.id.toString(),
            userId: post.user_id.toString(),
            videoUrl: videoUrl,
            username: `@${post.user_info.user_name}`,
            caption: post.description || '',
            likes: formatNumber(post.likes),
            comments: formatNumber(post.comments),
            saves: formatNumber(post.saves),
            votes: formatNumber(post.votes),
            music: 'Original Sound',
            profilePicture: post.user_info.profile_picture ? buildStorageUrl(post.user_info.profile_picture) : undefined,
          };
        });

        setVideoData(mappedVideos);
      } else {
        console.error('Error fetching posts:', data);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setIsLoadingVideos(false);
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
  const navBarHeight = Platform.OS === 'ios' ? 40 + insets.bottom : 30 + insets.bottom;

  useEffect(() => {
    if (currentVideoIndex < videoData.length - 1) {
      const nextVideo = videoData[currentVideoIndex + 1];
      const isHlsStream = nextVideo.videoUrl.includes('.m3u8');
      
      // Don't preload HLS streams - they should be streamed directly
      if (isHlsStream) {
        return;
      }
      
      const isAlreadyPreloading = preloadingRef.current.has(nextVideo.id);
      const isAlreadyCached = cachedVideos[nextVideo.id] || preloadedVideos[nextVideo.id];
      
      if (!isAlreadyPreloading && !isAlreadyCached) {
        preloadingRef.current.add(nextVideo.id);
        preloadVideo(nextVideo);
      }
    }
  }, [currentVideoIndex]);

  const preloadVideo = async (video: VideoItem) => {
    try {
      const fileName = `${video.id}.mp4`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
      
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      if (fileInfo.exists) {
        setPreloadedVideos(prev => ({ ...prev, [video.id]: fileUri }));
        preloadingRef.current.delete(video.id);
        return;
      }

      // Convert gs:// URLs to HTTPS for downloading
      const videoUrl = convertGsUrlToHttps(video.videoUrl);

      const downloadResumable = FileSystem.createDownloadResumable(
        videoUrl,
        fileUri,
        {},
        (progress) => {
          const percent = progress.totalBytesWritten / progress.totalBytesExpectedToWrite;
          setDownloadProgress(prev => {
            const prevPercent = prev[video.id];
            if (!prevPercent || Math.abs(prevPercent - percent) > 0.05) {
              return { ...prev, [video.id]: percent };
            }
            return prev;
          });
        }
      );

      const result = await downloadResumable.downloadAsync();
      if (result) {
        setPreloadedVideos(prev => ({ ...prev, [video.id]: result.uri }));
        setCachedVideos(prev => ({ ...prev, [video.id]: result.uri }));
        setDownloadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[video.id];
          return newProgress;
        });
      }
      preloadingRef.current.delete(video.id);
    } catch (error) {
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

  const VideoItem = ({ item, index, navBarHeight }: { item: VideoItem, index: number, navBarHeight: number }) => {
    const router = useRouter();
    const [isPlaying, setIsPlaying] = useState(false);
    const [showSeekBar, setShowSeekBar] = useState(false);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [isBookmarked, setIsBookmarked] = useState(false);
    const [showCommentModal, setShowCommentModal] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [videoAspectRatio, setVideoAspectRatio] = useState<number | null>(null);
    const hideSeekBarTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const playTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const playerRef = useRef<any>(null);
    const lockedSourceRef = useRef<string | null>(null);
    const hasInitiatedPlayRef = useRef(false);
    const isManuallyPausedRef = useRef(false);
    const lastActiveIndexRef = useRef<number | null>(null);
    const touchStartX = useRef<number | null>(null);
    const touchStartY = useRef<number | null>(null);
    
    // Lock the source once we've initialized - prevents restarts when cached version becomes available
    // For HLS streams, always use the original URL directly (don't use cached versions)
    const isHlsStream = item.videoUrl.includes('.m3u8');
    
    // Calculate video source once and lock it - prevents player from restarting
    // Use a ref to store the source per video item, so it never changes once set
    const videoSourceMapRef = useRef<Record<string, string>>({});
    
    // Get or create the locked source for this video item
    if (!videoSourceMapRef.current[item.id]) {
      if (isHlsStream) {
        // For HLS streams, always use the original converted URL
        videoSourceMapRef.current[item.id] = convertGsUrlToHttps(item.videoUrl);
      } else {
        // For regular videos, use cached if available, otherwise use original
        const rawSource = preloadedVideos[item.id] || cachedVideos[item.id] || item.videoUrl;
        videoSourceMapRef.current[item.id] = convertGsUrlToHttps(rawSource);
      }
    }
    
    const videoSource = videoSourceMapRef.current[item.id];

    // Memoize the player config callback to prevent player recreation
    // Use useMemo to ensure the callback is stable
    const playerConfigCallback = useMemo(() => {
      return (player: any) => {
        player.loop = true;
        // For HLS streams, ensure proper configuration
        if (isHlsStream) {
          player.muted = false; // HLS streams may need audio
        }
      };
    }, [isHlsStream]);
    
    const player = useVideoPlayer(videoSource, playerConfigCallback);
    
    // Get video dimensions to calculate aspect ratio
    useEffect(() => {
      if (!player) return;

      const checkDimensions = () => {
        try {
          console.log('🔍 Checking video dimensions for player:', player);
          console.log('🔍 Player status:', player.status);
          console.log('🔍 Player object keys:', Object.keys(player));
          
          // Try multiple ways to get video dimensions
          // Method 1: Check player's naturalSize property
          const naturalSize = (player as any).naturalSize;
          console.log('🔍 naturalSize:', naturalSize);
          if (naturalSize && naturalSize.width && naturalSize.height) {
            const aspectRatio = naturalSize.width / naturalSize.height;
            console.log('📐 Got aspect ratio from naturalSize:', aspectRatio, naturalSize);
            setVideoAspectRatio(aspectRatio);
            return;
          }

          // Method 2: Check player's currentItem property
          const currentItem = (player as any).currentItem;
          console.log('🔍 currentItem:', currentItem);
          if (currentItem && currentItem.naturalSize) {
            const aspectRatio = currentItem.naturalSize.width / currentItem.naturalSize.height;
            console.log('📐 Got aspect ratio from currentItem:', aspectRatio);
            setVideoAspectRatio(aspectRatio);
            return;
          }

          // Method 3: Check all properties on player
          const playerAny = player as any;
          if (playerAny.width && playerAny.height) {
            const aspectRatio = playerAny.width / playerAny.height;
            console.log('📐 Got aspect ratio from player.width/height:', aspectRatio);
            setVideoAspectRatio(aspectRatio);
            return;
          }

          // Method 4: Try accessing through player's internal properties
          const playerInternal = playerAny._nativeRef || playerAny.nativeRef || playerAny._player;
          console.log('🔍 playerInternal:', playerInternal);
          if (playerInternal) {
            const size = playerInternal.naturalSize || playerInternal.videoSize || playerInternal.size;
            if (size && size.width && size.height) {
              const aspectRatio = size.width / size.height;
              console.log('📐 Got aspect ratio from internal ref:', aspectRatio);
              setVideoAspectRatio(aspectRatio);
              return;
            }
          }

          console.log('⚠️ Could not determine video dimensions, defaulting to 9:16');
          console.log('⚠️ Full player object:', JSON.stringify(player, null, 2));
          // Default to portrait (9:16) if we can't determine
          setVideoAspectRatio(9 / 16);
        } catch (error) {
          console.error('❌ Error getting video dimensions:', error);
          // Default to portrait on error
          setVideoAspectRatio(9 / 16);
        }
      };

      // Check immediately if player is ready
      if (player.status === 'readyToPlay') {
        // Add a delay to ensure dimensions are available
        setTimeout(checkDimensions, 1000);
      }

      // Listen to status changes
      const subscription = player.addListener('statusChange', (status: any) => {
        console.log('📊 Player status changed:', status);
        if (status.status === 'readyToPlay') {
          // Add a delay to ensure dimensions are available
          setTimeout(checkDimensions, 1000);
        }
      });

      return () => {
        subscription?.remove();
      };
    }, [player]);
    
    // Track player instance changes
    const previousPlayerRef = useRef<any>(null);
    useEffect(() => {
      if (previousPlayerRef.current !== player) {
        previousPlayerRef.current = player;
        setVideoAspectRatio(null); // Reset aspect ratio when player changes
      }
    }, [player, item.id]);
    
    // Monitor player status changes and auto-play when ready
    useEffect(() => {
      const shouldPlay = index === currentVideoIndex && isFocused;
      if (shouldPlay && player.status === 'readyToPlay' && !isPlaying && !isManuallyPausedRef.current && !hasInitiatedPlayRef.current) {
        try {
          player.play();
          setIsPlaying(true);
          hasInitiatedPlayRef.current = true;
        } catch (error) {
          console.error('Error auto-playing video when ready:', error);
        }
      }
    }, [isHlsStream, player.status, index, currentVideoIndex, isFocused, isPlaying, player]);
    

    // Update player ref when player changes
    useEffect(() => {
      const previousPlayer = playerRef.current;
      playerRef.current = player;
      
      // Only reset playing state if this is a genuinely new player instance
      // (not just a re-render with the same player)
      if (player && previousPlayer !== player) {
        setIsPlaying(false);
        hasInitiatedPlayRef.current = false;
      }
    }, [player, item.id]);

    useEffect(() => {
      const shouldPlay = index === currentVideoIndex && isFocused;
      const currentPlayer = playerRef.current;
      
      // Reset manual pause flag only when switching to a different video
      if (shouldPlay && lastActiveIndexRef.current !== index) {
        isManuallyPausedRef.current = false;
        hasInitiatedPlayRef.current = false;
        lastActiveIndexRef.current = index;
        setIsPlaying(false); // Reset playing state when switching videos
      }
      
      // Clear any pending play timeout
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
        playTimeoutRef.current = null;
      }
      
      // Only auto-play if video should play, is not playing, hasn't been manually paused, and hasn't initiated play yet
      if (shouldPlay && !isPlaying && !isManuallyPausedRef.current && !hasInitiatedPlayRef.current) {
        const tryPlay = () => {
          try {
            if (currentPlayer) {
              // Try to play immediately if player exists
              currentPlayer.play();
              setIsPlaying(true);
              hasInitiatedPlayRef.current = true;
            }
          } catch (error) {
            console.error('Error auto-playing video:', error);
            // If play fails, try again after a short delay
            playTimeoutRef.current = setTimeout(() => {
              try {
                if (currentPlayer) {
                  currentPlayer.play();
                  setIsPlaying(true);
                  hasInitiatedPlayRef.current = true;
                }
              } catch (retryError) {
                console.error('Error retrying auto-play:', retryError);
              }
            }, 200) as any;
          }
        };

        // Try to play immediately
        tryPlay();
      } else if (!shouldPlay && isPlaying) {
        // Video is no longer visible, pause it
        try {
          if (currentPlayer) {
            currentPlayer.pause();
            setIsPlaying(false);
            hasInitiatedPlayRef.current = false;
            isManuallyPausedRef.current = false;
          }
        } catch (error) {
          // Pause error
        }
      }

      return () => {
        if (playTimeoutRef.current) {
          clearTimeout(playTimeoutRef.current);
          playTimeoutRef.current = null;
        }
      };
    }, [index, currentVideoIndex, isFocused, isPlaying, player]);

    const togglePlayPause = () => {
      try {
        const currentPlayer = playerRef.current;
        if (!currentPlayer) return;
        
        if (isPlaying) {
          // User manually paused
          currentPlayer.pause();
          setIsPlaying(false);
          isManuallyPausedRef.current = true;
          hasInitiatedPlayRef.current = false;
        } else {
          // User manually playing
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

    const handleLike = () => {
      setIsLiked(!isLiked);
    };

    const handleBookmark = () => {
      setIsBookmarked(!isBookmarked);
    };

    const handleComment = () => {
      setShowCommentModal(true);
    };

    const handleTouchEnd = (e: GestureResponderEvent) => {
      if (touchStartX.current !== null && touchStartY.current !== null) {
        const touchEndX = e.nativeEvent.pageX;
        const touchEndY = e.nativeEvent.pageY;
        const diffX = touchEndX - touchStartX.current;
        const diffY = touchEndY - touchStartY.current;
        
        // Calculate the absolute distances
        const absDiffX = Math.abs(diffX);
        const absDiffY = Math.abs(diffY);
        
        // Only trigger if it's primarily a horizontal swipe (horizontal movement is at least 2x vertical)
        // And it's a swipe LEFT (right to left) with at least 80px movement
        if (absDiffX > absDiffY * 2 && diffX < -80) {
          handleProfilePress();
        }
        
        touchStartX.current = null;
        touchStartY.current = null;
      }
    };

    // Calculate video container dimensions based on aspect ratio
    const containerHeight = height - navBarHeight;
    let videoWrapperStyle: any = { ...styles.videoWrapper };
    
    if (videoAspectRatio) {
      console.log('📐 Using aspect ratio:', videoAspectRatio, 'for video:', item.id);
      if (videoAspectRatio < 1) {
        // Portrait video (9:16 or similar) - full height, centered width
        const videoWidth = containerHeight * videoAspectRatio;
        console.log('📐 Portrait video - width:', videoWidth, 'height:', containerHeight);
        videoWrapperStyle = {
          ...styles.videoWrapper,
          width: videoWidth,
          height: containerHeight,
          alignSelf: 'center' as const,
        };
      } else {
        // Landscape video (16:9 or similar) - full width, centered height
        const videoHeight = width / videoAspectRatio;
        console.log('📐 Landscape video - width:', width, 'height:', videoHeight);
        videoWrapperStyle = {
          ...styles.videoWrapper,
          width: width,
          height: videoHeight,
          alignSelf: 'center' as const,
        };
      }
    } else {
      console.log('⚠️ No aspect ratio available, using default wrapper style');
    }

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
        <View style={videoWrapperStyle} pointerEvents="box-none">
          <VideoView
            player={player}
            style={styles.video}
            contentFit="contain"
            nativeControls={false}
            allowsFullscreen={false}
            allowsPictureInPicture={false}
          />

          {downloadProgress[`download_${item.id}`] !== undefined && (
            <View style={styles.downloadProgressContainer}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.downloadProgressText}>
                Downloading: {Math.round(downloadProgress[`download_${item.id}`] * 100)}%
              </Text>
            </View>
          )}

          {downloadProgress[item.id] !== undefined && downloadProgress[item.id] < 1 && (
            <View style={styles.preloadIndicator}>
              <ActivityIndicator size="small" color="#fff" />
            </View>
          )}

          {!isPlaying && (
            <View style={styles.playIconOverlay} pointerEvents="none">
              <Ionicons name="play" size={80} color="rgba(255,255,255,0.9)" />
            </View>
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
              <View style={styles.followButton}>
                <Ionicons name="add" size={16} color="#fff" />
              </View>
            </View>

            <View style={styles.actionButtons}>
              <Pressable style={styles.actionButton}>
                <Ionicons name="checkmark-circle" size={Platform.OS === 'android' ? 28 : 32} color="#fff" />
                <Text style={styles.actionCount}>Vote</Text>
              </Pressable>

              <Pressable style={styles.actionButton} onPress={handleLike}>
                <Ionicons 
                  name={isLiked ? "heart" : "heart-outline"} 
                  size={Platform.OS === 'android' ? 28 : 32} 
                  color={isLiked ? "#ff0000" : "#fff"} 
                />
                <Text style={styles.actionCount}>{item.likes}</Text>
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
                <Text style={styles.actionCount}>{item.saves}</Text>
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
            <View style={styles.userInfo}>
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
              <View style={styles.musicInfo}>
                <MaterialIcons name="music-note" size={14} color="#fff" />
                <Text style={styles.musicText}>{item.music}</Text>
              </View>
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
        onRequestClose={() => setShowCommentModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <Pressable 
            style={styles.modalBackdrop} 
            onPress={() => setShowCommentModal(false)}
          />
          <View style={styles.commentModalContainer}>
            <View style={styles.commentModalHeader}>
              <Text style={styles.commentModalTitle}>Comments</Text>
              <Pressable onPress={() => setShowCommentModal(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </Pressable>
            </View>
            
            <ScrollView style={styles.commentsList} showsVerticalScrollIndicator={false}>
              {/* Dummy Comments */}
              <View style={styles.commentItem}>
                <Image 
                  source={require('../../assets/images/User.png')} 
                  style={styles.commentAvatar}
                />
                <View style={styles.commentContent}>
                  <Text style={styles.commentUsername}>@user123</Text>
                  <Text style={styles.commentText}>This is amazing! 🔥</Text>
                  <Text style={styles.commentTime}>2h ago</Text>
                  <Pressable style={styles.replyButton}>
                    <Text style={styles.replyText}>Reply</Text>
                  </Pressable>
                  
                  {/* Replies */}
                  <View style={styles.repliesContainer}>
                    <View style={styles.replyItem}>
                      <Image 
                        source={require('../../assets/images/User.png')} 
                        style={styles.replyAvatar}
                      />
                      <View style={styles.replyContent}>
                        <Text style={styles.replyUsername}>@reply_user1</Text>
                        <Text style={styles.replyCommentText}>Totally agree! 🔥🔥</Text>
                        <Text style={styles.replyTime}>1h ago</Text>
                      </View>
                    </View>
                    <View style={styles.replyItem}>
                      <Image 
                        source={require('../../assets/images/User.png')} 
                        style={styles.replyAvatar}
                      />
                      <View style={styles.replyContent}>
                        <Text style={styles.replyUsername}>@reply_user2</Text>
                        <Text style={styles.replyCommentText}>Same here! This is incredible</Text>
                        <Text style={styles.replyTime}>30m ago</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.commentItem}>
                <Image 
                  source={require('../../assets/images/User.png')} 
                  style={styles.commentAvatar}
                />
                <View style={styles.commentContent}>
                  <Text style={styles.commentUsername}>@dancer_pro</Text>
                  <Text style={styles.commentText}>Love this content! Keep it up 💪</Text>
                  <Text style={styles.commentTime}>5h ago</Text>
                  <Pressable style={styles.replyButton}>
                    <Text style={styles.replyText}>Reply</Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.commentItem}>
                <Image 
                  source={require('../../assets/images/User.png')} 
                  style={styles.commentAvatar}
                />
                <View style={styles.commentContent}>
                  <Text style={styles.commentUsername}>@creative_mind</Text>
                  <Text style={styles.commentText}>So inspiring! ✨</Text>
                  <Text style={styles.commentTime}>1d ago</Text>
                  <Pressable style={styles.replyButton}>
                    <Text style={styles.replyText}>Reply</Text>
                  </Pressable>
                  
                  {/* Replies */}
                  <View style={styles.repliesContainer}>
                    <View style={styles.replyItem}>
                      <Image 
                        source={require('../../assets/images/User.png')} 
                        style={styles.replyAvatar}
                      />
                      <View style={styles.replyContent}>
                        <Text style={styles.replyUsername}>@fan_account</Text>
                        <Text style={styles.replyCommentText}>Right? This made my day! ✨</Text>
                        <Text style={styles.replyTime}>12h ago</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.commentItem}>
                <Image 
                  source={require('../../assets/images/User.png')} 
                  style={styles.commentAvatar}
                />
                <View style={styles.commentContent}>
                  <Text style={styles.commentUsername}>@tech_guru</Text>
                  <Text style={styles.commentText}>Great work! This is exactly what I needed to see today.</Text>
                  <Text style={styles.commentTime}>2d ago</Text>
                  <Pressable style={styles.replyButton}>
                    <Text style={styles.replyText}>Reply</Text>
                  </Pressable>
                  
                  {/* Replies */}
                  <View style={styles.repliesContainer}>
                    <View style={styles.replyItem}>
                      <Image 
                        source={require('../../assets/images/User.png')} 
                        style={styles.replyAvatar}
                      />
                      <View style={styles.replyContent}>
                        <Text style={styles.replyUsername}>@tech_lover</Text>
                        <Text style={styles.replyCommentText}>Couldn't agree more! This is exactly what I was thinking</Text>
                        <Text style={styles.replyTime}>1d ago</Text>
                      </View>
                    </View>
                    <View style={styles.replyItem}>
                      <Image 
                        source={require('../../assets/images/User.png')} 
                        style={styles.replyAvatar}
                      />
                      <View style={styles.replyContent}>
                        <Text style={styles.replyUsername}>@enthusiast</Text>
                        <Text style={styles.replyCommentText}>Same here! Great perspective</Text>
                        <Text style={styles.replyTime}>18h ago</Text>
                      </View>
                    </View>
                    <View style={styles.replyItem}>
                      <Image 
                        source={require('../../assets/images/User.png')} 
                        style={styles.replyAvatar}
                      />
                      <View style={styles.replyContent}>
                        <Text style={styles.replyUsername}>@commenter</Text>
                        <Text style={styles.replyCommentText}>Absolutely! 💯</Text>
                        <Text style={styles.replyTime}>15h ago</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.commentInputContainer}>
              <Image 
                source={require('../../assets/images/User.png')} 
                style={styles.inputAvatar}
              />
              <TextInput
                style={styles.commentInput}
                placeholder="Add a comment..."
                placeholderTextColor="#999"
                value={commentText}
                onChangeText={setCommentText}
                multiline
              />
              <Pressable 
                style={[styles.sendButton, !commentText.trim() && styles.sendButtonDisabled]}
                disabled={!commentText.trim()}
              >
                <Ionicons name="send" size={20} color={commentText.trim() ? "#20D5EC" : "#ccc"} />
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Upload Status Indicator */}
        {uploadStatus.status && (
          <View style={[
            styles.uploadStatusContainer,
            uploadStatus.status === 'success' && styles.uploadStatusSuccess,
            uploadStatus.status === 'error' && styles.uploadStatusError,
            uploadStatus.status === 'uploading' && styles.uploadStatusUploading,
          ]}>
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
        )}
        
        <View style={[styles.topNav, uploadStatus.status && { top: Platform.OS === 'ios' ? 50 : 60 }]}>
          <Pressable style={styles.followingButton}>
            <Text style={[styles.navText, styles.activeNav]}>Following</Text>
            <View style={styles.activeIndicator} />
          </Pressable>
          <Pressable style={styles.forYouButton}>
            <Text style={styles.navText}>For You</Text>
          </Pressable>
        </View>

        {isLoadingVideos ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#20D5EC" />
            <Text style={styles.loadingText}>Loading videos...</Text>
          </View>
        ) : videoData.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No videos available</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={videoData}
            renderItem={({ item, index }) => <VideoItem item={item} index={index} navBarHeight={navBarHeight} />}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            snapToInterval={height - navBarHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            getItemLayout={(data, index) => ({
              length: height - navBarHeight,
              offset: (height - navBarHeight) * index,
              index,
            })}
          />
        )}
          <SignUp 
          visible={showSignUpModal} 
          onClose={() => setShowSignUpModal(false)}
          onSignInPress={() => {
            setShowSignUpModal(false);
          }}
        />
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
    zIndex: 1000,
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
    top: Platform.OS === 'ios' ? 40 : 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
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
    marginBottom: 20,
  },
  actionCount: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  musicButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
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
  },
  userInfo: {
    marginBottom: 0,
  },
  username: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  captionContainer: {
    marginBottom: 6,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  caption: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 18,
    flexShrink: 1,
  },
  seeMoreText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  musicInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 0,
  },
  musicText: {
    color: '#fff',
    fontSize: 13,
    marginLeft: 4,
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
  },
  commentUsername: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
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
    marginTop: 12,
    marginLeft: 32,
    paddingLeft: 12,
    borderLeftWidth: 2,
    borderLeftColor: '#e0e0e0',
  },
  replyItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  replyAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 10,
  },
  replyContent: {
    flex: 1,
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
});