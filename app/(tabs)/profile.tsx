import { View, StyleSheet, Pressable, Text, Image, ScrollView, Dimensions, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons, FontAwesome, Feather, Octicons } from '@expo/vector-icons';
import { useState } from 'react';

const { width } = Dimensions.get('window');

const userData = {
  id: '1',
  username: 'tiktok_user',
  displayName: 'TikTok User',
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
  },
  {
    id: '2',
    thumbnail: 'https://picsum.photos/200/300?random=2',
    views: '1.8M',
    likes: '287K',
  },
  {
    id: '3',
    thumbnail: 'https://picsum.photos/200/300?random=3',
    views: '3.2M',
    likes: '512K',
  },
  {
    id: '4',
    thumbnail: 'https://picsum.photos/200/300?random=4',
    views: '1.2M',
    likes: '198K',
  },
  {
    id: '5',
    thumbnail: 'https://picsum.photos/200/300?random=5',
    views: '4.1M',
    likes: '623K',
  },
  {
    id: '6',
    thumbnail: 'https://picsum.photos/200/300?random=6',
    views: '2.9M',
    likes: '421K',
  },
];

const tabs = ['Videos', 'Liked', 'Saved', 'Tagged'];

export default function ProfileScreen() {
  const [activeTab, setActiveTab] = useState('Videos');
  const [isFollowing, setIsFollowing] = useState(userData.isFollowing);

  const renderVideoGrid = () => (
    <View style={styles.videoGrid}>
      {profileVideos.map((video, index) => (
        <Pressable key={video.id} style={styles.videoItem}>
          <Image 
            source={{ uri: video.thumbnail }} 
            style={styles.videoThumbnail}
          />
          <View style={styles.videoOverlay}>
            <View style={styles.videoStats}>
              <Ionicons name="play" size={14} color="#fff" />
              <Text style={styles.videoStatText}>{video.views}</Text>
            </View>
            <View style={styles.videoStats}>
              <Ionicons name="heart" size={14} color="#fff" />
              <Text style={styles.videoStatText}>{video.likes}</Text>
            </View>
          </View>
        </Pressable>
      ))}
    </View>
  );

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
            <Pressable style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#000" />
            </Pressable>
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
              style={[
                styles.editButton,
                isFollowing && styles.followingButton
              ]}
              onPress={() => setIsFollowing(!isFollowing)}
            >
              <Text style={[
                styles.editButtonText,
                isFollowing && styles.followingButtonText
              ]}>
                {isFollowing ? 'Following' : 'Follow'}
              </Text>
            </Pressable>
            <Pressable style={styles.messageButton}>
              <Text style={styles.messageButtonText}>Message</Text>
            </Pressable>
            <Pressable style={styles.contactButton}>
              <Feather name="user-plus" size={20} color="#000" />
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
              key={tab}
              style={[
                styles.tab,
                activeTab === tab && styles.activeTab
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[
                styles.tabText,
                activeTab === tab && styles.activeTabText
              ]}>
                {tab}
              </Text>
              {activeTab === tab && <View style={styles.tabIndicator} />}
            </Pressable>
          ))}
        </View>

        <View style={styles.contentArea}>
          {renderContent()}
        </View>
      </ScrollView>

      <Pressable style={styles.floatingActionButton}>
        <Ionicons name="add" size={24} color="#fff" />
      </Pressable>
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
    borderColor: '#ff0050',
  },
  privateBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#ff0050',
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
    flex: 2,
    backgroundColor: '#ff0050',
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
  messageButton: {
    flex: 2,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ccc',
    paddingVertical: 8,
    borderRadius: 4,
    alignItems: 'center',
  },
  messageButtonText: {
    color: '#000',
    fontWeight: '600',
    fontSize: 14,
  },
  contactButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ccc',
    paddingVertical: 8,
    borderRadius: 4,
    alignItems: 'center',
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
    borderColor: '#ff0050',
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
  },
  videoStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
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
  floatingActionButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ff0050',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});