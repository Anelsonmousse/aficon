import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth } from '@/constants/api';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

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
  { id: 'Tagged', icon: 'pricetag-outline', activeIcon: 'pricetag' },
];

interface UserData {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  website?: string;
  followers: string;
  following: string;
  likes: string;
  videos: number;
  isFollowing: boolean;
  isPrivate: boolean;
  profilePicture?: string;
}

export default function UserProfileScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const windowDimensions = useWindowDimensions();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const userId = params.userId as string;
  const username = params.username as string;
  
  const [userData, setUserData] = useState<UserData>({
    id: userId,
    username: username || 'user',
    displayName: username?.replace('@', '').replace('_', ' ') || 'User',
    bio: '',
    followers: '0',
    following: '0',
    likes: '0',
    videos: 0,
    isFollowing: false,
    isPrivate: false,
  });
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [activeTab, setActiveTab] = useState('Videos');
  const [isFollowing, setIsFollowing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [fullScreenIndex, setFullScreenIndex] = useState<number | null>(null);
  const fullScreenFlatListRef = useRef<FlatList>(null);
  const [profileVideos, setProfileVideos] = useState<VideoItem[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [postsOffset, setPostsOffset] = useState(0);
  const [hasMorePosts, setHasMorePosts] = useState(true);

  // Format numbers for display
  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  // Fetch user posts
  const fetchUserPosts = async (offset: number = 0, append: boolean = false) => {
    if (!userId || isLoadingPosts) return;
    
    try {
      setIsLoadingPosts(true);
      const token = await AsyncStorage.getItem('accessToken');
      
      const url = `${buildApiUrl(`api/activites/posts/users/${userId}/`)}?limit=10&offset=${offset}`;
      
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
        const data: PostsResponse = await response.json();
        
        if (data.data && data.data.length > 0) {
          const mappedVideos: VideoItem[] = data.data.map((post) => {
            const thumbnailUrl = post.thumbnail 
              ? convertGsUrlToHttps(buildStorageUrl(post.thumbnail))
              : '';
            const videoUrl = post.hls_media 
              ? convertGsUrlToHttps(buildStorageUrl(post.hls_media))
              : buildStorageUrl(post.source_media);
            
            // Debug: Log thumbnail URL to help diagnose issues
            if (!thumbnailUrl) {
              console.log('Warning: No thumbnail URL for post', post.id);
            }
            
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
      setIsLoadingPosts(false);
    }
  };

  // Handle follow/unfollow
  const handleFollow = async () => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        // User needs to be logged in to follow
        return;
      }

      const newFollowingState = !isFollowing;
      setIsFollowing(newFollowingState); // Optimistic update

      if (newFollowingState) {
        // Follow the user
        const url = `${buildApiUrl('api/followers/')}?user_id=${userId}`;
        const response = await fetchWithAuth(url, {
          method: 'POST',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          // Update followers count optimistically
          const currentFollowers = parseFormattedNumber(userData.followers);
          setUserData(prev => ({
            ...prev,
            followers: formatNumber(currentFollowers + 1),
          }));
        } else {
          // Revert on error
          setIsFollowing(!newFollowingState);
        }
      } else {
        // Unfollow the user (DELETE request) - use /api/followers/{id}
        const url = buildApiUrl(`api/followers/${userId}`);
        const response = await fetchWithAuth(url, {
          method: 'DELETE',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          // Update followers count optimistically
          const currentFollowers = parseFormattedNumber(userData.followers);
          if (currentFollowers > 0) {
            setUserData(prev => ({
              ...prev,
              followers: formatNumber(currentFollowers - 1),
            }));
          }
        } else {
          // Revert on error
          setIsFollowing(!newFollowingState);
        }
      }
    } catch (error) {
      // Revert on error
      setIsFollowing(!isFollowing);
    }
  };

  // Parse formatted numbers back to integers
  const parseFormattedNumber = (formatted: string): number => {
    if (formatted.includes('M')) {
      return Math.floor(parseFloat(formatted.replace('M', '')) * 1000000);
    } else if (formatted.includes('K')) {
      return Math.floor(parseFloat(formatted.replace('K', '')) * 1000);
    }
    return parseInt(formatted) || 0;
  };

  // Fetch user data from API
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setIsLoadingUser(true);
        const token = await AsyncStorage.getItem('accessToken');
        
        // Use the userId from params
        const url = `${buildApiUrl(`api/user/${userId}/`)}?user_id=${userId}`;
        
        // Try with auth first, fallback to regular fetch if no token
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
          
          // Combine first_name and last_name for displayName
          const displayName = data.first_name && data.last_name 
            ? `${data.first_name} ${data.last_name}`.trim()
            : data.first_name || data.last_name || data.user_name || 'User';
          
          // Build profile picture URL if available
          const profilePictureUrl = data.profile_picture 
            ? buildStorageUrl(data.profile_picture)
            : undefined;
          
          // Debug: Log profile picture URL
          if (data.profile_picture) {
            console.log('Profile picture path:', data.profile_picture);
            console.log('Profile picture URL:', profilePictureUrl);
          }
          
          setUserData({
            id: data.id.toString(),
            username: data.user_name || username || 'user',
            displayName: displayName,
            bio: data.bio || '',
            website: data.website || undefined,
            followers: formatNumber(data.followers || 0),
            following: formatNumber(data.following || 0),
            likes: formatNumber(data.likes || 0),
            videos: data.videos || 0,
            isFollowing: false, // This would need a separate endpoint to check
            isPrivate: false, // This would need a separate endpoint to check
            profilePicture: profilePictureUrl,
          });
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setIsLoadingUser(false);
      }
    };

    if (userId) {
      fetchUserData();
      fetchUserPosts(0, false);
    } else {
      setIsLoadingUser(false);
    }
  }, [userId]);

  // Load more posts when scrolling
  const loadMorePosts = () => {
    if (hasMorePosts && !isLoadingPosts) {
      fetchUserPosts(postsOffset, true);
    }
  };

  const navBarHeight = Platform.OS === 'ios' ? 40 + insets.bottom : 30 + insets.bottom;

  const openFullScreen = (index: number) => {
    setFullScreenIndex(index);
  };

  const closeFullScreen = () => {
    setFullScreenIndex(null);
  };

  const onFullScreenViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const index = viewableItems[0].index;
      if (index !== null) {
        setFullScreenIndex(index);
      }
    }
  }).current;

  const fullScreenViewabilityConfig = useMemo(
    () => ({
      itemVisiblePercentThreshold: 50,
    }),
    []
  );

  const FullScreenVideoItem = ({ item, index }: { item: VideoItem; index: number }) => {
    const isActive = fullScreenIndex === index;
    const player = useVideoPlayer(item.videoUrl, (player) => {
      player.loop = true;
      player.muted = false;
    });

    useEffect(() => {
      if (isActive && player) {
        player.play();
      } else if (!isActive && player) {
        player.pause();
        player.muted = true;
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
        
        {/* Navigation Bar */}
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

        {/* Action Buttons */}
        <View style={styles.fullScreenActionButtons}>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="star" size={28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.votes}</Text>
          </Pressable>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="heart" size={28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.likes}</Text>
          </Pressable>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="chatbubble" size={28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.comments}</Text>
          </Pressable>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="bookmark" size={28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.saves}</Text>
          </Pressable>
          <Pressable style={styles.fullScreenActionButton}>
            <Ionicons name="share-social" size={28} color="#fff" />
            <Text style={styles.fullScreenActionCount}>{item.shares}</Text>
          </Pressable>
        </View>

        {/* Bottom Stats */}
        <View style={styles.fullScreenBottomStats}>
          <View style={styles.fullScreenBottomStatsLeft}>
            <Ionicons name="play" size={12} color="#fff" />
            <Text style={styles.fullScreenBottomStatsText}>{item.views}</Text>
          </View>
          <Pressable style={styles.fullScreenAnalyticsButton}>
            <Ionicons name="stats-chart" size={16} color="#fff" />
            <Text style={styles.fullScreenAnalyticsText}>View analytics</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderFullScreenItem = ({ item, index }: { item: VideoItem; index: number }) => {
    return <FullScreenVideoItem item={item} index={index} />;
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

  const renderLikedContent = () => (
    <View style={styles.emptyState}>
      <Ionicons name="heart-outline" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No liked videos yet</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Videos they like will appear here</Text>
    </View>
  );

  const renderSavedContent = () => (
    <View style={styles.emptyState}>
      <FontAwesome name="bookmark-o" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No saved videos</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Saved videos will appear here</Text>
    </View>
  );

  const renderTaggedContent = () => (
    <View style={styles.emptyState}>
      <Ionicons name="person-outline" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No tagged videos</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Tagged videos will appear here</Text>
    </View>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'Videos':
        return renderVideoGrid();
      case 'Tagged':
        return renderTaggedContent();
      default:
        return renderVideoGrid();
    }
  };

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    scrollView: { backgroundColor: isDark ? '#000' : '#fff' },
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
    highlightLabel: { color: isDark ? '#999' : '#666' },
    tabContainer: { 
      borderBottomColor: isDark ? '#333' : '#f0f0f0',
      backgroundColor: isDark ? '#000' : '#fff',
    },
    tabIcon: { color: isDark ? '#666' : '#999' },
    tabIndicator: { backgroundColor: isDark ? '#20D5EC' : '#20D5EC' },
    emptyStateTitle: { color: isDark ? '#fff' : '#000' },
    emptyStateText: { color: isDark ? '#999' : '#666' },
    subscribeButton: {
      borderColor: isDark ? '#333' : '#ccc',
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
    },
    subscribedButton: {
      borderColor: '#20D5EC',
      backgroundColor: isDark ? '#0a1a1f' : '#f0f9ff',
    },
    followingButton: {
      borderColor: isDark ? '#333' : '#ccc',
    },
    followingButtonText: {
      color: isDark ? '#fff' : '#000',
    },
  };

  if (isLoadingUser) {
    return (
      <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
        <View style={[styles.container, dynamicStyles.container, styles.loadingContainer]}>
          <ActivityIndicator size="large" color="#20D5EC" />
          <Text style={[styles.loadingText, dynamicStyles.emptyStateText]}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
      <View style={[styles.container, dynamicStyles.container]}>
        <ScrollView 
          style={[styles.scrollView, dynamicStyles.scrollView]} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: navBarHeight + 20 }}
        >
          {/* Header with back button, username and menu */}
          <View style={[styles.header, dynamicStyles.header]}>
            <View style={styles.headerTop}>
              <Pressable style={styles.backButton} onPress={() => router.back()}>
                <Ionicons name="chevron-back" size={24} color={isDark ? '#fff' : '#000'} />
              </Pressable>
              <View style={styles.userHeader}>
                <Text style={[styles.headerUsername, dynamicStyles.headerUsername]}>@{userData.username}</Text>
                <View style={styles.verificationBadge}>
                  <Ionicons name="checkmark-circle" size={16} color="#20D5EC" />
                </View>
              </View>
              <Pressable style={styles.menuButton}>
                <Ionicons name="ellipsis-horizontal" size={24} color={isDark ? '#fff' : '#000'} />
              </Pressable>
            </View>
          </View>

          {/* Profile Section - New Design */}
          <View style={styles.profileSection}>
            {/* Large Profile Image - Centered */}
            <View style={styles.profileImageWrapper}>
              <View style={styles.profileImageContainer}>
                <Image 
                  source={
                    userData.profilePicture 
                      ? { uri: userData.profilePicture }
                      : require('../assets/images/user.png')
                  }
                  style={styles.profileImage}
                  onError={(error) => {
                    console.log('Profile picture load error:', error.nativeEvent.error);
                    console.log('Profile picture URL:', userData.profilePicture);
                  }}
                />
                {userData.isPrivate && (
                  <View style={styles.privateBadge}>
                    <Ionicons name="lock-closed" size={12} color="#fff" />
                  </View>
                )}
              </View>
            </View>

            {/* Display Name */}
            <Text style={[styles.displayName, dynamicStyles.displayName]}>{userData.displayName}</Text>

            {/* Stats Cards - Modern Card Design */}
            <View style={styles.statsCardsContainer}>
              <View style={[styles.statCard, dynamicStyles.statCard]}>
                <Ionicons name="videocam" size={Platform.OS === 'android' ? 16 : 20} color="#20D5EC" />
                <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.videos}</Text>
                <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Videos</Text>
              </View>
              <Pressable 
                style={[styles.statCard, dynamicStyles.statCard]}
                onPress={() => router.push({
                  pathname: '/user-followers',
                  params: { userId: userId, username: userData.username }
                })}
              >
                <Ionicons name="people" size={Platform.OS === 'android' ? 16 : 20} color="#20D5EC" />
                <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.followers}</Text>
                <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Followers</Text>
              </Pressable>
              <Pressable 
                style={[styles.statCard, dynamicStyles.statCard]}
                onPress={() => router.push({
                  pathname: '/user-following',
                  params: { userId: userId, username: userData.username }
                })}
              >
                <Ionicons name="person-add" size={Platform.OS === 'android' ? 16 : 20} color="#20D5EC" />
                <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.following}</Text>
                <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Following</Text>
              </Pressable>
              <View style={[styles.statCard, dynamicStyles.statCard]}>
                <Ionicons name="heart" size={Platform.OS === 'android' ? 16 : 20} color="#20D5EC" />
                <Text style={[styles.statCardNumber, dynamicStyles.statCardNumber]}>{userData.likes}</Text>
                <Text style={[styles.statCardLabel, dynamicStyles.statCardLabel]}>Likes</Text>
              </View>
            </View>

            {/* Bio Section */}
            {(userData.bio || userData.website) && (
              <View style={styles.bioSection}>
                {userData.bio && (
                  <Text style={[styles.bio, dynamicStyles.bio]}>{userData.bio}</Text>
                )}
                {userData.website && (
                  <Pressable 
                    style={userData.bio ? styles.websiteContainer : undefined}
                    onPress={() => {
                      // Open website in browser
                      const url = userData.website!.startsWith('http') 
                        ? userData.website! 
                        : `https://${userData.website}`;
                      // You can use Linking.openURL(url) here if needed
                    }}
                  >
                    <Text style={[styles.website, dynamicStyles.website]}>{userData.website}</Text>
                  </Pressable>
                )}
              </View>
            )}

            {/* Follow and Subscribe Buttons */}
            <View style={styles.actionButtonsContainer}>
              <Pressable 
                style={[
                  styles.followButton,
                  isFollowing && [styles.followingButton, dynamicStyles.followingButton]
                ]}
                onPress={handleFollow}
              >
                <Text style={[
                  styles.followButtonText,
                  isFollowing && [styles.followingButtonText, dynamicStyles.followingButtonText]
                ]}>
                  {isFollowing ? 'Following' : 'Follow'}
                </Text>
              </Pressable>
              <Pressable 
                style={[
                  styles.subscribeButton,
                  dynamicStyles.subscribeButton,
                  isSubscribed && dynamicStyles.subscribedButton
                ]}
                onPress={async () => {
                  if (!isFollowing) {
                    await handleFollow();
                  }
                  setIsSubscribed(!isSubscribed);
                }}
              >
                <Ionicons 
                  name={isSubscribed ? "notifications" : "notifications-outline"} 
                  size={24} 
                  color={isSubscribed ? "#20D5EC" : (isDark ? "#fff" : "#000")} 
                />
              </Pressable>
            </View>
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
                {activeTab === tab.id && <View style={[styles.tabIndicator, dynamicStyles.tabIndicator]} />}
              </Pressable>
            ))}
          </View>

          {/* Content Area */}
          <View style={styles.contentArea}>
            {renderContent()}
          </View>
        </ScrollView>
      </View>

      {/* Full Screen Modal */}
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
  scrollView: {
    flex: 1,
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
  backButton: {
    padding: 4,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerUsername: {
    fontSize: 20,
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
    paddingHorizontal: 20,
    paddingTop: 24,
    alignItems: 'center',
  },
  profileImageWrapper: {
    marginBottom: 16,
  },
  profileImageContainer: {
    position: 'relative',
    alignSelf: 'center',
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#20D5EC',
  },
  privateBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#20D5EC',
    borderRadius: 8,
    padding: 2,
  },
  displayName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginBottom: 20,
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
    padding: Platform.OS === 'android' ? 10 : 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  statCardNumber: {
    fontSize: Platform.OS === 'android' ? 14 : 18,
    fontWeight: '700',
    color: '#000',
    marginTop: Platform.OS === 'android' ? 6 : 8,
    marginBottom: Platform.OS === 'android' ? 2 : 4,
  },
  statCardLabel: {
    fontSize: Platform.OS === 'android' ? 9 : 11,
    color: '#666',
    fontWeight: '500',
  },
  bioSection: {
    width: '100%',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  bio: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    textAlign: 'center',
  },
  websiteContainer: {
    marginTop: 8,
  },
  website: {
    fontSize: 14,
    color: '#20D5EC',
    textAlign: 'center',
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginBottom: 24,
  },
  followButton: {
    flex: 1,
    backgroundColor: '#20D5EC',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followingButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  followButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  followingButtonText: {
    color: '#000',
  },
  subscribeButton: {
    width: 50,
    height: 50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subscribedButton: {
    borderColor: '#20D5EC',
    backgroundColor: '#f0f9ff',
  },
  highlightsContainer: {
    marginTop: 0,
    marginBottom: 24,
    alignSelf: 'flex-start',
    width: '100%',
  },
  highlightsContentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  highlightItem: {
    alignItems: 'center',
    marginRight: 16,
  },
  newHighlight: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f8f8f8',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
  },
  highlightCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#20D5EC',
    padding: 2,
  },
  highlightImage: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  highlightLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    marginTop: 24,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    position: 'relative',
  },
  activeTab: {},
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
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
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
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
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
  // Full Screen Styles
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  fullScreenItem: {
    width: width,
    position: 'relative',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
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
  fullScreenNavBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 70 : 50,
    paddingBottom: 16,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  fullScreenBackButton: {
    padding: 8,
    marginRight: 12,
  },
  fullScreenSearchInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    fontSize: Platform.OS === 'ios' ? 14 : 12,
    color: '#000',
  },
  fullScreenSearchButton: {
    marginLeft: 8,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
  },
  fullScreenSearchButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: Platform.OS === 'ios' ? 14 : 12,
  },
  fullScreenActionButtons: {
    position: 'absolute',
    right: 16,
    bottom: Platform.OS === 'ios' ? 120 : 80,
    alignItems: 'center',
    gap: 4,
    zIndex: 10,
  },
  fullScreenActionButton: {
    alignItems: 'center',
    gap: 4,
  },
  fullScreenActionCount: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  fullScreenBottomStats: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    zIndex: 10,
  },
  fullScreenBottomStatsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullScreenBottomStatsText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  fullScreenAnalyticsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullScreenAnalyticsText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
