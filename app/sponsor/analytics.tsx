import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

interface AdVideo {
  id: number;
  video_url: string;
  title: string;
  total_views: number;
  general_performance: {
    views: number;
    engagement: number;
    click_through_rate: number;
    impressions: number;
  };
  post_feed_performance: {
    views: number;
    engagement: number;
    click_through_rate: number;
    impressions: number;
  };
  category_performance?: {
    category_id: number;
    category_name: string;
    views: number;
    engagement: number;
    click_through_rate: number;
    impressions: number;
  };
}

interface OverallAnalytics {
  total_ads: number;
  total_views: number;
  total_engagement: number;
  average_ctr: number;
  total_impressions: number;
}

export default function SponsorAnalytics() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  
  const [adVideos, setAdVideos] = useState<AdVideo[]>([]);
  const [overallAnalytics, setOverallAnalytics] = useState<OverallAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAd, setSelectedAd] = useState<number | null>(null);

  const dynamicStyles = getDynamicStyles(isDark);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setIsLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.replace('/auth/sign_in');
        return;
      }

      // Fetch detailed analytics
      const response = await fetchWithAuth(buildApiUrl('/sponsor/ads/analytics/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAdVideos(data.data || []);
        
        // Calculate overall analytics
        if (data.data && data.data.length > 0) {
          const total = data.data.reduce((acc: any, ad: AdVideo) => ({
            total_ads: acc.total_ads + 1,
            total_views: acc.total_views + ad.total_views,
            total_engagement: acc.total_engagement + ad.general_performance.engagement,
            total_impressions: acc.total_impressions + ad.general_performance.impressions,
            total_ctr: acc.total_ctr + ad.general_performance.click_through_rate,
          }), {
            total_ads: 0,
            total_views: 0,
            total_engagement: 0,
            total_impressions: 0,
            total_ctr: 0,
          });

          setOverallAnalytics({
            total_ads: total.total_ads,
            total_views: total.total_views,
            total_engagement: total.total_engagement / total.total_ads,
            average_ctr: total.total_ctr / total.total_ads,
            total_impressions: total.total_impressions,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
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

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
          <Text style={[styles.loadingText, dynamicStyles.loadingText]}>Loading analytics...</Text>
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
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Analytics</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Overall Analytics Summary */}
        {overallAnalytics && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Overall Performance</Text>
            <View style={[styles.summaryCard, dynamicStyles.summaryCard]}>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, dynamicStyles.summaryLabel]}>Total Ads</Text>
                  <Text style={[styles.summaryValue, dynamicStyles.summaryValue]}>
                    {overallAnalytics.total_ads}
                  </Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, dynamicStyles.summaryLabel]}>Total Views</Text>
                  <Text style={[styles.summaryValue, dynamicStyles.summaryValue]}>
                    {formatNumber(overallAnalytics.total_views)}
                  </Text>
                </View>
              </View>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, dynamicStyles.summaryLabel]}>Total Impressions</Text>
                  <Text style={[styles.summaryValue, dynamicStyles.summaryValue]}>
                    {formatNumber(overallAnalytics.total_impressions)}
                  </Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, dynamicStyles.summaryLabel]}>Avg. Engagement</Text>
                  <Text style={[styles.summaryValue, dynamicStyles.summaryValue]}>
                    {overallAnalytics.total_engagement.toFixed(1)}%
                  </Text>
                </View>
              </View>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryLabel, dynamicStyles.summaryLabel]}>Avg. CTR</Text>
                  <Text style={[styles.summaryValue, dynamicStyles.summaryValue]}>
                    {overallAnalytics.average_ctr.toFixed(1)}%
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Individual Ad Performance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Ad Performance</Text>
          {adVideos.length === 0 ? (
            <View style={[styles.emptyCard, dynamicStyles.emptyCard]}>
              <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No ad videos yet</Text>
            </View>
          ) : (
            adVideos.map((ad) => (
              <TouchableOpacity
                key={ad.id}
                style={[styles.adCard, dynamicStyles.adCard]}
                onPress={() => setSelectedAd(selectedAd === ad.id ? null : ad.id)}
              >
                <View style={styles.adHeader}>
                  <Text style={[styles.adTitle, dynamicStyles.adTitle]} numberOfLines={1}>
                    {ad.title}
                  </Text>
                  <MaterialIcons 
                    name={selectedAd === ad.id ? "expand-less" : "expand-more"} 
                    size={24} 
                    color={isDark ? '#fff' : '#000'} 
                  />
                </View>
                
                <View style={styles.analyticsRow}>
                  <View style={styles.analyticsItem}>
                    <Text style={[styles.analyticsLabel, dynamicStyles.analyticsLabel]}>Total Views</Text>
                    <Text style={[styles.analyticsValue, dynamicStyles.analyticsValue]}>
                      {formatNumber(ad.total_views)}
                    </Text>
                  </View>
                </View>

                {selectedAd === ad.id && (
                  <View style={styles.detailedAnalytics}>
                    {/* General Performance */}
                    <View style={styles.performanceSection}>
                      <Text style={[styles.performanceTitle, dynamicStyles.performanceTitle]}>
                        General Performance
                      </Text>
                      <View style={styles.performanceGrid}>
                        <View style={styles.performanceItem}>
                          <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Views</Text>
                          <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                            {formatNumber(ad.general_performance.views)}
                          </Text>
                        </View>
                        <View style={styles.performanceItem}>
                          <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Impressions</Text>
                          <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                            {formatNumber(ad.general_performance.impressions)}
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
                      <Text style={[styles.performanceTitle, dynamicStyles.performanceTitle]}>
                        Post Feed Performance
                      </Text>
                      <View style={styles.performanceGrid}>
                        <View style={styles.performanceItem}>
                          <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Views</Text>
                          <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                            {formatNumber(ad.post_feed_performance.views)}
                          </Text>
                        </View>
                        <View style={styles.performanceItem}>
                          <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Impressions</Text>
                          <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                            {formatNumber(ad.post_feed_performance.impressions)}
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
                        <View style={styles.performanceGrid}>
                          <View style={styles.performanceItem}>
                            <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Views</Text>
                            <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                              {formatNumber(ad.category_performance.views)}
                            </Text>
                          </View>
                          <View style={styles.performanceItem}>
                            <Text style={[styles.performanceLabel, dynamicStyles.performanceLabel]}>Impressions</Text>
                            <Text style={[styles.performanceValue, dynamicStyles.performanceValue]}>
                              {formatNumber(ad.category_performance.impressions)}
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
                )}
              </TouchableOpacity>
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
  summaryCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  adCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  adHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  adTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
    marginRight: 8,
  },
  analyticsRow: {
    flexDirection: 'row',
    marginBottom: 12,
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
  detailedAnalytics: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  performanceSection: {
    marginBottom: 20,
  },
  performanceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  performanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  performanceItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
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
  summaryCard: {
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    borderColor: isDark ? '#333' : '#e0e0e0',
  },
  summaryLabel: {
    color: isDark ? '#999' : '#666',
  },
  summaryValue: {
    color: isDark ? '#fff' : '#000',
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
  performanceItem: {
    backgroundColor: isDark ? '#000' : '#fff',
    borderColor: isDark ? '#333' : '#e0e0e0',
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


