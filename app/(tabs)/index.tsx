import { View, StyleSheet, Pressable, Text, Dimensions, FlatList, Image } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome, MaterialIcons, Feather } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';




const { width, height } = Dimensions.get('window');

const videoData = [
  {
    id: '1',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    username: '@creative_user',
    caption: 'Amazing nature footage! 🌿✨ #nature #beautiful',
    likes: '125.4K',
    comments: '2.1K',
    saves: '15.7K',
    music: 'Original Sound - creative_user',
  },
  {
    id: '2',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    username: '@tech_lover',
    caption: 'Check out this cool animation! 🎬 #animation #art',
    likes: '89.7K',
    comments: '1.5K',
    saves: '8.9K',
    music: 'Trending Sound - tech_lover',
  },
  {
    id: '3',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    username: '@dance_queen',
    caption: 'New dance routine! 💃 #dance #choreography',
    likes: '256.8K',
    comments: '4.3K',
    saves: '32.1K',
    music: 'Popular Song - dance_queen',
  },
  {
    id: '4',
    videoUrl: 'http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    username: '@travel_diaries',
    caption: 'Beautiful landscapes from my trip! 🌄 #travel #wanderlust',
    likes: '187.3K',
    comments: '3.2K',
    saves: '21.5K',
    music: 'Travel Vibe - travel_diaries',
  },
];

export default function HomeScreen() {
 const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const flatListRef = useRef(null);
  const isFocused = useIsFocused();

  const VideoItem = ({ item, index }) => {
    const player = useVideoPlayer(item.videoUrl, (player) => {
      player.loop = true;
      // if (index === currentVideoIndex) {
      //   player.play();
      // } else {
      //   player.pause();
      // }
    });
  useEffect(() => {
      if (!isFocused || index !== currentVideoIndex) {
        player.pause();
      } else {
        player.play();
      }
    }, [isFocused, currentVideoIndex, index]);
    return (
      <View style={styles.videoContainer}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          nativeControls={false}
          allowsFullscreen
          allowsPictureInPicture
        />

        <View style={styles.overlay}>
          <View style={styles.topNav}>
            <Pressable style={styles.followingButton}>
              <Text style={[styles.navText, styles.activeNav]}>Following</Text>
              <View style={styles.activeIndicator} />
            </Pressable>
            <Pressable style={styles.forYouButton}>
              <Text style={styles.navText}>For You</Text>
            </Pressable>
          </View>

          <View style={styles.rightSidebar}>
            <View style={styles.profileContainer}>
              <View style={styles.profileImage}>
                <Image source={require('../../assets/images/User.png')} width={24} />
              </View>
              <View style={styles.followButton}>
                <Ionicons name="add" size={16} color="#fff" />
              </View>
            </View>

            <View style={styles.actionButtons}>
              <Pressable style={styles.actionButton}>
                <Ionicons name="heart" size={32} color="#fff" />
                <Text style={styles.actionCount}>{item.likes}</Text>
              </Pressable>

              <Pressable style={styles.actionButton}>
                <Ionicons name="chatbubble" size={28} color="#fff" />
                <Text style={styles.actionCount}>{item.comments}</Text>
              </Pressable>

              <Pressable style={styles.actionButton}>
                <FontAwesome name="bookmark" size={28} color="#fff" />
                <Text style={styles.actionCount}>{item.saves}</Text>
              </Pressable>

              <Pressable style={styles.actionButton}>
                <Feather name="share" size={28} color="#fff" />
                <Text style={styles.actionCount}>Share</Text>
              </Pressable>

              <Pressable style={styles.musicButton}>
                <View style={styles.musicDisc} />
              </Pressable>
            </View>
          </View>

          <View style={styles.bottomContent}>
            <View style={styles.userInfo}>
              <Text style={styles.username}>{item.username}</Text>
              <Text style={styles.caption}>{item.caption}</Text>
              <View style={styles.musicInfo}>
                <MaterialIcons name="music-note" size={14} color="#fff" />
                <Text style={styles.musicText}>{item.music}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
   if (viewableItems.length > 0 && isFocused) {
      setCurrentVideoIndex(viewableItems[0].index);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50
  }).current;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <FlatList
          ref={flatListRef}
          data={videoData}
          renderItem={({ item, index }) => <VideoItem item={item} index={index} />}
          keyExtractor={item => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{
            itemVisiblePercentThreshold: 50
          }}
          snapToInterval={height}
          snapToAlignment="start"
          decelerationRate="fast"
        />

        {/* <View style={styles.bottomNav}>
          <Pressable style={styles.navItem}>
            <Ionicons name="home" size={28} color="#fff" />
          </Pressable>
          <Pressable style={styles.navItem}>
            <Ionicons name="search" size={28} color="#fff" />
          </Pressable>
          <Pressable style={styles.navItem}>
            <View style={styles.plusButton}>
              <Ionicons name="add" size={28} color="#000" />
            </View>
          </Pressable>
          <Pressable style={styles.navItem}>
            <Ionicons name="chatbubble" size={28} color="#fff" />
          </Pressable>
          <Pressable style={styles.navItem}>
            <Ionicons name="person" size={28} color="#fff" />
          </Pressable>
        </View> */}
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
  videoContainer: {
    width: width,
    height: height,
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  topNav: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  followingButton: {
    marginRight: 30,
    alignItems: 'center',
  },
  forYouButton: {
    alignItems: 'center',
  },
  navText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 16,
    fontWeight: '600',
  },
  activeNav: {
    color: '#fff',
    fontWeight: 'bold',
  },
  activeIndicator: {
    width: 30,
    height: 4,
    backgroundColor: '#fff',
    borderRadius: 2,
    marginTop: 4,
  },
  rightSidebar: {
    position: 'absolute',
    right: 12,
    bottom: 120,
    alignItems: 'center',
    zIndex: 10,
  },
  profileContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    marginBottom: 8,
  },
  followButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ff0050',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButtons: {
    alignItems: 'center',
  },
  actionButton: {
    alignItems: 'center',
    marginBottom: 20,
  },
  actionCount: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
  musicButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  musicDisc: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#fff',
  },
  bottomContent: {
    position: 'absolute',
    left: 12,
    bottom: 120,
    right: 80,
    zIndex: 10,
  },
  userInfo: {
    marginBottom: 16,
  },
  username: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  caption: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 18,
  },
  musicInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  musicText: {
    color: '#fff',
    fontSize: 13,
    marginLeft: 4,
    fontWeight: '500',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#000',
    paddingVertical: 12,
    borderTopWidth: 0.2,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    zIndex: 10,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
});