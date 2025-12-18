import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildApiUrl } from '../../constants/api';

const { width } = Dimensions.get('window');

interface Category {
  id: number;
  name: string;
  media: string;
  video_count: number;
  created_at: string;
  updated_at: string;
  amount: number;
}

interface CategoriesResponse {
  data: Category[];
  total_count: number;
}

// Helper function to format video count
const formatVideoCount = (count: number): string => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return count.toString();
};

// Helper function to format amount as currency
const formatAmount = (amount: number): string => {
  return `$${amount.toLocaleString()}`;
};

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
    {
      id: '6',
      rank: 6,
      username: '@creator6',
      displayName: 'Creator Six',
      followers: '28.5M',
      likes: '5.2B',
      growth: '+650K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=6',
      badge: null,
    },
    {
      id: '7',
      rank: 7,
      username: '@creator7',
      displayName: 'Creator Seven',
      followers: '25.3M',
      likes: '4.8B',
      growth: '+580K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=7',
      badge: null,
    },
    {
      id: '8',
      rank: 8,
      username: '@creator8',
      displayName: 'Creator Eight',
      followers: '22.1M',
      likes: '4.1B',
      growth: '+520K',
      isFollowing: true,
      profilePic: 'https://picsum.photos/100/100?random=8',
      badge: null,
    },
    {
      id: '9',
      rank: 9,
      username: '@creator9',
      displayName: 'Creator Nine',
      followers: '19.8M',
      likes: '3.7B',
      growth: '+480K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=9',
      badge: null,
    },
    {
      id: '10',
      rank: 10,
      username: '@creator10',
      displayName: 'Creator Ten',
      followers: '17.5M',
      likes: '3.2B',
      growth: '+420K',
      isFollowing: false,
      profilePic: 'https://picsum.photos/100/100?random=10',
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

const timeFrames = ['Today', 'All Time'];
const leaderboardTypes = ['Top Creators', 'Categories'];

export default function LeaderboardScreen() {
  const [activeTimeFrame, setActiveTimeFrame] = useState('This Week');
  const [activeLeaderboardType, setActiveLeaderboardType] = useState('Top Creators');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [competitionEndDate, setCompetitionEndDate] = useState<Date | null>(null);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const navigation = useNavigation();

  // Fetch current competition data
  useEffect(() => {
    const fetchCurrentCompetition = async () => {
      try {
        const url = buildApiUrl('api/competitions/current/');
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.end_date) {
            const endDate = new Date(data.end_date);
            setCompetitionEndDate(endDate);
          }
        }
      } catch (error) {
        console.error('Error fetching current competition:', error);
      }
    };

    fetchCurrentCompetition();
  }, []);

  // Update countdown timer based on competition end date
  useEffect(() => {
    if (!competitionEndDate) {
      return;
    }

    const updateTimer = () => {
      const now = new Date().getTime();
      const distance = competitionEndDate.getTime() - now;

      if (distance > 0) {
        setTimeLeft({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000),
        });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [competitionEndDate]);

  // Fetch categories from API
  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setIsLoadingCategories(true);

      // Fetch categories from API
      const url = `${buildApiUrl('api/categories/')}?limit=20&offset=0`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      const data: CategoriesResponse = await response.json();

      if (response.ok) {
        setCategories(data.data || []);
      } else {
        const errorMsg = typeof data === 'string' ? data : (data as any).message || 'Failed to load categories';
        console.error('Error loading categories:', errorMsg);
        setCategories([]);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories([]);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const renderRankBadge = (rank: number, badgeType: string | null) => {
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
          <Ionicons name="trending-up" size={16} color="#20D5EC" />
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

  const renderCreatorItem = ({ item, index }: { item: any, index: number }) => (
    <Pressable style={[styles.creatorCard, { borderBottomColor: isDark ? '#333' : '#f0f0f0' }]}>
      <View style={styles.creatorLeft}>
        {renderRankBadge(item.rank, item.badge)}
        <Image source={{ uri: item.profilePic }} style={styles.creatorImage} />
        <View style={styles.creatorInfo}>
          <View style={styles.creatorHeader}>
            <Text style={[styles.creatorName, dynamicStyles.creatorName]}>{item.displayName}</Text>
            {item.rank <= 3 && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={14} color="#20D5EC" />
              </View>
            )}
          </View>
          <Text style={[styles.creatorUsername, dynamicStyles.creatorUsername]}>{item.username}</Text>
          <View style={styles.creatorStats}>
            <Text style={[styles.creatorStat, dynamicStyles.creatorStat]}>{item.followers} followers</Text>
            <Text style={[styles.creatorStat, dynamicStyles.creatorStat]}>•</Text>
            <Text style={[styles.creatorStat, dynamicStyles.creatorStat]}>{item.likes} likes</Text>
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

  const renderCategoryGrid = () => {
    if (isLoadingCategories) {
      return (
        <View style={styles.categoriesGrid}>
          <ActivityIndicator size="large" color="#20D5EC" />
        </View>
      );
    }

    if (categories.length === 0) {
      return (
        <View style={styles.categoriesGrid}>
          <Text style={[styles.categoryCount, dynamicStyles.categoryCount]}>No categories available</Text>
        </View>
      );
    }

    return (
      <View style={styles.categoriesGrid}>
        {categories.map((category) => (
          <Pressable 
            key={category.id}
            style={[
              styles.categoryCard,
              { backgroundColor: isDark ? '#1a1a1a' : '#f8f8f8', borderColor: isDark ? '#333' : '#f0f0f0' },
              selectedCategory === category.id && styles.selectedCategoryCard
            ]}
            onPress={() => setSelectedCategory(category.id)}
          >
            <Text style={styles.categoryIcon}>📁</Text>
            <Text style={[styles.categoryName, dynamicStyles.categoryName]}>{category.name}</Text>
            <Text style={[styles.categoryAmount, { color: '#20D5EC' }]}>
              {formatAmount(category.amount)}
            </Text>
            <Text style={[styles.categoryCount, dynamicStyles.categoryCount]}>
              {formatVideoCount(category.video_count)} videos
            </Text>
          </Pressable>
        ))}
      </View>
    );
  };


  const renderCountdownTimer = () => (
    <View style={styles.countdownContainer}>
      <Text style={styles.countdownTitle}>Competition Ends In</Text>
      <View style={styles.countdownRow}>
        <View style={styles.countdownItem}>
          <Text style={styles.countdownValue}>{timeLeft.days.toString().padStart(2, '0')}</Text>
          <Text style={styles.countdownLabel}>Days</Text>
        </View>
        <Text style={styles.countdownSeparator}>:</Text>
        <View style={styles.countdownItem}>
          <Text style={styles.countdownValue}>{timeLeft.hours.toString().padStart(2, '0')}</Text>
          <Text style={styles.countdownLabel}>Hours</Text>
        </View>
        <Text style={styles.countdownSeparator}>:</Text>
        <View style={styles.countdownItem}>
          <Text style={styles.countdownValue}>{timeLeft.minutes.toString().padStart(2, '0')}</Text>
          <Text style={styles.countdownLabel}>Mins</Text>
        </View>
        <Text style={styles.countdownSeparator}>:</Text>
        <View style={styles.countdownItem}>
          <Text style={styles.countdownValue}>{timeLeft.seconds.toString().padStart(2, '0')}</Text>
          <Text style={styles.countdownLabel}>Secs</Text>
        </View>
      </View>
    </View>
  );

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    headerTitle: { color: isDark ? '#fff' : '#000' },
    timeFrameText: { color: isDark ? '#999' : '#666' },
    activeTimeFrameText: { color: '#fff' },
    leaderboardTypeText: { color: isDark ? '#999' : '#666' },
    activeLeaderboardTypeText: { color: isDark ? '#fff' : '#000' },
    typeIndicator: { backgroundColor: isDark ? '#fff' : '#000' },
    myRankCard: { backgroundColor: isDark ? '#1a1a1a' : '#f8f8f8', borderColor: isDark ? '#333' : '#e0e0e0' },
    myRankTitle: { color: isDark ? '#fff' : '#000' },
    myRankName: { color: isDark ? '#fff' : '#000' },
    myRankUsername: { color: isDark ? '#999' : '#666' },
    myRankStat: { color: isDark ? '#999' : '#666' },
    sectionTitle: { color: isDark ? '#fff' : '#000' },
    podiumName: { color: isDark ? '#fff' : '#000' },
    podiumStats: { color: isDark ? '#999' : '#666' },
    listSectionTitle: { color: isDark ? '#fff' : '#000' },
    creatorName: { color: isDark ? '#fff' : '#000' },
    creatorUsername: { color: isDark ? '#999' : '#666' },
    creatorStat: { color: isDark ? '#999' : '#666' },
    categoryName: { color: isDark ? '#fff' : '#000' },
    categoryCount: { color: isDark ? '#999' : '#666' },
    infoText: { color: isDark ? '#999' : '#666' },
  };

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]}>
      <ScrollView style={[styles.container, dynamicStyles.container]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Pressable onPress={()=>(navigation.goBack())} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color={isDark ? '#fff' : '#000'} />
            </Pressable>
            <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Leaderboard</Text>
            <Pressable style={styles.infoButton}>
              <Ionicons name="information-circle-outline" size={24} color={isDark ? '#fff' : '#000'} />
            </Pressable>
          </View>
          
          {renderCountdownTimer()}
          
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
                  dynamicStyles.timeFrameText,
                  activeTimeFrame === timeFrame && [styles.activeTimeFrameText, dynamicStyles.activeTimeFrameText]
                ]}>
                  {timeFrame}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={[styles.leaderboardTypeContainer, { borderBottomColor: isDark ? '#333' : '#f0f0f0' }]}>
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
                  dynamicStyles.leaderboardTypeText,
                  activeLeaderboardType === type && dynamicStyles.activeLeaderboardTypeText
                ]}>
                  {type}
                </Text>
                {activeLeaderboardType === type && (
                  <View style={[styles.typeIndicator, dynamicStyles.typeIndicator]} />
                )}
              </Pressable>
            ))}
          </View>
        </View>

        <View style={[styles.myRankCard, dynamicStyles.myRankCard]}>
          <View style={styles.myRankHeader}>
            <Text style={[styles.myRankTitle, dynamicStyles.myRankTitle]}>Your Rank</Text>
            <Text style={styles.myRankNumber}>#{leaderboardData.myRank.rank.toLocaleString()}</Text>
          </View>
          <View style={styles.myRankContent}>
            <Image source={{ uri: leaderboardData.myRank.profilePic }} style={styles.myRankImage} />
            <View style={styles.myRankInfo}>
              <Text style={[styles.myRankName, dynamicStyles.myRankName]}>{leaderboardData.myRank.displayName}</Text>
              <Text style={[styles.myRankUsername, dynamicStyles.myRankUsername]}>{leaderboardData.myRank.username}</Text>
              <View style={styles.myRankStats}>
                <Text style={[styles.myRankStat, dynamicStyles.myRankStat]}>{leaderboardData.myRank.followers} followers</Text>
                <Text style={[styles.myRankStat, dynamicStyles.myRankStat]}>•</Text>
                <Text style={[styles.myRankStat, dynamicStyles.myRankStat]}>{leaderboardData.myRank.likes} likes</Text>
              </View>
            </View>
            <View style={styles.myRankGrowth}>
              <Ionicons name="trending-up" size={16} color="#4CAF50" />
              <Text style={styles.myRankGrowthText}>{leaderboardData.myRank.growth}</Text>
            </View>
          </View>
        </View>

        {activeLeaderboardType === 'Top Creators' && (
          <>
            <View style={styles.podiumContainer}>
              <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Top Creators This Week</Text>
              <View style={styles.podium}>
                <View style={styles.podiumColumn}>
                  <View style={[styles.podiumItem, styles.podiumSecond]}>
                    <View style={styles.podiumBadge}>
                      <Text style={styles.podiumRank}>2</Text>
                    </View>
                    <Image 
                      source={{ uri: leaderboardData.topCreators[1].profilePic }} 
                      style={styles.podiumImage}
                    />
                  </View>
                  <Text style={[styles.podiumName, dynamicStyles.podiumName]}>Khaby</Text>
                  <Text style={[styles.podiumStats, dynamicStyles.podiumStats]}>42.8M</Text>
                </View>

                <View style={styles.podiumColumn}>
                  <View style={[styles.podiumItem, styles.podiumFirst]}>
                    <View style={styles.podiumBadge}>
                      <Ionicons name="trophy" size={Platform.OS === 'android' ? 20 : 24} color="#FFD700" />
                    </View>
                    <Image 
                      source={{ uri: leaderboardData.topCreators[0].profilePic }} 
                      style={styles.podiumImage}
                    />
                  </View>
                  <Text style={[styles.podiumName, dynamicStyles.podiumName]}>Charli</Text>
                  <Text style={[styles.podiumStats, dynamicStyles.podiumStats]}>58.2M</Text>
                </View>

                <View style={styles.podiumColumn}>
                  <View style={[styles.podiumItem, styles.podiumThird]}>
                    <View style={styles.podiumBadge}>
                      <Text style={styles.podiumRank}>3</Text>
                    </View>
                    <Image 
                      source={{ uri: leaderboardData.topCreators[2].profilePic }} 
                      style={styles.podiumImage}
                    />
                  </View>
                  <Text style={[styles.podiumName, dynamicStyles.podiumName]}>Bella</Text>
                  <Text style={[styles.podiumStats, dynamicStyles.podiumStats]}>38.5M</Text>
                </View>
              </View>
            </View>
            
            {/* List for ranks 4-10 */}
            <View style={styles.listSection}>
              <Text style={[styles.listSectionTitle, dynamicStyles.listSectionTitle]}>4th - 10th Place</Text>
              <FlatList
                data={leaderboardData.topCreators.slice(3)}
                renderItem={renderCreatorItem}
                keyExtractor={item => item.id}
                scrollEnabled={false}
                style={styles.creatorsList}
              />
            </View>
          </>
        )}

        <View style={styles.contentArea}>
          {activeLeaderboardType === 'Categories' && renderCategoryGrid()}
        </View>

        <View style={[styles.infoSection, { backgroundColor: isDark ? '#1a1a1a' : '#f8f8f8' }]}>
          <View style={styles.infoItem}>
            <Ionicons name="trophy" size={20} color="#FFD700" />
            <Text style={[styles.infoText, dynamicStyles.infoText]}>Based on engagement and growth</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="refresh" size={20} color={isDark ? '#999' : '#666'} />
            <Text style={[styles.infoText, dynamicStyles.infoText]}>Updated daily</Text>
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
    fontSize: Platform.OS === 'android' ? 16 : 18,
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
    backgroundColor: '#20D5EC',
  },
  timeFrameText: {
    fontSize: Platform.OS === 'android' ? 11 : 14,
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
    fontSize: Platform.OS === 'android' ? 12 : 14,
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
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    color: '#000',
  },
  myRankNumber: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    color: '#20D5EC',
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
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 2,
  },
  myRankUsername: {
    fontSize: Platform.OS === 'android' ? 12 : 14,
    color: '#666',
    marginBottom: 4,
  },
  myRankStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  myRankStat: {
    fontSize: Platform.OS === 'android' ? 11 : 12,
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
    fontSize: Platform.OS === 'android' ? 11 : 12,
    color: '#4CAF50',
    fontWeight: '600',
    marginLeft: 4,
  },
  podiumContainer: {
    paddingHorizontal: 16,
    marginBottom: 32,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 20,
  },
  countdownContainer: {
    backgroundColor: '#20D5EC',
    paddingVertical: Platform.OS === 'android' ? 36 : 24,
    paddingHorizontal: Platform.OS === 'android' ? 12 : 16,
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 12 : 16,
    borderRadius: Platform.OS === 'android' ? 16 : 20,
  },
  countdownTitle: {
    fontSize: Platform.OS === 'android' ? 12 : 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: Platform.OS === 'android' ? 12 : 16,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownItem: {
    alignItems: 'center',
    minWidth: Platform.OS === 'android' ? 50 : 60,
  },
  countdownValue: {
    fontSize: Platform.OS === 'android' ? 24 : 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: Platform.OS === 'android' ? 3 : 4,
  },
  countdownLabel: {
    fontSize: Platform.OS === 'android' ? 10 : 12,
    color: '#fff',
    opacity: 0.9,
    fontWeight: '500',
  },
  countdownSeparator: {
    fontSize: Platform.OS === 'android' ? 18 : 24,
    fontWeight: 'bold',
    color: '#fff',
    marginHorizontal: Platform.OS === 'android' ? 6 : 8,
    marginTop: Platform.OS === 'android' ? -12 : -16,
  },
  podium: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: Platform.OS === 'android' ? 12 : 24,
  },
  podiumColumn: {
    alignItems: 'center',
    marginHorizontal: Platform.OS === 'android' ? 4 : 6,
  },
  podiumItem: {
    alignItems: 'center',
    padding: Platform.OS === 'android' ? 12 : 16,
    borderRadius: Platform.OS === 'android' ? 12 : 16,
    justifyContent: 'flex-end',
  },
  podiumFirst: {
    height: Platform.OS === 'android' ? 160 : 210,
    backgroundColor: '#fff8e1',
    borderWidth: Platform.OS === 'android' ? 2 : 3,
    borderColor: '#FFD700',
    justifyContent: 'flex-start',
  },
  podiumSecond: {
    height: Platform.OS === 'android' ? 145 : 190,
    backgroundColor: '#f5f5f5',
    borderWidth: Platform.OS === 'android' ? 2 : 3,
    borderColor: '#C0C0C0',
  },
  podiumThird: {
    height: Platform.OS === 'android' ? 130 : 170,
    backgroundColor: '#f3e5d8',
    borderWidth: Platform.OS === 'android' ? 2 : 3,
    borderColor: '#CD7F32',
  },
  podiumBadge: {
    width: Platform.OS === 'android' ? 32 : 40,
    height: Platform.OS === 'android' ? 32 : 40,
    borderRadius: Platform.OS === 'android' ? 16 : 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 8 : 12,
  },
  podiumRank: {
    fontSize: Platform.OS === 'android' ? 16 : 18,
    fontWeight: 'bold',
    color: '#000',
  },
  podiumImage: {
    width: Platform.OS === 'android' ? 65 : 80,
    height: Platform.OS === 'android' ? 65 : 80,
    borderRadius: Platform.OS === 'android' ? 32.5 : 40,
    marginBottom: Platform.OS === 'android' ? 4 : 6,
  },
  podiumName: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 6,
    marginTop: 6,
  },
  podiumStats: {
    fontSize: Platform.OS === 'android' ? 12 : 14,
    color: '#666',
    fontWeight: '600',
  },
  listSection: {
    paddingHorizontal: 16,
    marginTop: 0,
    paddingTop: 0,
  },
  listSectionTitle: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
    marginTop: 8,
  },
  contentArea: {
    flex: 1,
  },
  creatorsList: {
    paddingHorizontal: Platform.OS === 'android' ? 2 : 6,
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
    width: Platform.OS === 'android' ? 24 : 32,
    height: Platform.OS === 'android' ? 24 : 32,
    borderRadius: 16,
    backgroundColor: '#f8f8f8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  rankNumberText: {
    fontSize: Platform.OS === 'android' ? 10 : 14,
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
    fontSize: Platform.OS === 'android' ? 12 : 16,
    fontWeight: 'bold',
    color: '#000',
    marginRight: 4,
  },
  verifiedBadge: {
  },
  creatorUsername: {
    fontSize: Platform.OS === 'android' ? 10 : 14,
    color: '#666',
    marginBottom: 4,
  },
  creatorStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  creatorStat: {
    fontSize: Platform.OS === 'android' ? 10 : 12,
    color: '#666',
    marginRight: 4,
  },
  growthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  growthText: {
    fontSize: Platform.OS === 'android' ? 11 : 12,
    color: '#4CAF50',
    fontWeight: '600',
    marginLeft: 4,
  },
  followButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#20D5EC',
  },
  followingButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ccc',
  },
  followButtonText: {
    fontSize: Platform.OS === 'android' ? 12 : 14,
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
    borderColor: '#20D5EC',
  },
  categoryIcon: {
    fontSize: Platform.OS === 'android' ? 28 : 32,
    marginBottom: 8,
  },
  categoryName: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  categoryAmount: {
    fontSize: Platform.OS === 'android' ? 16 : 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  categoryCount: {
    fontSize: Platform.OS === 'android' ? 11 : 12,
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
    fontSize: Platform.OS === 'android' ? 12 : 14,
    color: '#666',
    marginLeft: 8,
  },
});