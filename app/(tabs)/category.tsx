import { View, StyleSheet, Pressable, Text, Image, ScrollView, Dimensions, FlatList, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons, FontAwesome, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useState, useRef } from 'react';

const { width, height } = Dimensions.get('window');

const categoryData = {
  id: 'dance',
  name: 'Dance',
  icon: '🕺',
  description: 'Best dance creators and trends',
  totalCreators: '245K',
  totalVideos: '12.4M',
  trendingHashtags: ['#dance', '#choreography', '#dancechallenge', '#hiphop'],
  topCreators: [
    {
      id: '1',
      rank: 1,
      username: '@dance_pro',
      displayName: 'Dance Pro',
      followers: '15.2M',
      likes: '2.4B',
      growth: '+1.2M',
      isFollowing: false,
      profilePic: 'https://picsum.photos/200/200?random=11',
      badge: 'top1',
      specialty: 'Hip Hop',
      videos: 345,
      engagement: '12.8%',
    },
    {
      id: '2',
      rank: 2,
      username: '@choreo_queen',
      displayName: 'Choreo Queen',
      followers: '12.8M',
      likes: '1.9B',
      growth: '+980K',
      isFollowing: true,
      profilePic: 'https://picsum.photos/200/200?random=12',
      badge: 'top2',
      specialty: 'Contemporary',
      videos: 287,
      engagement: '11.2%',
    },
    {
      id: '3',
      rank: 3,
      username: '@urban_dancer',
      displayName: 'Urban Dancer',
      followers: '9.7M',
      likes: '1.5B',
      growth: '+756K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/200/200?random=13',
      badge: 'top3',
      specialty: 'Urban Dance',
      videos: 412,
      engagement: '10.8%',
    },
    {
      id: '4',
      rank: 4,
      username: '@ballet_star',
      displayName: 'Ballet Star',
      followers: '8.3M',
      likes: '1.2B',
      growth: '+623K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/200/200?random=14',
      badge: null,
      specialty: 'Ballet',
      videos: 198,
      engagement: '9.7%',
    },
    {
      id: '5',
      rank: 5,
      username: '@street_style',
      displayName: 'Street Style',
      followers: '7.1M',
      likes: '980M',
      growth: '+512K',
      isFollowing: true,
      profilePic: 'https://picsum.photos/200/200?random=15',
      badge: null,
      specialty: 'Street Dance',
      videos: 324,
      engagement: '8.9%',
    },
  ],
  trendingVideos: [
    {
      id: 'v1',
      thumbnail: 'https://picsum.photos/300/400?random=21',
      creator: '@dance_pro',
      likes: '2.4M',
      comments: '45K',
      plays: '15.7M',
      duration: '0:45',
    },
    {
      id: 'v2',
      thumbnail: 'https://picsum.photos/300/400?random=22',
      creator: '@choreo_queen',
      likes: '1.8M',
      comments: '32K',
      plays: '12.3M',
      duration: '0:38',
    },
    {
      id: 'v3',
      thumbnail: 'https://picsum.photos/300/400?random=23',
      creator: '@urban_dancer',
      likes: '1.5M',
      comments: '28K',
      plays: '9.8M',
      duration: '0:52',
    },
  ],
  subCategories: [
    { id: 'hiphop', name: 'Hip Hop', creators: '89K', trending: true },
    { id: 'contemporary', name: 'Contemporary', creators: '45K', trending: false },
    { id: 'ballet', name: 'Ballet', creators: '32K', trending: true },
    { id: 'street', name: 'Street', creators: '67K', trending: false },
    { id: 'latin', name: 'Latin', creators: '28K', trending: true },
    { id: 'breakdance', name: 'Breakdance', creators: '41K', trending: false },
  ]
};

const categoryTabs = ['Rankings', 'Trending', 'Subcategories', 'Discover'];

