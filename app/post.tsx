import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth } from '@/constants/api';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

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
  views: number;
  liked: boolean;
  saved: boolean;
  voted: boolean;
  followed: boolean;
  media_type: string;
  source_media: string | null;
  hls_media: string | null;
  thumbnail: string | null;
  transcoded: boolean;
  user_info: PostUserInfo;
  category_info: PostCategoryInfo;
  created_at: string;
  updated_at: string;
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

const formatTimeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return date.toLocaleDateString();
};

const formatNumber = (num: number): string => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
};

const parseFormattedNumber = (str: string): number => {
  if (str.includes('M')) return parseFloat(str) * 1000000;
  if (str.includes('K')) return parseFloat(str) * 1000;
  return parseInt(str) || 0;
};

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
  if (countryFlags[countryName]) {
    return countryFlags[countryName];
  }
  const normalizedName = countryName.trim();
  const foundKey = Object.keys(countryFlags).find(
    key => key.toLowerCase() === normalizedName.toLowerCase()
  );
  if (foundKey) {
    return countryFlags[foundKey];
  }
  return undefined;
};

export default function PostDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const postId = params.id;

  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState('0');
  const [isVoted, setIsVoted] = useState(false);
  const [votesCount, setVotesCount] = useState('0');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [savesCount, setSavesCount] = useState('0');
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentsOffset, setCommentsOffset] = useState(0);
  const [hasMoreComments, setHasMoreComments] = useState(true);
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [currentUserUsername, setCurrentUserUsername] = useState<string | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Set<number>>(new Set());
  const [commentReplies, setCommentReplies] = useState<{ [key: number]: Comment[] }>({});
  const [loadingReplies, setLoadingReplies] = useState<{ [key: number]: boolean }>({});
  const [replyingToCommentId, setReplyingToCommentId] = useState<number | null>(null);
  const [isUserLoggedIn, setIsUserLoggedIn] = useState(false);
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);

  const playerRef = useRef<any>(null);
  const hasInitiatedPlayRef = useRef(false);
  const isManuallyPausedRef = useRef(false);
  const watchedVideosRef = useRef<Set<string>>(new Set());

  const commentsLimit = 10;

  // Fetch post data
  useEffect(() => {
    const fetchPost = async () => {
      if (!postId) return;

      try {
        setIsLoading(true);
        const response = await fetchWithAuth(buildApiUrl(`api/activites/posts/${postId}`), {
          method: 'GET',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          const data: Post = await response.json();
          setPost(data);
          setIsLiked(data.liked || false);
          setLikesCount(formatNumber(data.likes));
          setIsVoted(data.voted || false);
          setVotesCount(formatNumber(data.votes));
          setIsBookmarked(data.saved || false);
          setSavesCount(formatNumber(data.saves));
        } else {
          Alert.alert('Error', 'Failed to load post');
          router.back();
        }
      } catch (error) {
        console.error('Error fetching post:', error);
        Alert.alert('Error', 'Failed to load post');
        router.back();
      } finally {
        setIsLoading(false);
      }
    };

    fetchPost();
  }, [postId]);

  // Get video URL
  const hlsUrl = post?.hls_media ? convertGsUrlToHttps(buildStorageUrl(post.hls_media)) : null;
  const videoSource = hlsUrl || '';

  // Create video player
  const playerConfigCallback = useMemo(() => {
    return (player: any) => {
      player.loop = true;
      player.muted = false;
    };
  }, []);

  const player = useVideoPlayer(videoSource && videoSource.trim() ? videoSource : '', playerConfigCallback);

  // Update player ref
  useEffect(() => {
    if (player && typeof player.play === 'function' && typeof player.pause === 'function') {
      playerRef.current = player;
    } else {
      playerRef.current = null;
    }
  }, [player]);

  // Auto-play video when ready
  useEffect(() => {
    if (!player || !videoSource) return;

    const subscription = player.addListener('statusChange', (status: any) => {
      if (status.status === 'readyToPlay' && !hasInitiatedPlayRef.current && !isManuallyPausedRef.current) {
        try {
          player.muted = false;
          player.play();
          setIsPlaying(true);
          hasInitiatedPlayRef.current = true;
          markVideoAsWatched(postId);
        } catch (error) {
          console.error('Error playing video:', error);
        }
      }
    });

    return () => {
      try {
        if (subscription && typeof subscription.remove === 'function') {
          subscription.remove();
        }
      } catch (error) {
        // Subscription already removed
      }
    };
  }, [player, videoSource, postId]);

  // Mark video as watched
  const markVideoAsWatched = async (postId: string) => {
    try {
      if (watchedVideosRef.current.has(postId)) return;

      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!accessToken) return;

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
        console.log(`✅ Video ${postId} marked as watched`);
      } else if (response.status === 500) {
        console.log(`ℹ️ Video ${postId} already marked as watched (500)`);
      } else {
        watchedVideosRef.current.delete(postId);
      }
    } catch (error) {
      watchedVideosRef.current.delete(postId);
      console.error(`❌ Error marking video ${postId} as watched:`, error);
    }
  };

  const togglePlayPause = () => {
    try {
      const currentPlayer = playerRef.current;
      if (!currentPlayer) return;

      if (isPlaying) {
        currentPlayer.pause();
        currentPlayer.muted = true;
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
      console.error('Toggle play/pause error:', error);
    }
  };

  const handleLike = async () => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.push('/auth/sign_in');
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
            post_id: parseInt(postId!),
          }),
        });

        if (response.ok) {
          const responseData = await response.json();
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
          } else if (responseData.likes !== undefined) {
            setLikesCount(formatNumber(responseData.likes));
          } else {
            const currentCount = parseFormattedNumber(likesCount);
            setLikesCount(formatNumber(currentCount + 1));
          }
        } else {
          setIsLiked(!newLikedState);
        }
      } else {
        const response = await fetchWithAuth(buildApiUrl(`api/activites/likes/?post_id=${parseInt(postId!)}`), {
          method: 'DELETE',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          const responseData = await response.json();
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
          } else {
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
        router.push('/auth/sign_in');
        return;
      }

      const newVotedState = !isVoted;
      setIsVoted(newVotedState);

      if (newVotedState) {
        const response = await fetchWithAuth(buildApiUrl('api/activites/votes/'), {
          method: 'POST',
          headers: {
            'accept': 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            post_id: parseInt(postId!),
          }),
        });

        if (response.ok) {
          const responseData = await response.json();
          if (responseData.data) {
            if (responseData.data.votes !== undefined) {
              setVotesCount(formatNumber(responseData.data.votes));
            }
            if (responseData.data.likes !== undefined) {
              setLikesCount(formatNumber(responseData.data.likes));
            }
            if (responseData.data.saves !== undefined) {
              setSavesCount(formatNumber(responseData.data.saves));
            }
          } else if (responseData.votes !== undefined) {
            setVotesCount(formatNumber(responseData.votes));
          } else {
            const currentCount = parseFormattedNumber(votesCount);
            setVotesCount(formatNumber(currentCount + 1));
          }
        } else {
          setIsVoted(!newVotedState);
        }
      } else {
        const response = await fetchWithAuth(buildApiUrl(`api/activites/votes/?post_id=${parseInt(postId!)}`), {
          method: 'DELETE',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          const responseData = await response.json();
          if (responseData.data) {
            if (responseData.data.votes !== undefined) {
              setVotesCount(formatNumber(responseData.data.votes));
            }
            if (responseData.data.likes !== undefined) {
              setLikesCount(formatNumber(responseData.data.likes));
            }
            if (responseData.data.saves !== undefined) {
              setSavesCount(formatNumber(responseData.data.saves));
            }
          } else {
            const currentCount = parseFormattedNumber(votesCount);
            if (currentCount > 0) {
              setVotesCount(formatNumber(currentCount - 1));
            }
          }
        } else {
          setIsVoted(!newVotedState);
        }
      }
    } catch (error) {
      setIsVoted(!isVoted);
    }
  };

  const handleBookmark = async () => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.push('/auth/sign_in');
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
            post_id: parseInt(postId!),
          }),
        });

        if (response.ok) {
          const responseData = await response.json();
          if (responseData.data) {
            if (responseData.data.saves !== undefined) {
              setSavesCount(formatNumber(responseData.data.saves));
            }
            if (responseData.data.likes !== undefined) {
              setLikesCount(formatNumber(responseData.data.likes));
            }
            if (responseData.data.votes !== undefined) {
              setVotesCount(formatNumber(responseData.data.votes));
            }
          } else if (responseData.saves !== undefined) {
            setSavesCount(formatNumber(responseData.saves));
          } else {
            const currentCount = parseFormattedNumber(savesCount);
            setSavesCount(formatNumber(currentCount + 1));
          }
        } else {
          setIsBookmarked(!newBookmarkedState);
        }
      } else {
        const response = await fetchWithAuth(buildApiUrl(`api/activites/saves/?post_id=${parseInt(postId!)}`), {
          method: 'DELETE',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          const responseData = await response.json();
          if (responseData.data) {
            if (responseData.data.saves !== undefined) {
              setSavesCount(formatNumber(responseData.data.saves));
            }
            if (responseData.data.likes !== undefined) {
              setLikesCount(formatNumber(responseData.data.likes));
            }
            if (responseData.data.votes !== undefined) {
              setVotesCount(formatNumber(responseData.data.votes));
            }
          } else {
            const currentCount = parseFormattedNumber(savesCount);
            if (currentCount > 0) {
              setSavesCount(formatNumber(currentCount - 1));
            }
          }
        } else {
          setIsBookmarked(!newBookmarkedState);
        }
      }
    } catch (error) {
      setIsBookmarked(!isBookmarked);
    }
  };

  const handleShare = async () => {
    try {
      const shareUrl = `https://africon.com/post/${postId}`;
      await Share.share({
        message: `Check out this post on Africon: ${shareUrl}`,
        url: shareUrl,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleProfilePress = () => {
    if (post?.user_info?.user_name) {
      router.push({
        pathname: '/user-profile',
        params: { userId: post.user_id.toString(), username: post.user_info.user_name }
      });
    }
  };

  const fetchComments = async (offset: number, append: boolean) => {
    if (!postId) return;

    try {
      setIsLoadingComments(true);
      const response = await fetchWithAuth(
        buildApiUrl(`api/activites/comments/?post_id=${postId}&offset=${offset}&limit=${commentsLimit}`),
        {
          method: 'GET',
          headers: {
            'accept': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (append) {
          setComments(prev => [...prev, ...data.data]);
        } else {
          setComments(data.data);
        }
        setHasMoreComments(data.data.length === commentsLimit);
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setIsLoadingComments(false);
    }
  };

  const handleComment = async () => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.push('/auth/sign_in');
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
      console.error('Error checking token for comments:', error);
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
      }
    } catch (error) {
      setIsUserLoggedIn(false);
    }
  };

  const handlePostComment = async () => {
    if (!commentText.trim() || isPostingComment) return;

    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.push('/auth/sign_in');
        return;
      }

      setIsPostingComment(true);

      const requestBody: { content: string; post_id: number; parent_id?: number } = {
        content: commentText.trim(),
        post_id: parseInt(postId!),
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
        setCommentText('');
        setReplyingToCommentId(null);
        setCommentsOffset(0);
        setHasMoreComments(true);
        fetchComments(0, false);
      }
    } catch (error) {
      console.error('Error posting comment:', error);
    } finally {
      setIsPostingComment(false);
    }
  };

  const loadMoreComments = () => {
    if (!isLoadingComments && hasMoreComments) {
      const newOffset = commentsOffset + commentsLimit;
      setCommentsOffset(newOffset);
      fetchComments(newOffset, true);
    }
  };

  if (isLoading || !post) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
        </View>
      </SafeAreaView>
    );
  }

  const profilePictureUrl = post.user_info.profile_picture
    ? buildStorageUrl(post.user_info.profile_picture)
    : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.videoWrapper}>
        {/* Video player */}
        <View style={styles.videoContainer}>
          {/* Header with back button */}
          <View style={[styles.header, { paddingTop: insets.top }]} pointerEvents="box-none">
            <Pressable onPress={() => router.push('/(tabs)')} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </Pressable>
          </View>

          <Pressable onPress={togglePlayPause} style={StyleSheet.absoluteFill}>
            {videoSource && player && typeof player.play === 'function' ? (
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
          </Pressable>

          {/* Right sidebar actions */}
          <View style={[styles.rightSidebar, { top: height * 0.4 }]}>
            <View style={styles.profileContainer}>
              <Pressable onPress={handleProfilePress}>
                <View style={styles.profileImage}>
                  {profilePictureUrl ? (
                    <Image source={{ uri: profilePictureUrl }} style={styles.profileImageInner} />
                  ) : (
                    <Image
                      source={require('../assets/images/user.png')}
                      style={styles.profileImageInner}
                    />
                  )}
                </View>
              </Pressable>
            </View>

            <View style={styles.actionButtons}>
              <Pressable style={styles.actionButton} onPress={handleVote}>
                <Text style={[styles.voteText, isVoted && styles.voteTextActive]}>VOTE</Text>
                <Text style={styles.actionCount}>{votesCount}</Text>
              </Pressable>

              <Pressable style={styles.actionButton} onPress={handleComment}>
                <Ionicons name="chatbubble" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
                <Text style={styles.actionCount}>{formatNumber(post.comments)}</Text>
              </Pressable>

              <Pressable style={styles.actionButton} onPress={handleBookmark}>
                <Ionicons
                  name="bookmark"
                  size={Platform.OS === 'android' ? 24 : 28}
                  color={isBookmarked ? "#FFD700" : "#fff"}
                />
                <Text style={styles.actionCount}>{savesCount}</Text>
              </Pressable>

              <Pressable style={styles.actionButton} onPress={handleShare}>
                <Ionicons name="share" size={Platform.OS === 'android' ? 24 : 28} color="#fff" />
                <Text style={styles.actionCount}>Share</Text>
              </Pressable>
            </View>
          </View>

          {/* Bottom content overlay */}
          <View style={[styles.bottomContentOverlay, { bottom: insets.bottom }]} pointerEvents="box-none">
            <View style={styles.userInfo}>
              {/* Country flag above username */}
              {getCountryFlag(post.user_info.country) && (
                <View style={styles.flagContainer}>
                  <Text
                    style={styles.flagEmoji}
                    allowFontScaling={false}
                    adjustsFontSizeToFit={false}
                  >
                    {getCountryFlag(post.user_info.country)}
                  </Text>
                </View>
              )}
              <Pressable onPress={handleProfilePress}>
                <Text style={styles.username}>@{post.user_info.user_name}</Text>
              </Pressable>
              <View style={styles.captionContainer}>
                {!isCaptionExpanded ? (
                  <View style={styles.captionRow}>
                    <Text
                      style={styles.caption}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {post.description}
                    </Text>
                    {post.description && post.description.length > 50 && (
                      <Pressable onPress={() => setIsCaptionExpanded(true)} pointerEvents="auto">
                        <Text style={styles.seeMoreText}> see more</Text>
                      </Pressable>
                    )}
                  </View>
                ) : (
                  <View>
                    <Text style={styles.caption}>
                      {post.description}
                    </Text>
                    <Pressable onPress={() => setIsCaptionExpanded(false)} pointerEvents="auto">
                      <Text style={styles.seeMoreText}>see less</Text>
                    </Pressable>
                  </View>
                )}
              </View>
              {post.category_info && (
                <View style={styles.categoryInfo}>
                  <Text style={styles.categoryText}>{post.category_info.name}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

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
              <Pressable
                onPress={() => {
                  setShowCommentModal(false);
                  setReplyingToCommentId(null);
                  setCommentText('');
                }}
              >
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
                  <View key={comment.id} style={styles.commentItem}>
                    <Image
                      source={
                        comment.user_info.profile_picture
                          ? { uri: buildStorageUrl(comment.user_info.profile_picture) }
                          : require('../assets/images/user.png')
                      }
                      style={styles.commentAvatar}
                    />
                    <View style={styles.commentContent}>
                      <View style={styles.commentHeaderRow}>
                        <Text style={styles.commentUsername}>{comment.user_info.user_name}</Text>
                      </View>
                      <Text style={styles.commentText}>{comment.content}</Text>
                      <Text style={styles.commentTime}>{formatTimeAgo(comment.created_at)}</Text>
                      {isUserLoggedIn && (
                        <Pressable
                          style={styles.replyButton}
                          onPress={() => setReplyingToCommentId(comment.id)}
                        >
                          <Text style={styles.replyText}>Reply</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            {isUserLoggedIn && (
              <View style={styles.commentInputContainer}>
                {replyingToCommentId && (
                  <View style={styles.replyingToContainer}>
                    <Text style={styles.replyingToText}>Replying to comment</Text>
                    <Pressable onPress={() => setReplyingToCommentId(null)}>
                      <Ionicons name="close" size={16} color="#666" />
                    </Pressable>
                  </View>
                )}
                <TextInput
                  style={styles.commentInput}
                  placeholder="Add a comment..."
                  placeholderTextColor="#999"
                  value={commentText}
                  onChangeText={setCommentText}
                  multiline
                />
                <Pressable
                  style={[styles.postCommentButton, (!commentText.trim() || isPostingComment) && styles.postCommentButtonDisabled]}
                  onPress={handlePostComment}
                  disabled={!commentText.trim() || isPostingComment}
                >
                  {isPostingComment ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.postCommentButtonText}>Post</Text>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10000,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backButton: {
    padding: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  videoContainer: {
    width: '100%',
    aspectRatio: 9 / 16, // Default vertical video aspect ratio
    backgroundColor: '#000',
    position: 'relative',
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
  rightSidebar: {
    position: 'absolute',
    right: 16,
    alignItems: 'center',
    gap: 20,
  },
  profileContainer: {
    alignItems: 'center',
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileImageInner: {
    width: 48,
    height: 48,
    borderRadius: 18,
  },
  actionButtons: {
    alignItems: 'center',
    gap: 24,
  },
  actionButton: {
    alignItems: 'center',
    gap: 4,
  },
  voteText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
  },
  voteTextActive: {
    color: '#20D5EC',
  },
  actionCount: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  bottomContentOverlay: {
    position: 'absolute',
    left: 12,
    right: 80,
    zIndex: 9999,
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
    fontSize: Platform.OS === 'android' ? 11 : 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  commentModalContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  commentModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  commentModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  commentsList: {
    maxHeight: 400,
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
    fontSize: 16,
    color: '#999',
  },
  commentItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  commentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  commentContent: {
    flex: 1,
  },
  commentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentUsername: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
  },
  commentText: {
    fontSize: 14,
    color: '#333',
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
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  replyingToContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginBottom: 8,
  },
  replyingToText: {
    fontSize: 12,
    color: '#666',
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  postCommentButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});

