import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

interface SponsorPlan {
  id: number;
  plan_type: 'monthly' | 'competition';
  duration_months?: number;
  competition_timeframe?: string;
  ad_type?: 'category' | 'home_feed';
  category_id?: number;
  category_name?: string;
  status: 'active' | 'expired' | 'pending';
  start_date: string;
  end_date?: string;
}

interface AdVideo {
  id: number;
  video_url: string;
  title: string;
  watched_count: number;
  analytics: {
    general: {
      views: number;
      engagement: number;
      click_through_rate: number;
      impressions: number;
    };
    post_feed: {
      views: number;
      engagement: number;
      click_through_rate: number;
      impressions: number;
    };
    category_specific?: {
      [categoryId: string]: {
        views: number;
        engagement: number;
        click_through_rate: number;
        impressions: number;
      };
    };
  };
}

export default function SponsorHomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  
  const [plans, setPlans] = useState<SponsorPlan[]>([]);
  const [adVideos, setAdVideos] = useState<AdVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const dynamicStyles = getDynamicStyles(isDark);

  useEffect(() => {
    fetchSponsorData();
  }, []);

  const fetchSponsorData = async () => {
    try {
      setIsLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.replace('/auth/sign_in');
        return;
      }

      // Fetch sponsor plans
      const plansResponse = await fetchWithAuth(buildApiUrl('/sponsor/plans/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (plansResponse.ok) {
        const plansData = await plansResponse.json();
        setPlans(plansData.data || []);
      }

      // Fetch ad videos and analytics
      const adsResponse = await fetchWithAuth(buildApiUrl('/sponsor/ads/analytics/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (adsResponse.ok) {
        const adsData = await adsResponse.json();
        setAdVideos(adsData.data || []);
      }
    } catch (error) {
      console.error('Error fetching sponsor data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, dynamicStyles.container]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
          <Text style={[styles.loadingText, dynamicStyles.loadingText]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <View style={[styles.header, dynamicStyles.header]}>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Sponsor Dashboard</Text>
        <TouchableOpacity 
          onPress={() => router.push({ pathname: '/sponsor/dashboard' as any })}
          style={styles.headerButton}
        >
          <Ionicons name="bar-chart-outline" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Active Plans Section */}
        <View style={[styles.section, dynamicStyles.section]}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Active Plans</Text>
          {plans.length === 0 ? (
            <View style={[styles.emptyCard, dynamicStyles.emptyCard]}>
              <Ionicons name="calendar-outline" size={48} color={isDark ? '#666' : '#999'} />
              <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No active plans</Text>
              <TouchableOpacity 
                style={styles.addPlanButton}
                onPress={() => router.push({ pathname: '/sponsor/plans' as any })}
              >
                <Text style={styles.addPlanButtonText}>Add Plan</Text>
              </TouchableOpacity>
            </View>
          ) : (
            plans.map((plan) => (
              <View key={plan.id} style={[styles.planCard, dynamicStyles.planCard]}>
                <View style={styles.planHeader}>
                  <View>
                    <Text style={[styles.planType, dynamicStyles.planType]}>
                      {plan.plan_type === 'monthly' ? 'Monthly Plan' : 'Competition Plan'}
                    </Text>
                    <Text style={[styles.planStatus, dynamicStyles.planStatus]}>
                      Status: {plan.status}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, plan.status === 'active' && styles.statusBadgeActive]}>
                    <Text style={styles.statusBadgeText}>{plan.status}</Text>
                  </View>
                </View>
                {plan.plan_type === 'monthly' && plan.duration_months && (
                  <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                    Duration: {plan.duration_months} months
                  </Text>
                )}
                {plan.plan_type === 'competition' && plan.competition_timeframe && (
                  <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                    Timeframe: {plan.competition_timeframe}
                  </Text>
                )}
                {plan.ad_type && (
                  <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                    Ad Type: {plan.ad_type === 'category' ? `Category - ${plan.category_name || 'N/A'}` : 'Home Feed'}
                  </Text>
                )}
                <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                  Start: {formatDate(plan.start_date)}
                </Text>
                {plan.end_date && (
                  <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                    End: {formatDate(plan.end_date)}
                  </Text>
                )}
              </View>
            ))
          )}
        </View>

        {/* Ad Videos Section */}
        <View style={[styles.section, dynamicStyles.section]}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Ad Performance</Text>
          {adVideos.length === 0 ? (
            <View style={[styles.emptyCard, dynamicStyles.emptyCard]}>
              <Ionicons name="videocam-outline" size={48} color={isDark ? '#666' : '#999'} />
              <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No ad videos yet</Text>
            </View>
          ) : (
            adVideos.map((ad) => (
              <View key={ad.id} style={[styles.adCard, dynamicStyles.adCard]}>
                <Text style={[styles.adTitle, dynamicStyles.adTitle]}>{ad.title}</Text>
                <Text style={[styles.adWatched, dynamicStyles.adWatched]}>
                  Total Watched: {formatNumber(ad.watched_count)}
                </Text>
                <View style={styles.analyticsRow}>
                  <View style={styles.analyticsItem}>
                    <Text style={[styles.analyticsLabel, dynamicStyles.analyticsLabel]}>Views</Text>
                    <Text style={[styles.analyticsValue, dynamicStyles.analyticsValue]}>
                      {formatNumber(ad.analytics.general.views)}
                    </Text>
                  </View>
                  <View style={styles.analyticsItem}>
                    <Text style={[styles.analyticsLabel, dynamicStyles.analyticsLabel]}>Engagement</Text>
                    <Text style={[styles.analyticsValue, dynamicStyles.analyticsValue]}>
                      {formatNumber(ad.analytics.general.engagement)}
                    </Text>
                  </View>
                  <View style={styles.analyticsItem}>
                    <Text style={[styles.analyticsLabel, dynamicStyles.analyticsLabel]}>CTR</Text>
                    <Text style={[styles.analyticsValue, dynamicStyles.analyticsValue]}>
                      {ad.analytics.general.click_through_rate.toFixed(2)}%
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={[styles.section, dynamicStyles.section]}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity 
              style={[styles.actionCard, dynamicStyles.actionCard]}
              onPress={() => router.push({ pathname: '/sponsor/plans' as any })}
            >
              <Ionicons name="add-circle-outline" size={32} color="#20D5EC" />
              <Text style={[styles.actionText, dynamicStyles.actionText]}>Manage Plans</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionCard, dynamicStyles.actionCard]}
              onPress={() => router.push({ pathname: '/sponsor/analytics' as any })}
            >
              <Ionicons name="analytics-outline" size={32} color="#20D5EC" />
              <Text style={[styles.actionText, dynamicStyles.actionText]}>View Analytics</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionCard, dynamicStyles.actionCard]}
              onPress={() => router.push({ pathname: '/sponsor/dashboard' as any })}
            >
              <Ionicons name="bar-chart-outline" size={32} color="#20D5EC" />
              <Text style={[styles.actionText, dynamicStyles.actionText]}>Dashboard</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionCard, dynamicStyles.actionCard]}
              onPress={() => router.push({ pathname: '/(tabs)/sponsor-profile' as any })}
            >
              <Ionicons name="person-outline" size={32} color="#20D5EC" />
              <Text style={[styles.actionText, dynamicStyles.actionText]}>Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  headerButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: '#999',
  },
  addPlanButton: {
    marginTop: 16,
    backgroundColor: '#20D5EC',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addPlanButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  planCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  planType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  planStatus: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#f0f0f0',
  },
  statusBadgeActive: {
    backgroundColor: '#4CAF50',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#fff',
  },
  planDetail: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  adCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  adTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  adWatched: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  analyticsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  analyticsItem: {
    alignItems: 'center',
  },
  analyticsLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  analyticsValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    width: '47%',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  actionText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
    textAlign: 'center',
  },
});

