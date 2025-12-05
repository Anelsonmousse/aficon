import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Dimensions, FlatList, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

const userData = {
  id: '1',
  username: 'Africon_user',
  displayName: 'Africon User',
  bio: 'Digital Creator 🎬\nFollow for daily content!\n📧: contact@example.com',
  followers: '2.5M',
  following: '245',
  likes: '15.7M',
  videos: 127,
  isFollowing: false,
  isPrivate: false,
};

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

export default function ProfileScreen() {
  const router = useRouter();
  const windowDimensions = useWindowDimensions();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // This is always the current user's profile page
  const [activeTab, setActiveTab] = useState('Videos');
  const [fullScreenIndex, setFullScreenIndex] = useState<number | null>(null);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const fullScreenFlatListRef = useRef<FlatList>(null);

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

  const renderFullScreenItem = ({ item, index }: { item: typeof profileVideos[0], index: number }) => {
    const bottomStatsHeight = 60; // Approximate height of bottom stats
    const imageHeight = windowDimensions.height - (Platform.OS === 'ios' ? 40 : 0) - bottomStatsHeight;
    
    return (
    <View style={[styles.fullScreenItem, { height: windowDimensions.height }]}>
      <Image 
        source={{ uri: item.thumbnail }} 
        style={[styles.fullScreenImage, { height: imageHeight }]}
        resizeMode="cover"
      />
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
      <View style={styles.fullScreenActionButtons}>
        <Pressable style={styles.fullScreenActionButton}>
          <Ionicons name="checkmark-circle" size={32} color="#fff" />
          <Text style={styles.fullScreenActionCount}>{item.votes}</Text>
        </Pressable>
        <Pressable style={styles.fullScreenActionButton}>
          <Ionicons name="heart" size={32} color="#fff" />
          <Text style={styles.fullScreenActionCount}>{item.likes}</Text>
        </Pressable>
        <Pressable style={styles.fullScreenActionButton}>
          <Ionicons name="chatbubble" size={28} color="#fff" />
          <Text style={styles.fullScreenActionCount}>{item.comments}</Text>
        </Pressable>
        <Pressable style={styles.fullScreenActionButton}>
          <FontAwesome name="bookmark" size={28} color="#fff" />
          <Text style={styles.fullScreenActionCount}>{item.saves}</Text>
        </Pressable>
        <Pressable style={styles.fullScreenActionButton}>
          <Ionicons name="share-social" size={28} color="#fff" />
          <Text style={styles.fullScreenActionCount}>{item.shares}</Text>
        </Pressable>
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
    );
  };

  const renderLikedContent = () => (
    <View style={styles.emptyState}>
      <Ionicons name="heart-outline" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No liked videos yet</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Videos you like will appear here</Text>
    </View>
  );

  const renderSavedContent = () => (
    <View style={styles.emptyState}>
      <FontAwesome name="bookmark-o" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No saved videos</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>Save videos to watch later</Text>
    </View>
  );

  const renderTaggedContent = () => (
    <View style={styles.emptyState}>
      <Ionicons name="person-outline" size={64} color={isDark ? '#666' : '#666'} />
      <Text style={[styles.emptyStateTitle, dynamicStyles.emptyStateTitle]}>No tagged videos</Text>
      <Text style={[styles.emptyStateText, dynamicStyles.emptyStateText]}>You haven't been tagged in any videos</Text>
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

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]}>
      <ScrollView style={[styles.container, dynamicStyles.container]} showsVerticalScrollIndicator={false}>
        {/* Header with username and menu */}
        <View style={[styles.header, dynamicStyles.header]}>
          <View style={styles.headerTop}>
            <View style={styles.userHeader}>
              <Text style={[styles.headerUsername, dynamicStyles.headerUsername]}>@{userData.username}</Text>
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
            <View style={styles.profileImageContainer}>
              <Image 
                source={{ uri: 'https://picsum.photos/200/200?random=profile' }}
                style={styles.profileImage}
              />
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
                router.push({ pathname: '/become-sponsor' as any });
              }}
            >
              <Ionicons name="megaphone-outline" size={22} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Become a Sponsor</Text>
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
                onPress={() => {
                  setShowLogoutModal(false);
                  // Handle logout logic here
                  // For example: router.replace('/auth/sign_in');
                  console.log('User logged out');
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
  editButton: {
    width: '100%',
    backgroundColor: '#20D5EC',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  editButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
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
  fullScreenSearchInput: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    color: '#fff',
    fontSize: Platform.OS === 'ios' ? 14 : 10,
    borderColor: '#fff',
    borderWidth: 1,
  },
  fullScreenSearchButton: {
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    paddingHorizontal: 12,
  },
  fullScreenSearchButtonText: {
    color: '#fff',
    fontSize: Platform.OS === 'ios' ? 14 : 10,
    fontWeight: '500',
  },
  fullScreenBottomStats: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#000',
  },
  fullScreenBottomStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullScreenBottomStatText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  fullScreenAnalyticsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullScreenAnalyticsText: {
    color: '#fff',
    fontSize: 14,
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
    fontSize: 12,
    fontWeight: '600',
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
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 200,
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
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  menuItemText: {
    fontSize: 16,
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
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginTop: 12,
    marginBottom: 8,
  },
  logoutModalMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  logoutModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  logoutModalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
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
    fontSize: 16,
    fontWeight: '600',
  },
  logoutConfirmText: {
    color: '#fff',
  },
});