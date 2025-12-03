import { Feather, FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, GestureResponderEvent, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableWithoutFeedback, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import SignUp from '../auth/sign_up';
import SignInModal from '../auth/siign_in_modal';

const { width, height } = Dimensions.get('window');

type DownloadProgress = {
  [key: string]: number;
};

type CachedVideos = {
  [key: string]: string;
};


const videoData = [
  {
    id: '1',
    userId: 'user1',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    username: '@creative_user',
    caption: 'Amazing nature footage! 🌿✨ #nature #beautiful',
    likes: '125.4K',
    comments: '2.1K',
    saves: '15.7K',
    music: 'Original Sound - creative_user',
  },
  {
    id: '2',
    userId: 'user2',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    username: '@tech_lover',
    caption: 'Check out this cool animation! 🎬 #animation #art',
    likes: '89.7K',
    comments: '1.5K',
    saves: '8.9K',
    music: 'Trending Sound - tech_lover',
  },
  {
    id: '3',
    userId: 'user3',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    username: '@dance_queen',
    caption: 'New dance routine! 💃 #dance #choreography',
    likes: '256.8K',
    comments: '4.3K',
    saves: '32.1K',
    music: 'Popular Song - dance_queen',
  },
  {
    id: '4',
    userId: 'user4',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    username: '@travel_diaries',
    caption: 'Beautiful landscapes from my trip! 🌄 #travel #wanderlust',
    likes: '187.3K',
    comments: '3.2K',
    saves: '21.5K',
    music: 'Travel Vibe - travel_diaries',
  },
];

export default function HomeScreen() {
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const flatListRef = useRef(null);
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress>({});
  const [cachedVideos, setCachedVideos] = useState<CachedVideos>({});
  const [preloadedVideos, setPreloadedVideos] = useState<CachedVideos>({});
  const preloadingRef = useRef(new Set<string>());

 const [showSignUpModal, setShowSignUpModal] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);


      useEffect(() => {
    const timer = setTimeout(() => {
      setShowSignUpModal(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);
  
  // Calculate nav bar height once at parent level for consistency
  // Include system navigation bar for both iOS and Android
  const navBarHeight = Platform.OS === 'ios' ? 40 + insets.bottom : 30 + insets.bottom;

  useEffect(() => {
    if (currentVideoIndex < videoData.length - 1) {
      const nextVideo = videoData[currentVideoIndex + 1];
      const isAlreadyPreloading = preloadingRef.current.has(nextVideo.id);
      const isAlreadyCached = cachedVideos[nextVideo.id] || preloadedVideos[nextVideo.id];
      
      if (!isAlreadyPreloading && !isAlreadyCached) {
        preloadingRef.current.add(nextVideo.id);
        preloadVideo(nextVideo);
      }
    }
  }, [currentVideoIndex]);

  const preloadVideo = async (video: typeof videoData[0]) => {
    try {
      const fileName = `${video.id}.mp4`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
      
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      if (fileInfo.exists) {
        setPreloadedVideos(prev => ({ ...prev, [video.id]: fileUri }));
        preloadingRef.current.delete(video.id);
        return;
      }

      const downloadResumable = FileSystem.createDownloadResumable(
        video.videoUrl,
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
      console.log('Preload error:', error);
      preloadingRef.current.delete(video.id);
    }
  };

  const downloadVideo = async (video: typeof videoData[0]) => {
    try {
      const fileName = `${video.id}_downloaded.mp4`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      const downloadResumable = FileSystem.createDownloadResumable(
        video.videoUrl,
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
      console.log('Download error:', error);
    }
  };

  const VideoItem = ({ item, index, navBarHeight }: { item: typeof videoData[0], index: number, navBarHeight: number }) => {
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
    const hideSeekBarTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const playTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const playerRef = useRef<any>(null);
    const lockedSourceRef = useRef<string | null>(null);
    const hasInitiatedPlayRef = useRef(false);
    const isManuallyPausedRef = useRef(false);
    const lastActiveIndexRef = useRef<number | null>(null);
    const touchStartX = useRef<number | null>(null);
    
    // Get preferred source (cached if available)
    const preferredSource = preloadedVideos[item.id] || cachedVideos[item.id] || item.videoUrl;
    
    // Lock the source once we've initialized - prevents restarts when cached version becomes available
    const videoSource = useMemo(() => {
      if (!lockedSourceRef.current) {
        lockedSourceRef.current = preferredSource;
      }
      return lockedSourceRef.current;
    }, [preferredSource]);

    const player = useVideoPlayer(videoSource, (player) => {
      player.loop = true;
    });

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
    }, [player]);

    useEffect(() => {
      const shouldPlay = index === currentVideoIndex && isFocused;
      const currentPlayer = playerRef.current;
      
      // Reset manual pause flag only when switching to a different video
      if (shouldPlay && lastActiveIndexRef.current !== index) {
        isManuallyPausedRef.current = false;
        hasInitiatedPlayRef.current = false;
        lastActiveIndexRef.current = index;
      }
      
      // Clear any pending play timeout
      if (playTimeoutRef.current) {
        clearTimeout(playTimeoutRef.current);
        playTimeoutRef.current = null;
      }
      
      // Only auto-play if video should play, is not playing, hasn't been manually paused, and hasn't initiated play yet
      if (shouldPlay && !isPlaying && !isManuallyPausedRef.current && !hasInitiatedPlayRef.current) {
        playTimeoutRef.current = setTimeout(() => {
          try {
            if (currentPlayer) {
              currentPlayer.play();
              setIsPlaying(true);
              hasInitiatedPlayRef.current = true;
            }
          } catch (error) {
            console.log('Play error:', error);
          }
        }, 100);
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
          console.log('Pause error:', error);
        }
      }

      return () => {
        if (playTimeoutRef.current) {
          clearTimeout(playTimeoutRef.current);
          playTimeoutRef.current = null;
        }
      };
    }, [index, currentVideoIndex, isFocused]);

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
        console.log('Toggle play/pause error:', error);
      }
    };

    const handleSeek = (value: number) => {
      try {
        const currentPlayer = playerRef.current;
        if (currentPlayer) {
          currentPlayer.currentTime = value / 1000;
        }
      } catch (error) {
        console.log('Seek error:', error);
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
      if (touchStartX.current !== null) {
        const touchEndX = e.nativeEvent.pageX;
        const diff = touchEndX - touchStartX.current;
        // Swipe right (more than 50px)
        if (diff > 50) {
          handleProfilePress();
        }
        touchStartX.current = null;
      }
    };

    return (
      <View 
        style={[styles.videoContainer, { height: height - navBarHeight }]}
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
                  <Image 
                    source={require('../../assets/images/User.png')} 
                    style={{ width: 48, height: 48, borderRadius: 18 }}
                  />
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
        <View style={styles.topNav}>
          <Pressable style={styles.followingButton}>
            <Text style={[styles.navText, styles.activeNav]}>Following</Text>
            <View style={styles.activeIndicator} />
          </Pressable>
          <Pressable style={styles.forYouButton}>
            <Text style={styles.navText}>For You</Text>
          </Pressable>
        </View>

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
          <SignUp 
          visible={showSignUpModal} 
          onClose={() => setShowSignUpModal(false)}
          onSignInPress={() => {
            setShowSignUpModal(false);
            setTimeout(() => setShowSignInModal(true), 100);
          }}
        />
         <SignInModal 
          visible={showSignInModal} 
          onClose={() => setShowSignInModal(false)}
          onSignUpPress={() => {
            setShowSignInModal(false);
            setTimeout(() => setShowSignUpModal(true), 100);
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
  topNav: {
    position: 'absolute',
    top: 20,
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
});