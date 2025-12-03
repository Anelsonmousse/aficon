import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Dimensions, FlatList, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const profileVideos = [
  {
    id: '1',
    thumbnail: 'https://picsum.photos/200/300?random=1',
    views: '2.4M',
    likes: '345K',
    votes: '12K',
    comments: '8.2K',
    saves: '45K',
    shares: '3.1K',
  },
  {
    id: '2',
    thumbnail: 'https://picsum.photos/200/300?random=2',
    views: '1.8M',
    likes: '287K',
    votes: '9.5K',
    comments: '6.8K',
    saves: '38K',
    shares: '2.4K',
  },
  {
    id: '3',
    thumbnail: 'https://picsum.photos/200/300?random=3',
    views: '3.2M',
    likes: '512K',
    votes: '18K',
    comments: '12.5K',
    saves: '67K',
    shares: '4.8K',
  },
  {
    id: '4',
    thumbnail: 'https://picsum.photos/200/300?random=4',
    views: '1.2M',
    likes: '198K',
    votes: '7.2K',
    comments: '4.9K',
    saves: '29K',
    shares: '1.8K',
  },
  {
    id: '5',
    thumbnail: 'https://picsum.photos/200/300?random=5',
    views: '4.1M',
    likes: '623K',
    votes: '22K',
    comments: '15.3K',
    saves: '89K',
    shares: '6.2K',
  },
  {
    id: '6',
    thumbnail: 'https://picsum.photos/200/300?random=6',
    views: '2.9M',
    likes: '421K',
    votes: '15K',
    comments: '10.7K',
    saves: '56K',
    shares: '4.1K',
  },
];

const tabs = [
  { id: 'Videos', icon: 'grid-outline', activeIcon: 'grid' },
  { id: 'Liked', icon: 'heart-outline', activeIcon: 'heart' },
  { id: 'Saved', icon: 'bookmark-outline', activeIcon: 'bookmark' },
  { id: 'Tagged', icon: 'pricetag-outline', activeIcon: 'pricetag' },
];

export default function UserProfileScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const windowDimensions = useWindowDimensions();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const userId = params.userId as string;
  const username = params.username as string;
  
  // This would fetch user data based on userId in a real app
  const userData = {
    id: userId,
    username: username || 'user',
    displayName: username?.replace('@', '').replace('_', ' ') || 'User',
    bio: 'Digital Creator 🎬\nFollow for daily content!',
    followers: '2.5M',
    following: '245',
    likes: '15.7M',
    videos: 127,
    isFollowing: false,
    isPrivate: false,
  };
  
  const [activeTab, setActiveTab] = useState('Videos');
  const [isFollowing, setIsFollowing] = useState(userData.isFollowing);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [fullScreenIndex, setFullScreenIndex] = useState<number | null>(null);
  const fullScreenFlatListRef = useRef<FlatList>(null);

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

  const renderFullScreenItem = ({ item, index }: { item: any; index: number }) => {
    const isActive = fullScreenIndex === index;
    
    return (
      <View style={[styles.fullScreenItem, { height: windowDimensions.height }]}>
        <Image 
          source={{ uri: item.thumbnail }} 
          style={styles.fullScreenImage}
          resizeMode="cover"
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

  const renderVideoGrid = () => (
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
    </View>
  );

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
                  source={{ uri: 'https://picsum.photos/200/200?random=profile' }}
                  style={styles.profileImage}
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

            {/* Follow and Subscribe Buttons */}
            <View style={styles.actionButtonsContainer}>
              <Pressable 
                style={[
                  styles.followButton,
                  isFollowing && [styles.followingButton, dynamicStyles.followingButton]
                ]}
                onPress={() => setIsFollowing(!isFollowing)}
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
                onPress={() => {
                  if (!isFollowing) {
                    setIsFollowing(true);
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

            {/* Highlights Section - Keep as is */}
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.highlightsContainer}
              contentContainerStyle={styles.highlightsContentContainer}
            >
              {[1, 2, 3].map((item) => (
                <Pressable key={item} style={styles.highlightItem}>
                  <View style={styles.highlightCircle}>
                    <Image 
                      source={{ uri: `https://picsum.photos/100/100?random=highlight${item}` }}
                      style={styles.highlightImage}
                    />
                  </View>
                  <Text style={[styles.highlightLabel, dynamicStyles.highlightLabel]}>Trip {item}</Text>
                </Pressable>
              ))}
            </ScrollView>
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
    marginBottom: 24,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  statCardNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginTop: 8,
    marginBottom: 4,
  },
  statCardLabel: {
    fontSize: 11,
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
