import { View, StyleSheet, Pressable, Text, Image, ScrollView, Dimensions, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons, FontAwesome, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { useNavigation } from 'expo-router';

const { width } = Dimensions.get('window');

const leaderboardData = {
  topCreators: [
    {
      id: '1',
      rank: 1,
      username: '@charlidamelio',
      displayName: 'Charli D\'Amelio',
      followers: '58.2M',
      likes: '12.4B',
      growth: '+2.1M',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=1',
      badge: 'top1',
    },
    {
      id: '2',
      rank: 2,
      username: '@khaby.lame',
      displayName: 'Khaby Lame',
      followers: '42.8M',
      likes: '9.7B',
      growth: '+1.8M',
      isFollowing: true,
      profilePic: 'https://picsum.photos/100/100?random=2',
      badge: 'top2',
    },
    {
      id: '3',
      rank: 3,
      username: '@bella_poarch',
      displayName: 'Bella Poarch',
      followers: '38.5M',
      likes: '8.9B',
      growth: '+1.2M',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=3',
      badge: 'top3',
    },
    {
      id: '4',
      rank: 4,
      username: '@addisonre',
      displayName: 'Addison Rae',
      followers: '35.2M',
      likes: '7.3B',
      growth: '+890K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=4',
      badge: null,
    },
    {
      id: '5',
      rank: 5,
      username: '@zachking',
      displayName: 'Zach King',
      followers: '32.7M',
      likes: '6.8B',
      growth: '+756K',
      isFollowing: true,
      profilePic: 'https://picsum.photos/100/100?random=5',
      badge: null,
    },
  ],
  risingStars: [
    {
      id: '6',
      rank: 1,
      username: '@new_talent1',
      displayName: 'Creative Creator',
      followers: '1.2M',
      likes: '45.8M',
      growth: '+450K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=6',
      badge: 'rising',
    },
    {
      id: '7',
      rank: 2,
      username: '@dance_pro',
      displayName: 'Dance Pro',
      followers: '980K',
      likes: '38.2M',
      growth: '+320K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=7',
      badge: 'rising',
    },
    {
      id: '8',
      rank: 3,
      username: '@comedy_king',
      displayName: 'Comedy King',
      followers: '850K',
      likes: '29.7M',
      growth: '+280K',
      isFollowing: true,
      profilePic: 'https://picsum.photos/100/100?random=8',
      badge: 'rising',
    },
  ],
  categories: [
    { id: '1', name: 'Dance', icon: '🕺' },
    { id: '2', name: 'Comedy', icon: '😂' },
    { id: '3', name: 'Beauty', icon: '💄' },
    { id: '4', name: 'Cooking', icon: '👨‍🍳' },
    { id: '5', name: 'Fitness', icon: '💪' },
    { id: '6', name: 'Gaming', icon: '🎮' },
    { id: '7', name: 'Music', icon: '🎵' },
    { id: '8', name: 'Education', icon: '📚' },
  ],
  myRank: {
    rank: 12457,
    username: '@your_username',
    displayName: 'Your Name',
    followers: '12.4K',
    likes: '245K',
    growth: '+1.2K',
    profilePic: 'https://picsum.photos/100/100?random=9',
  }
};

const timeFrames = ['Today', 'This Week', 'This Month', 'All Time'];
const leaderboardTypes = ['Top Creators', 'Rising Stars', 'Categories'];

export default function LeaderboardScreen() {
  const [activeTimeFrame, setActiveTimeFrame] = useState('This Week');
  const [activeLeaderboardType, setActiveLeaderboardType] = useState('Top Creators');
  const [selectedCategory, setSelectedCategory] = useState(null);


  const navigation = useNavigation()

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
    } else if (badgeType === 'rising') {
      return (
        <View style={[styles.rankBadge, styles.risingBadge]}>
          <Ionicons name="trending-up" size={16} color="#FF0050" />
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
            {item.rank <= 3 && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={14} color="#20D5EC" />
              </View>
            )}
          </View>
          <Text style={styles.creatorUsername}>{item.username}</Text>
          <View style={styles.creatorStats}>
            <Text style={styles.creatorStat}>{item.followers} followers</Text>
            <Text style={styles.creatorStat}>•</Text>
            <Text style={styles.creatorStat}>{item.likes} likes</Text>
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

  const renderCategoryGrid = () => (
    <View style={styles.categoriesGrid}>
      {leaderboardData.categories.map((category) => (
        <Pressable 
          key={category.id}
          style={[
            styles.categoryCard,
            selectedCategory === category.id && styles.selectedCategoryCard
          ]}
          onPress={() => setSelectedCategory(category.id)}
        >
          <Text style={styles.categoryIcon}>{category.icon}</Text>
          <Text style={styles.categoryName}>{category.name}</Text>
          <Text style={styles.categoryCount}>245 creators</Text>
        </Pressable>
      ))}
    </View>
  );

  const renderMyRankCard = () => (
    <View style={styles.myRankCard}>
      <View style={styles.myRankHeader}>
        <Text style={styles.myRankTitle}>Your Rank</Text>
        <Text style={styles.myRankNumber}>#{leaderboardData.myRank.rank.toLocaleString()}</Text>
      </View>
      <View style={styles.myRankContent}>
        <Image source={{ uri: leaderboardData.myRank.profilePic }} style={styles.myRankImage} />
        <View style={styles.myRankInfo}>
          <Text style={styles.myRankName}>{leaderboardData.myRank.displayName}</Text>
          <Text style={styles.myRankUsername}>{leaderboardData.myRank.username}</Text>
          <View style={styles.myRankStats}>
            <Text style={styles.myRankStat}>{leaderboardData.myRank.followers} followers</Text>
            <Text style={styles.myRankStat}>•</Text>
            <Text style={styles.myRankStat}>{leaderboardData.myRank.likes} likes</Text>
          </View>
        </View>
        <View style={styles.myRankGrowth}>
          <Ionicons name="trending-up" size={16} color="#4CAF50" />
          <Text style={styles.myRankGrowthText}>{leaderboardData.myRank.growth}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Pressable onPress={()=>(navigation.goBack())} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#000" />
            </Pressable>
            <Text style={styles.headerTitle}>Leaderboard</Text>
            <Pressable style={styles.infoButton}>
              <Ionicons name="information-circle-outline" size={24} color="#000" />
            </Pressable>
          </View>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.timeFrameContainer}
          >
            {timeFrames.map((timeFrame) => (
              <Pressable
                key={timeFrame}
                style={[
                  styles.timeFrameButton,
                  activeTimeFrame === timeFrame && styles.activeTimeFrameButton
                ]}
                onPress={() => setActiveTimeFrame(timeFrame)}
              >
                <Text style={[
                  styles.timeFrameText,
                  activeTimeFrame === timeFrame && styles.activeTimeFrameText
                ]}>
                  {timeFrame}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.leaderboardTypeContainer}>
            {leaderboardTypes.map((type) => (
              <Pressable
                key={type}
                style={[
                  styles.leaderboardTypeButton,
                  activeLeaderboardType === type && styles.activeLeaderboardTypeButton
                ]}
                onPress={() => setActiveLeaderboardType(type)}
              >
                <Text style={[
                  styles.leaderboardTypeText,
                  activeLeaderboardType === type && styles.activeLeaderboardTypeText
                ]}>
                  {type}
                </Text>
                {activeLeaderboardType === type && (
                  <View style={styles.typeIndicator} />
                )}
              </Pressable>
            ))}
          </View>
        </View>

        {renderMyRankCard()}

        {activeLeaderboardType === 'Top Creators' && (
          <View style={styles.podiumContainer}>
            <Text style={styles.sectionTitle}>Top Creators This Week</Text>
            <View style={styles.podium}>
              <View style={[styles.podiumItem, styles.podiumSecond]}>
                <View style={styles.podiumBadge}>
                  <Text style={styles.podiumRank}>2</Text>
                </View>
                <Image 
                  source={{ uri: leaderboardData.topCreators[1].profilePic }} 
                  style={styles.podiumImage}
                />
                <Text style={styles.podiumName}>Khaby</Text>
                <Text style={styles.podiumStats}>42.8M</Text>
              </View>

              <View style={[styles.podiumItem, styles.podiumFirst]}>
                <View style={styles.podiumBadge}>
                  <Ionicons name="crown" size={20} color="#FFD700" />
                </View>
                <Image 
                  source={{ uri: leaderboardData.topCreators[0].profilePic }} 
                  style={styles.podiumImage}
                />
                <Text style={styles.podiumName}>Charli</Text>
                <Text style={styles.podiumStats}>58.2M</Text>
              </View>

              <View style={[styles.podiumItem, styles.podiumThird]}>
                <View style={styles.podiumBadge}>
                  <Text style={styles.podiumRank}>3</Text>
                </View>
                <Image 
                  source={{ uri: leaderboardData.topCreators[2].profilePic }} 
                  style={styles.podiumImage}
                />
                <Text style={styles.podiumName}>Bella</Text>
                <Text style={styles.podiumStats}>38.5M</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.contentArea}>
          {activeLeaderboardType === 'Top Creators' && (
            <FlatList
              data={leaderboardData.topCreators}
              renderItem={renderCreatorItem}
              keyExtractor={item => item.id}
              scrollEnabled={false}
              style={styles.creatorsList}
            />
          )}

          {activeLeaderboardType === 'Rising Stars' && (
            <FlatList
              data={leaderboardData.risingStars}
              renderItem={renderCreatorItem}
              keyExtractor={item => item.id}
              scrollEnabled={false}
              style={styles.creatorsList}
            />
          )}

          {activeLeaderboardType === 'Categories' && renderCategoryGrid()}
        </View>

        <View style={styles.infoSection}>
          <View style={styles.infoItem}>
            <Ionicons name="trophy" size={20} color="#FFD700" />
            <Text style={styles.infoText}>Based on engagement and growth</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="refresh" size={20} color="#666" />
            <Text style={styles.infoText}>Updated daily</Text>
          </View>
        </View>
      </ScrollView>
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
    paddingTop: 8,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  infoButton: {
    padding: 4,
  },
  timeFrameContainer: {
    marginBottom: 16,
  },
  timeFrameButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8f8f8',
    marginRight: 8,
  },
  activeTimeFrameButton: {
    backgroundColor: '#ff0050',
  },
  timeFrameText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTimeFrameText: {
    color: '#fff',
  },
  leaderboardTypeContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  leaderboardTypeButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  activeLeaderboardTypeButton: {},
  leaderboardTypeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeLeaderboardTypeText: {
    color: '#000',
  },
  typeIndicator: {
    position: 'absolute',
    bottom: -1,
    width: '60%',
    height: 2,
    backgroundColor: '#000',
  },
  myRankCard: {
    margin: 16,
    padding: 16,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  myRankHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  myRankTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  myRankNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ff0050',
  },
  myRankContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  myRankImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  myRankInfo: {
    flex: 1,
  },
  myRankName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 2,
  },
  myRankUsername: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  myRankStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  myRankStat: {
    fontSize: 12,
    color: '#666',
    marginRight: 4,
  },
  myRankGrowth: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  myRankGrowthText: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
    marginLeft: 4,
  },
  podiumContainer: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  podium: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    height: 180,
  },
  podiumItem: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginHorizontal: 4,
  },
  podiumFirst: {
    height: 140,
    backgroundColor: '#fff8e1',
    borderWidth: 2,
    borderColor: '#FFD700',
    order: 2,
  },
  podiumSecond: {
    height: 120,
    backgroundColor: '#f5f5f5',
    borderWidth: 2,
    borderColor: '#C0C0C0',
    order: 1,
  },
  podiumThird: {
    height: 100,
    backgroundColor: '#f3e5d8',
    borderWidth: 2,
    borderColor: '#CD7F32',
    order: 3,
  },
  podiumBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  podiumRank: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
  },
  podiumImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 8,
  },
  podiumName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  podiumStats: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  contentArea: {
    flex: 1,
  },
  creatorsList: {
    paddingHorizontal: 16,
  },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  creatorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
  risingBadge: {
    backgroundColor: '#ffe6eb',
  },
  rankNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8f8f8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rankNumberText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
  },
  creatorImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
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
  verifiedBadge: {
  },
  creatorUsername: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  creatorStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  creatorStat: {
    fontSize: 12,
    color: '#666',
    marginRight: 4,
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
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    justifyContent: 'space-between',
  },
  categoryCard: {
    width: (width - 48) / 2,
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  selectedCategoryCard: {
    backgroundColor: '#ffe6eb',
    borderColor: '#ff0050',
  },
  categoryIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  categoryCount: {
    fontSize: 12,
    color: '#666',
  },
  infoSection: {
    padding: 16,
    backgroundColor: '#f8f8f8',
    margin: 16,
    borderRadius: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
});