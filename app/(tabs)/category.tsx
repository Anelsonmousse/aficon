import { useColorScheme } from '@/hooks/use-color-scheme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import { useFocusEffect, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildApiUrl, buildStorageUrl, convertGsUrlToHttps, fetchWithAuth } from '../../constants/api';

const { width } = Dimensions.get('window');
const cardWidth = (width - 24) / 2; // Two columns with padding
const cardHeight = cardWidth * 1.6; // Portrait: height is 1.6x width

interface Category {
  id: number;
  name: string;
  media: string;
  video_count: number;
  created_at: string;
  updated_at: string;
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

export default function CategoryScreen() {
  const isFocused = useIsFocused();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cachedVideos, setCachedVideos] = useState<Record<number, string>>({});
  const downloadingRef = useRef<Set<number>>(new Set());
  const previousVideoUrlsRef = useRef<Record<number, string>>({});

  // Check for access token on mount - navigate to login if missing
  useEffect(() => {
    const checkAccessToken = async () => {
      try {
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          // No access token - navigate to login with a small delay to avoid navigation conflicts
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[CATEGORY] Navigation error:', navError);
              // Fallback: try push instead
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[CATEGORY] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return;
        }
        // Token exists - proceed with fetching categories
        fetchCategories();
      } catch (error) {
        console.error('[CATEGORY] Error checking access token:', error);
      }
    };
    
    checkAccessToken();
  }, [router]);

  // Check for access token when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const checkAccessToken = async () => {
        try {
          const accessToken = await AsyncStorage.getItem('accessToken');
          if (!accessToken) {
            // No access token - navigate to login with a small delay to avoid navigation conflicts
            setTimeout(() => {
              try {
                router.replace('/auth/sign_in');
              } catch (navError) {
                console.error('[CATEGORY] Navigation error:', navError);
                // Fallback: try push instead
                try {
                  router.push('/auth/sign_in');
                } catch (pushError) {
                  console.error('[CATEGORY] Push navigation also failed:', pushError);
                }
              }
            }, 100);
            return;
          }
        } catch (error) {
          console.error('[CATEGORY] Error checking access token:', error);
        }
      };
      
      checkAccessToken();
    }, [router])
  );

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { backgroundColor: isDark ? '#000' : '#fff' },
    headerTitle: { color: isDark ? '#fff' : '#000' },
    loadingText: { color: isDark ? '#fff' : '#000' },
    errorText: { color: isDark ? '#fff' : '#000' },
    emptyText: { color: isDark ? '#999' : '#666' },
    categoryCard: { backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5' },
    categoryVideoPlaceholder: { backgroundColor: isDark ? '#1a1a1a' : '#e0e0e0' },
  };

  const fetchCategories = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Fetch categories from API
      const url = `${buildApiUrl('api/categories/')}?limit=20&offset=0`;
      const response = await fetchWithAuth(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      let data: CategoriesResponse;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('[CATEGORY] Error parsing categories JSON:', jsonError);
        setError('Unable to load categories. Please try again.');
        Alert.alert('Error', 'Unable to load categories. Please try again.');
        return;
      }

      if (response.ok) {
        const fetchedCategories = data.data || [];
        setCategories(fetchedCategories);
        
        // Check and download videos for each category
        fetchedCategories.forEach((category) => {
          checkAndDownloadVideo(category);
        });
      } else {
        const errorMsg = typeof data === 'string' ? data : (data as any).message || 'Failed to load categories';
        setError(errorMsg);
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setError('Unable to load categories. Please check your internet connection.');
      Alert.alert('Error', 'Unable to load categories. Please check your internet connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const checkAndDownloadVideo = async (category: Category) => {
    if (!category.media) return;

    const videoUrl = buildStorageUrl(category.media);
    const httpsUrl = convertGsUrlToHttps(videoUrl);
    
    // Check if this is the same video as before
    const previousUrl = previousVideoUrlsRef.current[category.id];
    if (previousUrl === httpsUrl) {
      // Same video, check if cached
      const fileName = `category_${category.id}.mp4`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      
      if (fileInfo.exists) {
        // Use cached video
        setCachedVideos(prev => ({ ...prev, [category.id]: fileUri }));
        return;
      }
    } else {
      // Different video, update the reference
      previousVideoUrlsRef.current[category.id] = httpsUrl;
      
      // Delete old cached video if it exists
      const oldFileName = `category_${category.id}.mp4`;
      const oldFileUri = `${FileSystem.cacheDirectory}${oldFileName}`;
      try {
        const oldFileInfo = await FileSystem.getInfoAsync(oldFileUri);
        if (oldFileInfo.exists) {
          await FileSystem.deleteAsync(oldFileUri, { idempotent: true });
        }
      } catch (error) {
        console.error('Error deleting old video:', error);
      }
    }

    // Check if already downloading
    if (downloadingRef.current.has(category.id)) {
      return;
    }

    // Check if video is already cached
    const fileName = `category_${category.id}.mp4`;
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    const fileInfo = await FileSystem.getInfoAsync(fileUri);
    
    if (fileInfo.exists) {
      // Video already cached, use it
      setCachedVideos(prev => ({ ...prev, [category.id]: fileUri }));
      return;
    }

    // Download video in the background
    downloadVideo(category, httpsUrl, fileUri);
  };

  const downloadVideo = async (category: Category, videoUrl: string, fileUri: string) => {
    if (!videoUrl || !videoUrl.startsWith('http')) {
      return;
    }

    downloadingRef.current.add(category.id);

    try {
      const downloadResumable = FileSystem.createDownloadResumable(
        videoUrl,
        fileUri,
        {}
      );

      const result = await downloadResumable.downloadAsync();
      
      if (result) {
        // Update cached videos state
        setCachedVideos(prev => ({ ...prev, [category.id]: result.uri }));
      }
    } catch (error) {
      console.error(`Error downloading video for category ${category.id}:`, error);
      // On error, continue using remote URL
    } finally {
      downloadingRef.current.delete(category.id);
    }
  };

  interface CategoryCardProps {
    item: Category;
    index: number;
    dynamicStyles: {
      categoryCard: { backgroundColor: string };
      categoryVideoPlaceholder: { backgroundColor: string };
    };
  }

  const CategoryCard = ({ item, index, dynamicStyles }: CategoryCardProps) => {
    // Use cached video if available, otherwise use remote URL
    const cachedVideo = cachedVideos[item.id];
    const remoteVideoUrl = buildStorageUrl(item.media);
    const videoUrl = cachedVideo || remoteVideoUrl;
    
    // Create player with current video URL (will be recreated when URL changes)
    const player = useVideoPlayer(videoUrl || '', (player) => {
      if (player) {
        player.loop = true;
        player.muted = true;
      }
    });

    useEffect(() => {
      if (!player || !videoUrl) return;
      
      try {
        if (isFocused && videoUrl) {
          player.play();
        } else {
          player.pause();
        }
      } catch (error) {
        // Player might be released, ignore
        console.error('[CATEGORY] Player error:', error);
      }
      
      return () => {
        // Cleanup: pause player when component unmounts or dependencies change
        try {
          if (player) {
            player.pause();
          }
        } catch (error) {
          // Player already released, ignore
        }
      };
    }, [isFocused, player, videoUrl]);

    return (
      <Pressable
        style={[
          styles.categoryCard,
          dynamicStyles.categoryCard,
          { marginRight: index % 2 === 0 ? 8 : 0 }
        ]}
        onPress={() => {
          try {
            router.push({
              pathname: '/category-videos',
              params: {
                categoryId: item.id.toString(),
                categoryName: item.name,
              },
            });
          } catch (navError) {
            console.error('[CATEGORY] Navigation error:', navError);
          }
        }}
      >
        {videoUrl && player ? (
          <VideoView
            key={videoUrl}
            player={player}
            style={styles.categoryVideo}
            contentFit="cover"
            nativeControls={false}
            allowsFullscreen={false}
            allowsPictureInPicture={false}
          />
        ) : (
          <View style={[styles.categoryVideoPlaceholder, dynamicStyles.categoryVideoPlaceholder]} />
        )}
        <View style={styles.categoryOverlay}>
          <View style={styles.gradientOverlay} />
          <View style={styles.headerRow}>
            <Text style={styles.categoryName}>{item.name}</Text>
          </View>
          <View style={styles.categoryStats}>
            <Text style={styles.categoryStatText}>{formatVideoCount(item.video_count)} videos</Text>
          </View>
        </View>
      </Pressable>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
        <View style={[styles.container, dynamicStyles.container]}>
          <View style={[styles.header, dynamicStyles.header]}>
            <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Categories</Text>
          </View>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#20D5EC" />
            <Text style={[styles.loadingText, dynamicStyles.loadingText]}>Loading categories...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (error && categories.length === 0) {
    return (
      <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
        <View style={[styles.container, dynamicStyles.container]}>
          <View style={[styles.header, dynamicStyles.header]}>
            <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Categories</Text>
          </View>
          <View style={styles.errorContainer}>
            <Text style={[styles.errorText, dynamicStyles.errorText]}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={fetchCategories}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
      <View style={[styles.container, dynamicStyles.container]}>
        <View style={[styles.header, dynamicStyles.header]}>
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Categories</Text>
        </View>

        <FlatList
          data={categories}
          renderItem={({ item, index }) => (
            <CategoryCard 
              item={item} 
              index={index}
              dynamicStyles={dynamicStyles}
            />
          )}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No categories available</Text>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  headerTitle: {
    fontSize: Platform.OS === 'android' ? 24 : 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  gridContent: {
    paddingHorizontal: 8,
    paddingBottom: 20,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  categoryCard: {
    width: cardWidth,
    height: cardHeight,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  categoryVideo: {
    width: '100%',
    height: '100%',
  },
  categoryOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: 16,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  categoryName: {
    fontSize: Platform.OS === 'android' ? 18 : 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    zIndex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 1,
  },
  categoryStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    zIndex: 1,
  },
  categoryStatText: {
    fontSize: Platform.OS === 'android' ? 9 : 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.9)',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  categoryVideoPlaceholder: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  errorText: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
    textAlign: 'center',
    marginBottom: 8,
  },
  retryButton: {
    backgroundColor: '#20D5EC',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: Platform.OS === 'android' ? 14 : 16,
  },
});
