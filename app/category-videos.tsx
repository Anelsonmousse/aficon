import { buildApiUrl, buildStorageUrl, fetchWithAuth } from '@/constants/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, GestureResponderEvent, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableWithoutFeedback, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';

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
}

const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  } else if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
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
  
  const navBarHeight = Platform.OS === 'ios' ? 90 + insets.bottom : 70 + insets.bottom;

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

  const VideoItem = ({ item, index, navBarHeight }: { item: VideoItem, index: number, navBarHeight: number }) => {
    const router = useRouter();
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLiked, setIsLiked] = useState(item.liked || false);
    const [isSaved, setIsSaved] = useState(item.saved || false);
    const [isVoted, setIsVoted] = useState(item.voted || false);
    const [likes, setLikes] = useState(item.likes);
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
    
    const isImagePost = item.mediaType === 'image';
    const videoSource = useRef<string>(item.videoUrl || '');
    const player = !isImagePost ? useVideoPlayer(videoSource.current || '', (player) => {
      player.loop = true;
      player.muted = false;
    }) : null;

    const containerHeight = height - navBarHeight;

    // Handle play/pause based on focus
    useEffect(() => {
      if (!isImagePost && player) {
        if (isFocused && index === currentVideoIndex) {
          player.play();
          setIsPlaying(true);
        } else {
          player.pause();
          setIsPlaying(false);
        }
      }
    }, [isFocused, currentVideoIndex, index, player, isImagePost]);

    const togglePlayPause = () => {
      if (!isImagePost && player) {
        if (isPlaying) {
          player.pause();
          setIsPlaying(false);
        } else {
          player.play();
          setIsPlaying(true);
        }
      }
    };

    const handleProfilePress = () => {
      router.push({
        pathname: '/user-profile',
        params: { userId: item.userId },
      });
    };

    const handleLike = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          Alert.alert('Sign In Required', 'Please sign in to like videos');
          return;
        }

        const newLikedState = !isLiked;
        setIsLiked(newLikedState);
        
        // Optimistic update
        const currentLikesNum = parseInt(likes.replace(/[KM]/g, '')) || 0;
        const newLikesNum = newLikedState ? currentLikesNum + 1 : Math.max(0, currentLikesNum - 1);
        setLikes(formatNumber(newLikesNum));

        const response = await fetchWithAuth(
          buildApiUrl(`api/activites/posts/${item.id}/like/`),
          {
            method: newLikedState ? 'POST' : 'DELETE',
            headers: {
              'accept': 'application/json',
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          // Handle new response format
          if (data.status === 'created' && data.data) {
            setLikes(formatNumber(data.data.likes || 0));
            setSaves(formatNumber(data.data.saves || 0));
            setVotes(formatNumber(data.data.votes || 0));
          }
        } else {
          // Revert on error
          setIsLiked(!newLikedState);
          setLikes(item.likes);
        }
      } catch (error) {
        console.error('Error liking video:', error);
        setIsLiked(!isLiked);
        setLikes(item.likes);
      }
    };

    const handleSave = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          Alert.alert('Sign In Required', 'Please sign in to save videos');
          return;
        }

        const newSavedState = !isSaved;
        setIsSaved(newSavedState);
        
        const currentSavesNum = parseInt(saves.replace(/[KM]/g, '')) || 0;
        const newSavesNum = newSavedState ? currentSavesNum + 1 : Math.max(0, currentSavesNum - 1);
        setSaves(formatNumber(newSavesNum));

        const response = await fetchWithAuth(
          buildApiUrl(`api/activites/posts/${item.id}/save/`),
          {
            method: newSavedState ? 'POST' : 'DELETE',
            headers: {
              'accept': 'application/json',
            },
          }
        );

        if (!response.ok) {
          setIsSaved(!newSavedState);
          setSaves(item.saves);
        }
      } catch (error) {
        console.error('Error saving video:', error);
        setIsSaved(!isSaved);
        setSaves(item.saves);
      }
    };

    const handleVote = async () => {
      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          Alert.alert('Sign In Required', 'Please sign in to vote');
          return;
        }

        const newVotedState = !isVoted;
        setIsVoted(newVotedState);
        
        const currentVotesNum = parseInt(votes.replace(/[KM]/g, '')) || 0;
        const newVotesNum = newVotedState ? currentVotesNum + 1 : Math.max(0, currentVotesNum - 1);
        setVotes(formatNumber(newVotesNum));

        const response = await fetchWithAuth(
          buildApiUrl(`api/activites/posts/${item.id}/vote/`),
          {
            method: newVotedState ? 'POST' : 'DELETE',
            headers: {
              'accept': 'application/json',
            },
          }
        );

        if (!response.ok) {
          setIsVoted(!newVotedState);
          setVotes(item.votes);
        }
      } catch (error) {
        console.error('Error voting:', error);
        setIsVoted(!isVoted);
        setVotes(item.votes);
      }
    };

    const fetchComments = async () => {
      try {
        setIsLoadingComments(true);
        const token = await AsyncStorage.getItem('accessToken');
        
        const endpoint = token
          ? `api/activites/comments/${item.id}/`
          : `api/activites/comments/open/${item.id}/`;
        
        const url = buildApiUrl(endpoint);
        const response = token
          ? await fetchWithAuth(url, {
              method: 'GET',
              headers: { 'accept': 'application/json' },
            })
          : await fetch(url, {
              method: 'GET',
              headers: { 'accept': 'application/json' },
            });

        const data = await response.json();
        if (response.ok && data.data) {
          setComments(data.data);
        }
      } catch (error) {
        console.error('Error fetching comments:', error);
      } finally {
        setIsLoadingComments(false);
      }
    };

    const handleCommentPress = () => {
      setShowComments(true);
      if (comments.length === 0) {
        fetchComments();
      }
    };

    const handlePostComment = async () => {
      if (!commentText.trim()) return;

      try {
        const token = await AsyncStorage.getItem('accessToken');
        if (!token) {
          Alert.alert('Sign In Required', 'Please sign in to comment');
          return;
        }

        setIsPostingComment(true);
        const response = await fetchWithAuth(
          buildApiUrl(`api/activites/comments/${item.id}/`),
          {
            method: 'POST',
            headers: {
              'accept': 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ content: commentText.trim() }),
          }
        );

        if (response.ok) {
          setCommentText('');
          fetchComments();
          const currentCommentsNum = parseInt(item.comments.replace(/[KM]/g, '')) || 0;
          setComments(prev => [...prev, { id: Date.now(), content: commentText.trim() }]);
        }
      } catch (error) {
        console.error('Error posting comment:', error);
      } finally {
        setIsPostingComment(false);
      }
    };

    const handleShare = () => {
      Alert.alert('Share', 'Share functionality coming soon');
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
        
        if (absDiffX > absDiffY * 2 && diffX < -80) {
          handleProfilePress();
        }
        
        touchStartX.current = null;
        touchStartY.current = null;
      }
    };

    return (
      <View 
        style={[styles.videoContainer, { height: containerHeight }]}
        onTouchStart={isImagePost ? undefined : handleTouchStart}
        onTouchEnd={isImagePost ? undefined : handleTouchEnd}
      >
        <TouchableWithoutFeedback
          onPress={isImagePost ? undefined : togglePlayPause}
          delayLongPress={800}
        >
          <View style={StyleSheet.absoluteFill}>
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
                  {videoSource.current && player ? (
                    <VideoView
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
              {isImagePost && item.images && item.images.length > 1 && (
                <View style={[styles.imageIndicatorContainerAboveUsername, { bottom: navBarHeight + 100 }]}>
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
                          source={require('../assets/images/user.png')} 
                          style={{ width: 48, height: 48, borderRadius: 18 }}
                        />
                      )}
                    </View>
                  </Pressable>
                  {!item.followed && currentUserUsername && item.user_name !== currentUserUsername && (
                    <Pressable style={styles.followButton} onPress={handleProfilePress}>
                      <Ionicons name="add" size={20} color="#fff" />
                    </Pressable>
                  )}
                </View>

                <Pressable style={styles.actionButton} onPress={handleVote}>
                  <Ionicons name="checkmark-circle" size={32} color={isVoted ? '#20D5EC' : '#fff'} />
                  <Text style={styles.actionCount}>{votes}</Text>
                </Pressable>

                <Pressable style={styles.actionButton} onPress={handleLike}>
                  <Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={32} color={isLiked ? '#ff3040' : '#fff'} />
                  <Text style={styles.actionCount}>{likes}</Text>
                </Pressable>

                <Pressable style={styles.actionButton} onPress={handleCommentPress}>
                  <Ionicons name="chatbubble-outline" size={28} color="#fff" />
                  <Text style={styles.actionCount}>{item.comments}</Text>
                </Pressable>

                <Pressable style={styles.actionButton} onPress={handleSave}>
                  <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={28} color={isSaved ? '#20D5EC' : '#fff'} />
                  <Text style={styles.actionCount}>{saves}</Text>
                </Pressable>

                <Pressable style={styles.actionButton} onPress={handleShare}>
                  <Ionicons name="share-social-outline" size={28} color="#fff" />
                </Pressable>
              </View>

              <View style={[styles.bottomContent, { bottom: navBarHeight }]} pointerEvents="box-none">
                <View style={styles.userInfo}>
                  {isImagePost && item.images && item.images.length > 1 && (
                    <View style={styles.imageIndicatorContainerAboveUsername}>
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
                  <Pressable onPress={handleProfilePress}>
                    <Text style={styles.username}>{item.username}</Text>
                  </Pressable>
                  <Text style={styles.caption}>{item.caption}</Text>
                  <View style={styles.musicRow}>
                    <Ionicons name="musical-notes" size={14} color="#fff" />
                    <Text style={styles.music}>{item.music}</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>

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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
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
            renderItem={({ item, index }) => <VideoItem item={item} index={index} navBarHeight={navBarHeight} />}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            snapToInterval={height - navBarHeight}
            snapToAlignment="start"
            decelerationRate="fast"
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
              length: height - navBarHeight,
              offset: (height - navBarHeight) * index,
              index,
            })}
          />
        )}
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
    right: 12,
    alignItems: 'center',
    gap: 20,
  },
  profileContainer: {
    alignItems: 'center',
    gap: 8,
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#fff',
    overflow: 'hidden',
  },
  followButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#20D5EC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButton: {
    alignItems: 'center',
    gap: 4,
  },
  actionCount: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  bottomContent: {
    position: 'absolute',
    left: 12,
    right: 80,
  },
  userInfo: {
    gap: 8,
  },
  username: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  caption: {
    color: '#fff',
    fontSize: 14,
    marginTop: 4,
  },
  musicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  music: {
    color: '#fff',
    fontSize: 12,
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
});

