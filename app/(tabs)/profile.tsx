import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Dimensions, FlatList, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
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
  
  // This is always the current user's profile page
  const [activeTab, setActiveTab] = useState('Videos');
  const [fullScreenIndex, setFullScreenIndex] = useState<number | null>(null);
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
      <Ionicons name="heart-outline" size={64} color="#666" />
      <Text style={styles.emptyStateTitle}>No liked videos yet</Text>
      <Text style={styles.emptyStateText}>Videos you like will appear here</Text>
    </View>
  );

  const renderSavedContent = () => (
    <View style={styles.emptyState}>
      <FontAwesome name="bookmark-o" size={64} color="#666" />
      <Text style={styles.emptyStateTitle}>No saved videos</Text>
      <Text style={styles.emptyStateText}>Save videos to watch later</Text>
    </View>
  );

  const renderTaggedContent = () => (
    <View style={styles.emptyState}>
      <Ionicons name="person-outline" size={64} color="#666" />
      <Text style={styles.emptyStateTitle}>No tagged videos</Text>
      <Text style={styles.emptyStateText}>You haven't been tagged in any videos</Text>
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
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.userHeader}>
              <Text style={styles.username}>@{userData.username}</Text>
              <View style={styles.verificationBadge}>
                <Ionicons name="checkmark-circle" size={14} color="#20D5EC" />
              </View>
            </View>
            <Pressable style={styles.menuButton}>
              <Ionicons name="ellipsis-horizontal" size={24} color="#000" />
            </Pressable>
          </View>
        </View>

        <View style={styles.profileSection}>
          <View style={styles.profileHeader}>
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
            
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{userData.videos}</Text>
                <Text style={styles.statLabel}>Videos</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{userData.followers}</Text>
                <Text style={styles.statLabel}>Followers</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{userData.following}</Text>
                <Text style={styles.statLabel}>Following</Text>
              </View>
            </View>
          </View>

          <View style={styles.userInfo}>
            <Text style={styles.displayName}>{userData.displayName}</Text>
            <Text style={styles.bio}>{userData.bio}</Text>
          </View>

          <View style={styles.actionButtons}>
            <Pressable 
              style={styles.editButton}
              onPress={() => router.push('/edit-profile')}
            >
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </Pressable>
          </View>

          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.highlightsContainer}
          >
            <Pressable style={styles.highlightItem}>
              <View style={styles.newHighlight}>
                <Ionicons name="add" size={24} color="#000" />
              </View>
              <Text style={styles.highlightLabel}>New</Text>
            </Pressable>
            {[1, 2, 3, 4].map((item) => (
              <Pressable key={item} style={styles.highlightItem}>
                <View style={styles.highlightCircle}>
                  <Image 
                    source={{ uri: `https://picsum.photos/100/100?random=highlight${item}` }}
                    style={styles.highlightImage}
                  />
                </View>
                <Text style={styles.highlightLabel}>Trip {item}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={styles.tabContainer}>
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
                color={activeTab === tab.id ? '#000' : '#666'} 
              />
              {activeTab === tab.id && <View style={styles.tabIndicator} />}
            </Pressable>
          ))}
        </View>

        <View style={styles.contentArea}>
          {renderContent()}
        </View>
      </ScrollView>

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
    paddingHorizontal: 16,
    paddingVertical: 8,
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
  username: {
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 4,
  },
  verificationBadge: {
    marginLeft: 2,
  },
  menuButton: {
    padding: 4,
  },
  profileSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  profileImageContainer: {
    position: 'relative',
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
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
  statsContainer: {
    flexDirection: 'row',
    flex: 1,
    justifyContent: 'space-around',
    marginLeft: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  userInfo: {
    marginTop: 16,
  },
  displayName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  bio: {
    fontSize: 14,
    color: '#333',
    lineHeight: 18,
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 8,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#20D5EC',
    paddingVertical: 8,
    borderRadius: 4,
    alignItems: 'center',
  },
  followingButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  editButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  followingButtonText: {
    color: '#000',
  },
  highlightsContainer: {
    marginTop: 20,
    flexDirection: 'row',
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
    marginTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  activeTab: {
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: '#000',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: -1,
    width: '50%',
    height: 2,
    backgroundColor: '#000',
  },
  contentArea: {
    flex: 1,
    minHeight: 400,
  },
  videoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 1,
  },
  videoItem: {
    width: (width - 2) / 3,
    aspectRatio: 9/16,
    padding: 1,
    position: 'relative',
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
});