export default function CategoryScreen() {
  const [activeTab, setActiveTab] = useState('Rankings');
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);
  const scrollY = useRef(new Animated.Value(0)).current;

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 200],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const headerHeight = scrollY.interpolate({
    inputRange: [0, 200],
    outputRange: [300, 100],
    extrapolate: 'clamp',
  });

  const renderRankBadge = (rank, badgeType) => {
    if (badgeType === 'top1') {
      return (
        <View style={[styles.rankBadge, styles.top1Badge]}>
          <Ionicons name="trophy" size={20} color="#FFD700" />
        </View>
      );
    } else if (badgeType === 'top2') {
      return (
        <View style={[styles.rankBadge, styles.top2Badge]}>
          <Ionicons name="medal" size={18} color="#C0C0C0" />
        </View>
      );
    } else if (badgeType === 'top3') {
      return (
        <View style={[styles.rankBadge, styles.top3Badge]}>
          <Ionicons name="medal" size={18} color="#CD7F32" />
        </View>
      );
    } else {
      return (
        <View style={styles.rankNumber}>
          <Text style={styles.rankNumberText}>{rank}</Text>
        </View>
      );
    }
  };

  const renderCreatorItem = ({ item, index }) => (
    <Pressable style={styles.creatorCard}>
      <View style={styles.creatorLeft}>
        {renderRankBadge(item.rank, item.badge)}
        <Image source={{ uri: item.profilePic }} style={styles.creatorImage} />
        <View style={styles.creatorInfo}>
          <View style={styles.creatorHeader}>
            <Text style={styles.creatorName}>{item.displayName}</Text>
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={14} color="#20D5EC" />
            </View>
          </View>
          <Text style={styles.creatorUsername}>{item.username}</Text>
          <Text style={styles.creatorSpecialty}>{item.specialty}</Text>
          <View style={styles.creatorStats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{item.followers}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{item.videos}</Text>
              <Text style={styles.statLabel}>Videos</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{item.engagement}</Text>
              <Text style={styles.statLabel}>Engagement</Text>
            </View>
          </View>
          <View style={styles.growthContainer}>
            <Ionicons name="trending-up" size={12} color="#4CAF50" />
            <Text style={styles.growthText}>{item.growth} this week</Text>
          </View>
        </View>
      </View>
      <Pressable 
        style={[
          styles.followButton,
          item.isFollowing && styles.followingButton
        ]}
      >
        <Text style={[
          styles.followButtonText,
          item.isFollowing && styles.followingButtonText
        ]}>
          {item.isFollowing ? 'Following' : 'Follow'}
        </Text>
      </Pressable>
    </Pressable>
  );

  const renderTrendingVideo = ({ item }) => (
    <Pressable style={styles.trendingVideoCard}>
      <Image source={{ uri: item.thumbnail }} style={styles.trendingVideoThumbnail} />
      <View style={styles.videoOverlay}>
        <View style={styles.playButton}>
          <Ionicons name="play" size={20} color="#fff" />
        </View>
        <Text style={styles.videoDuration}>{item.duration}</Text>
      </View>
      <View style={styles.videoInfo}>
        <Text style={styles.videoCreator}>{item.creator}</Text>
        <View style={styles.videoStats}>
          <View style={styles.videoStat}>
            <Ionicons name="heart" size={12} color="#666" />
            <Text style={styles.videoStatText}>{item.likes}</Text>
          </View>
          <View style={styles.videoStat}>
            <Ionicons name="play" size={12} color="#666" />
            <Text style={styles.videoStatText}>{item.plays}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );

  const renderSubCategory = ({ item }) => (
    <Pressable 
      style={[
        styles.subCategoryCard,
        selectedSubCategory === item.id && styles.selectedSubCategoryCard
      ]}
      onPress={() => setSelectedSubCategory(item.id)}
    >
      <View style={styles.subCategoryHeader}>
        <Text style={styles.subCategoryName}>{item.name}</Text>
        {item.trending && (
          <View style={styles.trendingBadge}>
            <Ionicons name="trending-up" size={12} color="#fff" />
          </View>
        )}
      </View>
      <Text style={styles.subCategoryCount}>{item.creators} creators</Text>
      <View style={styles.creatorAvatars}>
        {[1, 2, 3].map((avatar) => (
          <Image 
            key={avatar}
            source={{ uri: `https://picsum.photos/30/30?random=avatar${avatar}${item.id}` }}
            style={styles.creatorAvatar}
          />
        ))}
        <View style={styles.moreCreators}>
          <Text style={styles.moreText}>+</Text>
        </View>
      </View>
    </Pressable>
  );

  const renderDiscoverContent = () => (
    <View style={styles.discoverGrid}>
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <Pressable key={item} style={styles.discoverCard}>
          <Image 
            source={{ uri: `https://picsum.photos/200/300?random=discover${item}` }}
            style={styles.discoverImage}
          />
          <View style={styles.discoverOverlay}>
            <Text style={styles.discoverTitle}>Dance Trend #{item}</Text>
            <Text style={styles.discoverSubtitle}>245K videos</Text>
          </View>
          <Pressable style={styles.discoverPlayButton}>
            <Ionicons name="play" size={16} color="#fff" />
          </Pressable>
        </Pressable>
      ))}
    </View>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'Rankings':
        return (
          <FlatList
            data={categoryData.topCreators}
            renderItem={renderCreatorItem}
            keyExtractor={item => item.id}
            scrollEnabled={false}
            style={styles.creatorsList}
          />
        );
      case 'Trending':
        return (
          <FlatList
            data={categoryData.trendingVideos}
            renderItem={renderTrendingVideo}
            keyExtractor={item => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.trendingList}
            contentContainerStyle={styles.trendingContent}
          />
        );
      case 'Subcategories':
        return (
          <View style={styles.subCategoriesGrid}>
            {categoryData.subCategories.map((item) => (
              <View key={item.id} style={styles.subCategoryWrapper}>
                {renderSubCategory({ item })}
              </View>
            ))}
          </View>
        );
      case 'Discover':
        return renderDiscoverContent();
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Animated.ScrollView
          showsVerticalScrollIndicator={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: false }
          )}
          scrollEventThrottle={16}
        >
          <Animated.View style={[styles.categoryHeader, { height: headerHeight }]}>
            <View style={styles.categoryBackground}>
              <View style={styles.categoryGradient} />
            </View>
            
            <Animated.View style={[styles.categoryInfo, { opacity: headerOpacity }]}>
              <Text style={styles.categoryIcon}>{categoryData.icon}</Text>
              <Text style={styles.categoryName}>{categoryData.name}</Text>
              <Text style={styles.categoryDescription}>{categoryData.description}</Text>
              
              <View style={styles.categoryStats}>
                <View style={styles.categoryStat}>
                  <Text style={styles.categoryStatNumber}>{categoryData.totalCreators}</Text>
                  <Text style={styles.categoryStatLabel}>Creators</Text>
                </View>
                <View style={styles.categoryStat}>
                  <Text style={styles.categoryStatNumber}>{categoryData.totalVideos}</Text>
                  <Text style={styles.categoryStatLabel}>Videos</Text>
                </View>
                <View style={styles.categoryStat}>
                  <Text style={styles.categoryStatNumber}>98.2M</Text>
                  <Text style={styles.categoryStatLabel}>Likes</Text>
                </View>
              </View>

              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.hashtagsContainer}
              >
                {categoryData.trendingHashtags.map((hashtag, index) => (
                  <Pressable key={hashtag} style={styles.hashtagPill}>
                    <Text style={styles.hashtagText}>{hashtag}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </Animated.View>
          </Animated.View>

          <View style={styles.tabContainer}>
            {categoryTabs.map((tab) => (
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

          <View style={styles.bottomSpacer} />
        </Animated.ScrollView>

        <Animated.View style={[styles.fixedHeader, { opacity: Animated.subtract(1, headerOpacity) }]}>
          <View style={styles.fixedHeaderContent}>
            <Pressable style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#000" />
            </Pressable>
            <Text style={styles.fixedHeaderTitle}>{categoryData.name}</Text>
            <Pressable style={styles.searchButton}>
              <Ionicons name="search" size={20} color="#000" />
            </Pressable>
          </View>
        </Animated.View>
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
    backgroundColor: '#fff',
  },
  categoryHeader: {
    backgroundColor: '#ff0050',
    overflow: 'hidden',
  },
  categoryBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  categoryGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#ff0050',
    opacity: 0.9,
  },
  categoryInfo: {
    padding: 20,
    alignItems: 'center',
  },
  categoryIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  categoryDescription: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginBottom: 20,
  },
  categoryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 20,
  },
  categoryStat: {
    alignItems: 'center',
  },
  categoryStatNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  categoryStatLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  hashtagsContainer: {
    marginBottom: 20,
  },
  hashtagPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  hashtagText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
  },
  activeTab: {},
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
    width: '40%',
    height: 2,
    backgroundColor: '#ff0050',
  },
  contentArea: {
    flex: 1,
    minHeight: height - 200,
  },
  creatorsList: {
    padding: 16,
  },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  creatorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  top1Badge: {
    backgroundColor: '#fff8e1',
  },
  top2Badge: {
    backgroundColor: '#f5f5f5',
  },
  top3Badge: {
    backgroundColor: '#f3e5d8',
  },
  rankNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f8f8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rankNumberText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
  },
  creatorImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  creatorInfo: {
    flex: 1,
  },
  creatorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  creatorName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginRight: 4,
  },
  verifiedBadge: {},
  creatorUsername: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  creatorSpecialty: {
    fontSize: 12,
    color: '#ff0050',
    fontWeight: '600',
    marginBottom: 8,
  },
  creatorStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    color: '#666',
  },
  growthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  growthText: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
    marginLeft: 4,
  },
  followButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#ff0050',
  },
  followingButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  followButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  followingButtonText: {
    color: '#666',
  },
  trendingList: {
    paddingVertical: 16,
  },
  trendingContent: {
    paddingHorizontal: 16,
  },
  trendingVideoCard: {
    width: 200,
    marginRight: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    overflow: 'hidden',
  },
  trendingVideoThumbnail: {
    width: '100%',
    height: 300,
    backgroundColor: '#e0e0e0',
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoDuration: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    color: '#fff',
    fontSize: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  videoInfo: {
    padding: 12,
  },
  videoCreator: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  videoStats: {
    flexDirection: 'row',
  },
  videoStat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  videoStatText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  subCategoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
  },
  subCategoryWrapper: {
    width: '50%',
    padding: 8,
  },
  subCategoryCard: {
    backgroundColor: '#f8f8f8',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  selectedSubCategoryCard: {
    backgroundColor: '#ffe6eb',
    borderColor: '#ff0050',
  },
  subCategoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  subCategoryName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  trendingBadge: {
    backgroundColor: '#ff0050',
    borderRadius: 8,
    padding: 4,
  },
  subCategoryCount: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
  },
  creatorAvatars: {
    flexDirection: 'row',
  },
  creatorAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: -8,
    borderWidth: 2,
    borderColor: '#fff',
  },
  moreCreators: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  moreText: {
    fontSize: 12,
    color: '#666',
    fontWeight: 'bold',
  },
  discoverGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
  },
  discoverCard: {
    width: '50%',
    padding: 8,
    position: 'relative',
  },
  discoverImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  discoverOverlay: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
  },
  discoverTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  discoverSubtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  discoverPlayButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fixedHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingTop: 50,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  fixedHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
  },
  backButton: {
    padding: 4,
  },
  fixedHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  searchButton: {
    padding: 4,
  },
  bottomSpacer: {
    height: 100,
  },
});