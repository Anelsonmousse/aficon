import { useIsFocused } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEffect } from 'react';
import { Dimensions, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');
const cardWidth = (width - 24) / 2; // Two columns with padding
const cardHeight = cardWidth * 1.6; // Portrait: height is 1.6x width

const categories = [
  {
    id: 'dance',
    name: 'Dance',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    creators: '245K',
    videos: '12.4M',
  },
  {
    id: 'comedy',
    name: 'Comedy',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    creators: '189K',
    videos: '8.9M',
  },
  {
    id: 'music',
    name: 'Music',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    creators: '312K',
    videos: '15.2M',
  },
  {
    id: 'fitness',
    name: 'Fitness',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    creators: '156K',
    videos: '6.7M',
  },
  {
    id: 'food',
    name: 'Food',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    creators: '278K',
    videos: '11.3M',
  },
  {
    id: 'fashion',
    name: 'Fashion',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    creators: '198K',
    videos: '9.1M',
  },
  {
    id: 'travel',
    name: 'Travel',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    creators: '167K',
    videos: '7.4M',
  },
  {
    id: 'gaming',
    name: 'Gaming',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    creators: '423K',
    videos: '18.6M',
  },
  {
    id: 'beauty',
    name: 'Beauty',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    creators: '234K',
    videos: '10.8M',
  },
  {
    id: 'sports',
    name: 'Sports',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    creators: '145K',
    videos: '5.9M',
  },
  {
    id: 'education',
    name: 'Education',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    creators: '112K',
    videos: '4.2M',
  },
  {
    id: 'pets',
    name: 'Pets',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    creators: '201K',
    videos: '8.5M',
  },
];

export default function CategoryScreen() {
  const isFocused = useIsFocused();
  const router = useRouter();

  interface CategoryCardProps {
    item: typeof categories[0];
    index: number;
  }

  const CategoryCard = ({ item, index }: CategoryCardProps) => {
    const player = useVideoPlayer(item.videoUrl, (player) => {
      player.loop = true;
      player.muted = true;
    });

    useEffect(() => {
      if (isFocused) {
        player.play();
      } else {
        player.pause();
      }
    }, [isFocused, player]);

    return (
      <Pressable
        style={[
          styles.categoryCard,
          { marginRight: index % 2 === 0 ? 8 : 0 }
        ]}
        onPress={() => {
          // Navigate to category videos page
          // TODO: Create category detail page
          console.log('Navigate to category:', item.id, item.name);
        }}
      >
        <VideoView
          player={player}
          style={styles.categoryVideo}
          contentFit="cover"
          nativeControls={false}
          allowsFullscreen={false}
          allowsPictureInPicture={false}
        />
        <View style={styles.categoryOverlay}>
          <View style={styles.gradientOverlay} />
          <View style={styles.headerRow}>
            <Text style={styles.categoryName}>{item.name}</Text>
          </View>
          <View style={styles.categoryStats}>
            <Text style={styles.categoryStatText}>{item.creators} creators</Text>
            <Text style={styles.categoryStatText}>• {item.videos} videos</Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Categories</Text>
        </View>

        <FlatList
          data={categories}
          renderItem={({ item, index }) => (
            <CategoryCard 
              item={item} 
              index={index}
            />
          )}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
        />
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
    backgroundColor: '#000',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    backgroundColor: '#000',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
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
    backgroundColor: '#1a1a1a',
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
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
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
    gap: 6,
    zIndex: 1,
  },
  categoryStatText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.9)',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