const getDynamicStyles = (isDark: boolean) => StyleSheet.create({
  container: {
    backgroundColor: isDark ? '#000' : '#fff',
  },
  loadingText: {
    color: isDark ? '#fff' : '#000',
  },
  header: {
    borderBottomColor: isDark ? '#333' : '#f0f0f0',
  },
  headerTitle: {
    color: isDark ? '#fff' : '#000',
  },
  section: {},
  sectionTitle: {
    color: isDark ? '#fff' : '#000',
  },
  emptyCard: {
    borderColor: isDark ? '#333' : '#e0e0e0',
  },
  emptyText: {
    color: isDark ? '#666' : '#999',
  },
  planCard: {
    borderColor: isDark ? '#333' : '#e0e0e0',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  planType: {
    color: isDark ? '#fff' : '#000',
  },
  planStatus: {
    color: isDark ? '#999' : '#666',
  },
  planDetail: {
    color: isDark ? '#999' : '#666',
  },
  adCard: {
    borderColor: isDark ? '#333' : '#e0e0e0',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  adTitle: {
    color: isDark ? '#fff' : '#000',
  },
  adWatched: {
    color: isDark ? '#999' : '#666',
  },
  analyticsLabel: {
    color: isDark ? '#999' : '#999',
  },
  analyticsValue: {
    color: isDark ? '#fff' : '#000',
  },
  actionCard: {
    borderColor: isDark ? '#333' : '#e0e0e0',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  actionText: {
    color: isDark ? '#fff' : '#000',
  },
});

