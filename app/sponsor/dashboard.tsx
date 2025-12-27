import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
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
  total_views: number;
  general_performance: {
    views: number;
    engagement: number;
    click_through_rate: number;
  };
  post_feed_performance: {
    views: number;
    engagement: number;
    click_through_rate: number;
  };
  category_performance?: {
    category_id: number;
    category_name: string;
    views: number;
    engagement: number;
    click_through_rate: number;
  };
}

export default function SponsorDashboard() {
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
      Alert.alert('Error', 'Failed to load sponsor data. Please try again.');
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
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Sponsor Dashboard</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Active Plans Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Active Plans</Text>
          {plans.length === 0 ? (
            <View style={[styles.emptyCard, dynamicStyles.emptyCard]}>
              <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No active plans</Text>
              <TouchableOpacity 
                style={styles.addPlanButton}
                onPress={() => router.push({ pathname: '/sponsor/plans' as any })}
              >
                <Text style={styles.addPlanButtonText}>Add New Plan</Text>
              </TouchableOpacity>
            </View>
          ) : (
            plans.map((plan) => (
              <View key={plan.id} style={[styles.planCard, dynamicStyles.planCard]}>
                <View style={styles.planHeader}>
                  <View>
                    <Text style={[styles.planType, dynamicStyles.planType]}>
                      {plan.plan_type === 'monthly' ? 'Monthly Plan' : 'Competition Sponsorship'}
                    </Text>
                    {plan.plan_type === 'monthly' && plan.duration_months && (
                      <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                        {plan.duration_months} month{plan.duration_months > 1 ? 's' : ''}
                      </Text>
                    )}
                    {plan.plan_type === 'competition' && (
                      <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                        {plan.ad_type === 'category' 
                          ? `Category: ${plan.category_name || 'N/A'}`
                          : 'Home Feed Ads'
                        }
                      </Text>
                    )}
                  </View>
                  <View style={[
                    styles.statusBadge,
                    plan.status === 'active' ? styles.statusActive : styles.statusExpired
                  ]}>
                    <Text style={styles.statusText}>{plan.status.toUpperCase()}</Text>
                  </View>
                </View>
                <View style={styles.planDates}>
                  <Text style={[styles.dateText, dynamicStyles.dateText]}>
                    Started: {formatDate(plan.start_date)}
                  </Text>
                  {plan.end_date && (
                    <Text style={[styles.dateText, dynamicStyles.dateText]}>
                      Ends: {formatDate(plan.end_date)}
                    </Text>
                  )}
                </View>
              </View>
            ))
          )}
        </View>

        {/* Ad Videos Analytics Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Ad Performance</Text>
          {adVideos.length === 0 ? (
            <View style={[styles.emptyCard, dynamicStyles.emptyCard]}>
              <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No ad videos yet</Text>
            </View>
          ) : (
            adVideos.map((ad) => (
              <View key={ad.id} style={[styles.adCard, dynamicStyles.adCard]}>
                <Text style={[styles.adTitle, dynamicStyles.adTitle]}>{ad.title}</Text>
                <View style={styles.analyticsRow}>
                  <View style={styles.analyticsItem}>
                    <Text style={[styles.analyticsLabel, dynamicStyles.analyticsLabel]}>Total Views</Text>
                    <Text style={[styles.analyticsValue, dynamicStyles.analyticsValue]}>
                      {formatNumber(ad.total_views)}
                    </Text>
                  </View>
                </View>

                {/* General Performance */}
                <View style={styles.performanceSection}>
                  <Text style={[styles.performanceTitle, dynamicStyles.performanceTitle]}>General Performance</Text>
                  <View style={styles.performanceRow}>
                    <View style={styles.performanceItem}>
                      <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Views</Text>
                      <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                        {formatNumber(ad.general_performance.views)}
                      </Text>
                    </View>
                    <View style={styles.performanceItem}>
                      <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Engagement</Text>
                      <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                        {ad.general_performance.engagement.toFixed(1)}%
                      </Text>
                    </View>
                    <View style={styles.performanceItem}>
                      <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>CTR</Text>
                      <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                        {ad.general_performance.click_through_rate.toFixed(1)}%
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Post Feed Performance */}
                <View style={styles.performanceSection}>
                  <Text style={[styles.performanceTitle, dynamicStyles.performanceTitle]}>Post Feed Performance</Text>
                  <View style={styles.performanceRow}>
                    <View style={styles.performanceItem}>
                      <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Views</Text>
                      <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                        {formatNumber(ad.post_feed_performance.views)}
                      </Text>
                    </View>
                    <View style={styles.performanceItem}>
                      <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Engagement</Text>
                      <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                        {ad.post_feed_performance.engagement.toFixed(1)}%
                      </Text>
                    </View>
                    <View style={styles.performanceItem}>
                      <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>CTR</Text>
                      <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                        {ad.post_feed_performance.click_through_rate.toFixed(1)}%
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Category Performance (if applicable) */}
                {ad.category_performance && (
                  <View style={styles.performanceSection}>
                    <Text style={[styles.performanceTitle, dynamicStyles.performanceTitle]}>
                      {ad.category_performance.category_name} Performance
                    </Text>
                    <View style={styles.performanceRow}>
                      <View style={styles.performanceItem}>
                        <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Views</Text>
                        <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                          {formatNumber(ad.category_performance.views)}
                        </Text>
                      </View>
                      <View style={styles.performanceItem}>
                        <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Engagement</Text>
                        <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                          {ad.category_performance.engagement.toFixed(1)}%
                        </Text>
                      </View>
                      <View style={styles.performanceItem}>
                        <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>CTR</Text>
                        <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                          {ad.category_performance.click_through_rate.toFixed(1)}%
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 16,
  },
  planCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  planType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  planDetail: {
    fontSize: 14,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#4CAF50',
  },
  statusExpired: {
    backgroundColor: '#999',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  planDates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateText: {
    fontSize: 12,
    color: '#666',
  },
  adCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  adTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  analyticsRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  analyticsItem: {
    flex: 1,
  },
  analyticsLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  analyticsValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
  },
  performanceSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  performanceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  performanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  performanceItem: {
    flex: 1,
    alignItems: 'center',
  },
  performanceLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  performanceValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  emptyCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  addPlanButton: {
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
});

