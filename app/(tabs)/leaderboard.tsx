import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildApiUrl, buildStorageUrl, fetchWithAuth } from '../../constants/api';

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
  return `To win: $${amount.toLocaleString()}`;
};

// Helper function to format numbers (followers, likes)
const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  } else if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
};


const timeFrames = ['Current', 'Past Day'];
const leaderboardTypes = ['Top Creators', 'Categories'];

interface RankingUser {
  user_info: {
    user_name: string;
    first_name: string;
    last_name: string;
    profile_picture: string | null;
    country: string | null;
  };
  user_id: number;
  votes: number;
  likes: number;
  followers: number;
  rank: number;
}

interface RankingsResponse {
  user_ranking: number;
  top_ten: RankingUser[];
}

export default function LeaderboardScreen() {
  const [activeTimeFrame, setActiveTimeFrame] = useState('Current');
  const [activeLeaderboardType, setActiveLeaderboardType] = useState('Top Creators');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [competitionEndDate, setCompetitionEndDate] = useState<Date | null>(null);
  const [competitionStartDate, setCompetitionStartDate] = useState<string | null>(null);
  const [competitionEndDateStr, setCompetitionEndDateStr] = useState<string | null>(null);
  const [rankings, setRankings] = useState<RankingsResponse | null>(null);
  const [isLoadingRankings, setIsLoadingRankings] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const navigation = useNavigation();
  const router = useRouter();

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
          let data;
          try {
            data = await response.json();
          } catch (jsonError) {
            console.error('[LEADERBOARD] Error parsing competition JSON:', jsonError);
            return;
          }
          if (data.end_date) {
            const endDate = new Date(data.end_date);
            setCompetitionEndDate(endDate);
            setCompetitionEndDateStr(data.end_date);
          }
          if (data.start_date) {
            setCompetitionStartDate(data.start_date);
          }
        }
      } catch (error) {
        console.error('Error fetching current competition:', error);
      }
    };

    fetchCurrentCompetition();
  }, []);

  // Fetch user data from AsyncStorage
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const userDataStr = await AsyncStorage.getItem('userData');
        if (userDataStr) {
          try {
            const parsed = JSON.parse(userDataStr);
            setUserData(parsed);
          } catch (parseError) {
            console.error('[LEADERBOARD] Error parsing user data JSON:', parseError);
          }
        }
      } catch (error) {
        console.error('[LEADERBOARD] Error loading user data:', error);
      }
    };
    
    loadUserData();
  }, []);

  // Fetch rankings when competition dates are available
  useEffect(() => {
    const fetchRankings = async () => {
      if (!competitionStartDate || !competitionEndDateStr) {
        return;
      }

      try {
        setIsLoadingRankings(true);
        
        // Check if user is logged in
        const accessToken = await AsyncStorage.getItem('accessToken');
        
        // Get user ID from AsyncStorage (only if logged in)
        let userId: number | null = null;
        if (accessToken) {
          const savedUserId = await AsyncStorage.getItem('userId');
          if (savedUserId) {
            userId = parseInt(savedUserId, 10) || null;
          }
          
          // If not found, try to get from userData
          if (!userId && userData) {
            userId = userData.id || null;
          }
        }

        // Build URL with query parameters
        const periodStart = encodeURIComponent(competitionStartDate);
        const periodEnd = encodeURIComponent(competitionEndDateStr);
        
        // Include user_id only if user is logged in and we have a userId
        let url = `${buildApiUrl('api/rankings/current/timeframe')}?period_start=${periodStart}&period_end=${periodEnd}`;
        if (userId) {
          url += `&user_id=${userId}`;
        }
        
        console.log('Fetching rankings from:', url);
        
        const response = await fetchWithAuth(url, {
          method: 'GET',
          headers: {
            'accept': 'application/json',
          },
        });

        if (response.ok) {
          let data: RankingsResponse;
          try {
            data = await response.json();
          } catch (jsonError) {
            console.error('[LEADERBOARD] Error parsing rankings JSON:', jsonError);
            return;
          }
          console.log('Rankings data:', data);
          setRankings(data);
        } else {
          console.error('[LEADERBOARD] Error fetching rankings:', response.status);
        }
      } catch (error) {
        console.error('Error fetching rankings:', error);
      } finally {
        setIsLoadingRankings(false);
      }
    };

    fetchRankings();
  }, [competitionStartDate, competitionEndDateStr, userData]);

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

      let data: CategoriesResponse;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('[LEADERBOARD] Error parsing categories JSON:', jsonError);
        setCategories([]);
        return;
      }

      if (response.ok) {
        setCategories(data.data || []);
      } else {
        const errorMsg = typeof data === 'string' ? data : (data as any).message || 'Failed to load categories';
        console.error('[LEADERBOARD] Error loading categories:', errorMsg);
        setCategories([]);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories([]);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const handleUserPress = (userId: number, username: string) => {
    try {
      router.push({
        pathname: '/user-profile',
        params: { userId: userId.toString(), username: username }
      });
    } catch (navError) {
      console.error('[LEADERBOARD] Navigation error:', navError);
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

  const renderCreatorItem = ({ item, index }: { item: RankingUser, index: number }) => {
    const displayName = item.user_info.first_name && item.user_info.last_name 
      ? `${item.user_info.first_name} ${item.user_info.last_name}`.trim()
      : item.user_info.first_name || item.user_info.last_name || 'User';
    const username = `@${item.user_info.user_name}`;
    const profilePic = item.user_info.profile_picture 
      ? buildStorageUrl(item.user_info.profile_picture)
      : 'https://picsum.photos/100/100?random=' + item.user_id;
    
    // Determine badge type based on rank
    const badgeType = item.rank === 1 ? 'top1' : item.rank === 2 ? 'top2' : item.rank === 3 ? 'top3' : null;
    
    return (
      <Pressable 
        style={[styles.creatorCard, { borderBottomColor: isDark ? '#333' : '#f0f0f0' }]}
        onPress={() => handleUserPress(item.user_id, item.user_info.user_name)}
      >
        <View style={styles.creatorLeft}>
          {renderRankBadge(item.rank, badgeType)}
          <Image source={{ uri: profilePic }} style={styles.creatorImage} />
          <View style={styles.creatorInfo}>
            <View style={styles.creatorHeader}>
              <Text style={[styles.creatorName, dynamicStyles.creatorName]}>{displayName}</Text>
              {item.rank <= 3 && (
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark-circle" size={14} color="#20D5EC" />
                </View>
              )}
            </View>
            <Text style={[styles.creatorUsername, dynamicStyles.creatorUsername]}>{username}</Text>
            <View style={styles.creatorStats}>
              <Text style={[styles.creatorStat, dynamicStyles.creatorStat]}>{formatNumber(item.followers)} followers</Text>
              <Text style={[styles.creatorStat, dynamicStyles.creatorStat]}>•</Text>
              <Text style={[styles.creatorStat, dynamicStyles.creatorStat]}>{formatNumber(item.likes)} likes</Text>
            </View>
          </View>
        </View>
        <Pressable 
          style={[
            styles.followButton,
            styles.followingButton
          ]}
          onPress={(e) => {
            e.stopPropagation();
            // Handle follow action here if needed
          }}
        >
          <Text style={[
            styles.followButtonText,
            styles.followingButtonText
          ]}>
            Follow
          </Text>
        </Pressable>
      </Pressable>
    );
  };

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

        {/* Only show "Your Rank" section if user is logged in and we have rankings with user_ranking */}
        {userData && rankings?.user_ranking && (
          <View style={[styles.myRankCard, dynamicStyles.myRankCard]}>
            <View style={styles.myRankHeader}>
              <Text style={[styles.myRankTitle, dynamicStyles.myRankTitle]}>Your Rank</Text>
              <Text style={styles.myRankNumber}>
                #{rankings.user_ranking.toLocaleString()}
              </Text>
            </View>
            <View style={styles.myRankContent}>
              <Image 
                source={{ 
                  uri: userData?.profile_picture 
                    ? buildStorageUrl(userData.profile_picture)
                    : 'https://picsum.photos/100/100?random=profile'
                }} 
                style={styles.myRankImage} 
              />
              <View style={styles.myRankInfo}>
                <Text style={[styles.myRankName, dynamicStyles.myRankName]}>
                  {userData?.first_name && userData?.last_name
                    ? `${userData.first_name} ${userData.last_name}`.trim()
                    : userData?.first_name || userData?.last_name || 'User'}
                </Text>
                <Text style={[styles.myRankUsername, dynamicStyles.myRankUsername]}>
                  {userData?.user_name ? `@${userData.user_name}` : '@user'}
                </Text>
                <View style={styles.myRankStats}>
                  <Text style={[styles.myRankStat, dynamicStyles.myRankStat]}>
                    {userData?.followers ? formatNumber(userData.followers) : '0'} followers
                  </Text>
                  <Text style={[styles.myRankStat, dynamicStyles.myRankStat]}>•</Text>
                  <Text style={[styles.myRankStat, dynamicStyles.myRankStat]}>
                    {userData?.likes ? formatNumber(userData.likes) : '0'} likes
                  </Text>
                </View>
              </View>
              <View style={styles.myRankGrowth}>
                <Ionicons name="trending-up" size={16} color="#4CAF50" />
                <Text style={styles.myRankGrowthText}>+0</Text>
              </View>
            </View>
          </View>
        )}

        {activeLeaderboardType === 'Top Creators' && (
          <>
            {isLoadingRankings ? (
              <View style={styles.podiumContainer}>
                <ActivityIndicator size="large" color="#20D5EC" />
                <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Loading rankings...</Text>
              </View>
            ) : rankings && rankings.top_ten.length > 0 ? (
              <>
                <View style={styles.podiumContainer}>
                  <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Top Creators</Text>
                  <View style={styles.podium}>
                    {/* Second Place */}
                    {rankings.top_ten.length >= 2 && (
                      <Pressable 
                        style={styles.podiumColumn}
                        onPress={() => handleUserPress(rankings.top_ten[1].user_id, rankings.top_ten[1].user_info.user_name)}
                      >
                        <View style={[styles.podiumItem, styles.podiumSecond]}>
                          <View style={styles.podiumBadge}>
                            <Text style={styles.podiumRank}>2</Text>
                          </View>
                          <Image 
                            source={{ 
                              uri: rankings.top_ten[1].user_info.profile_picture
                                ? buildStorageUrl(rankings.top_ten[1].user_info.profile_picture)
                                : 'https://picsum.photos/100/100?random=' + rankings.top_ten[1].user_id
                            }} 
                            style={styles.podiumImage}
                          />
                        </View>
                        <Text style={[styles.podiumName, dynamicStyles.podiumName]}>
                          {rankings.top_ten[1].user_info.first_name || rankings.top_ten[1].user_info.user_name}
                        </Text>
                        <Text style={[styles.podiumStats, dynamicStyles.podiumStats]}>
                          {formatNumber(rankings.top_ten[1].followers)}
                        </Text>
                      </Pressable>
                    )}

                    {/* First Place */}
                    {rankings.top_ten.length >= 1 && (
                      <Pressable 
                        style={styles.podiumColumn}
                        onPress={() => handleUserPress(rankings.top_ten[0].user_id, rankings.top_ten[0].user_info.user_name)}
                      >
                        <View style={[styles.podiumItem, styles.podiumFirst]}>
                          <View style={styles.podiumBadge}>
                            <Ionicons name="trophy" size={Platform.OS === 'android' ? 20 : 24} color="#FFD700" />
                          </View>
                          <Image 
                            source={{ 
                              uri: rankings.top_ten[0].user_info.profile_picture
                                ? buildStorageUrl(rankings.top_ten[0].user_info.profile_picture)
                                : 'https://picsum.photos/100/100?random=' + rankings.top_ten[0].user_id
                            }} 
                            style={styles.podiumImage}
                          />
                        </View>
                        <Text style={[styles.podiumName, dynamicStyles.podiumName]}>
                          {rankings.top_ten[0].user_info.first_name || rankings.top_ten[0].user_info.user_name}
                        </Text>
                        <Text style={[styles.podiumStats, dynamicStyles.podiumStats]}>
                          {formatNumber(rankings.top_ten[0].followers)}
                        </Text>
                      </Pressable>
                    )}

                    {/* Third Place */}
                    {rankings.top_ten.length >= 3 && (
                      <Pressable 
                        style={styles.podiumColumn}
                        onPress={() => handleUserPress(rankings.top_ten[2].user_id, rankings.top_ten[2].user_info.user_name)}
                      >
                        <View style={[styles.podiumItem, styles.podiumThird]}>
                          <View style={styles.podiumBadge}>
                            <Text style={styles.podiumRank}>3</Text>
                          </View>
                          <Image 
                            source={{ 
                              uri: rankings.top_ten[2].user_info.profile_picture
                                ? buildStorageUrl(rankings.top_ten[2].user_info.profile_picture)
                                : 'https://picsum.photos/100/100?random=' + rankings.top_ten[2].user_id
                            }} 
                            style={styles.podiumImage}
                          />
                        </View>
                        <Text style={[styles.podiumName, dynamicStyles.podiumName]}>
                          {rankings.top_ten[2].user_info.first_name || rankings.top_ten[2].user_info.user_name}
                        </Text>
                        <Text style={[styles.podiumStats, dynamicStyles.podiumStats]}>
                          {formatNumber(rankings.top_ten[2].followers)}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
                
                {/* List for ranks 4-10 */}
                {rankings.top_ten.length > 3 && (
                  <View style={styles.listSection}>
                    <Text style={[styles.listSectionTitle, dynamicStyles.listSectionTitle]}>4th - 10th Place</Text>
                    <FlatList
                      data={rankings.top_ten.slice(3)}
                      renderItem={renderCreatorItem}
                      keyExtractor={item => item.user_id.toString()}
                      scrollEnabled={false}
                      style={styles.creatorsList}
                    />
                  </View>
                )}
              </>
            ) : (
              <View style={styles.podiumContainer}>
                <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>No rankings available</Text>
              </View>
            )}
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