const getDynamicStyles = (isDark: boolean) => StyleSheet.create({
  container: {
    backgroundColor: isDark ? '#000' : '#fff',
  },
  header: {
    borderBottomColor: isDark ? '#333' : '#f0f0f0',
  },
  headerTitle: {
    color: isDark ? '#fff' : '#000',
  },
  sectionTitle: {
    color: isDark ? '#fff' : '#000',
  },
  planCard: {
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    borderColor: isDark ? '#333' : '#e0e0e0',
  },
  planType: {
    color: isDark ? '#fff' : '#000',
  },
  planDetail: {
    color: isDark ? '#999' : '#666',
  },
  dateText: {
    color: isDark ? '#999' : '#666',
  },
  adCard: {
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    borderColor: isDark ? '#333' : '#e0e0e0',
  },
  adTitle: {
    color: isDark ? '#fff' : '#000',
  },
  analyticsLabel: {
    color: isDark ? '#999' : '#666',
  },
  analyticsValue: {
    color: isDark ? '#fff' : '#000',
  },
  performanceTitle: {
    color: isDark ? '#fff' : '#000',
  },
  performanceLabel: {
    color: isDark ? '#999' : '#666',
  },
  performanceValue: {
    color: isDark ? '#fff' : '#000',
  },
  emptyCard: {
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    borderColor: isDark ? '#333' : '#e0e0e0',
  },
  emptyText: {
    color: isDark ? '#999' : '#666',
  },
  loadingText: {
    color: isDark ? '#999' : '#666',
  },
});

