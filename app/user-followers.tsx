import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, Pressable, SafeAreaView, Platform, FlatList, Image, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { buildApiUrl, buildStorageUrl, fetchWithAuth } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Follower {
  id: number;
  email: string;
  user_name: string;
  first_name: string;
  last_name: string;
  gender: string;
  country: string;
  phone: string | null;
  profile_picture: string | null;
  dob: string | null;
  bio: string | null;
  website: string | null;
  device_token: string | null;
  address: string | null;
  uuid: string;
  user_id: number;
  is_active: boolean;
  followers: number;
  following: number;
  videos: number;
  likes: number;
  followed: boolean;
}

interface FollowersResponse {
  data: Follower[];
  total_count: number;
}

export default function UserFollowersScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const userId = params.userId as string;
  const username = params.username as string;
  
  const [followers, setFollowers] = useState<Follower[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [followingStates, setFollowingStates] = useState<{ [key: number]: boolean }>({});
  const limit = 20;

  const fetchFollowers = async (currentOffset: number = 0, append: boolean = false) => {
    if (!userId) return;
    
    try {
      if (!append) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const token = await AsyncStorage.getItem('accessToken');
      
      const url = `${buildApiUrl(`api/followers/${userId}/followers`)}?limit=${limit}&offset=${currentOffset}`;
      
      const response = token
        ? await fetchWithAuth(url, {
            method: 'GET',
            headers: {
              'accept': 'application/json',
            },
          })
        : await fetch(url, {
            method: 'GET',
            headers: {
              'accept': 'application/json',
            },
          });

      if (response.ok) {
        const data: FollowersResponse = await response.json();
        
        // Ensure data.data exists and is an array
        const followersData = data?.data || [];
        
        if (append) {
          setFollowers(prev => [...prev, ...followersData]);
          // Initialize following states from API response
          const newStates: { [key: number]: boolean } = {};
          followersData.forEach(follower => {
            newStates[follower.user_id] = follower.followed || false;
          });
          setFollowingStates(prev => ({ ...prev, ...newStates }));
        } else {
          setFollowers(followersData);
          // Initialize following states from API response
          const initialStates: { [key: number]: boolean } = {};
          followersData.forEach(follower => {
            initialStates[follower.user_id] = follower.followed || false;
          });
          setFollowingStates(initialStates);
        }

        setOffset(currentOffset + followersData.length);
        setHasMore(followersData.length === limit);
      }
    } catch (error) {
      console.error('Error fetching user followers:', error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchFollowers(0, false);
    }
  }, [userId]);

  const loadMore = () => {
    if (hasMore && !isLoadingMore && !isLoading) {
      fetchFollowers(offset, true);
    }
  };

  const handleUserPress = (follower: Follower) => {
    router.push({
      pathname: '/user-profile',
      params: { userId: follower.user_id.toString(), username: follower.user_name }
    });
  };

  const handleFollow = async (follower: Follower, e: any) => {
    e.stopPropagation(); // Prevent navigation when clicking follow button
    
    const isFollowing = followingStates[follower.user_id] || false;
    const newFollowingState = !isFollowing;
    
    // Optimistically update UI
    setFollowingStates(prev => ({
      ...prev,
      [follower.user_id]: newFollowingState
    }));

    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        // Revert on error
        setFollowingStates(prev => ({
          ...prev,
          [follower.user_id]: isFollowing
        }));
        return;
      }

      if (newFollowingState) {
        // Follow user
        const url = `${buildApiUrl('api/followers/')}?user_id=${follower.user_id}`;
        const response = await fetchWithAuth(url, {
          method: 'POST',
          headers: {
            'accept': 'application/json',
          },
        });

        if (!response.ok) {
          // Revert on error
          setFollowingStates(prev => ({
            ...prev,
            [follower.user_id]: isFollowing
          }));
        }
      } else {
        // Unfollow user
        const url = buildApiUrl(`api/followers/${follower.user_id}`);
        const response = await fetchWithAuth(url, {
          method: 'DELETE',
          headers: {
            'accept': 'application/json',
          },
        });

        if (!response.ok) {
          // Revert on error
          setFollowingStates(prev => ({
            ...prev,
            [follower.user_id]: isFollowing
          }));
        }
      }
    } catch (error) {
      console.error('Error following/unfollowing user:', error);
      // Revert on error
      setFollowingStates(prev => ({
        ...prev,
        [follower.user_id]: isFollowing
      }));
    }
  };

  const renderFollower = ({ item }: { item: Follower }) => {
    const displayName = item.first_name && item.last_name 
      ? `${item.first_name} ${item.last_name}`.trim()
      : item.first_name || item.last_name || item.user_name;
    
    const profilePictureUrl = item.profile_picture 
      ? buildStorageUrl(item.profile_picture)
      : undefined;

    return (
      <Pressable 
        style={styles.followerItem}
        onPress={() => handleUserPress(item)}
      >
        <Image 
          source={profilePictureUrl 
            ? { uri: profilePictureUrl }
            : require('../assets/images/user.png')
          }
          style={styles.followerAvatar}
        />
        <View style={styles.followerInfo}>
          <Text style={styles.followerUsername}>@{item.user_name}</Text>
          <Text style={styles.followerName}>{displayName}</Text>
          {item.bio && (
            <Text style={styles.followerBio} numberOfLines={1}>
              {item.bio}
            </Text>
          )}
        </View>
        <Pressable
          style={[
            styles.followButton,
            followingStates[item.user_id] && styles.followingButton
          ]}
          onPress={(e) => handleFollow(item, e)}
        >
          <Text style={[
            styles.followButtonText,
            followingStates[item.user_id] && styles.followingButtonText
          ]}>
            {followingStates[item.user_id] ? 'Following' : 'Follow'}
          </Text>
        </Pressable>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable 
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>{username ? `@${username}` : 'Followers'}</Text>
          <Text style={styles.headerSubtitle}>Followers</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>
      
      {isLoading && followers.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
        </View>
      ) : followers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="people-outline" size={64} color="#666" />
          <Text style={styles.emptyText}>No followers yet</Text>
        </View>
      ) : (
        <FlatList
          data={followers}
          renderItem={renderFollower}
          keyExtractor={(item) => item.id.toString()}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={() => {
            if (isLoadingMore) {
              return (
                <View style={styles.footerLoading}>
                  <ActivityIndicator size="small" color="#20D5EC" />
                </View>
              );
            }
            return null;
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 16,
  },
  headerTitleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#999',
    fontSize: 12,
    marginTop: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
    marginTop: 12,
  },
  followerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  followerAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 12,
  },
  followerInfo: {
    flex: 1,
  },
  followerUsername: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  followerName: {
    color: '#999',
    fontSize: 13,
    marginBottom: 2,
  },
  followerBio: {
    color: '#999',
    fontSize: 12,
    marginTop: 2,
  },
  followButton: {
    backgroundColor: '#20D5EC',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followingButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  followButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  followingButtonText: {
    color: '#fff',
  },
  footerLoading: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});

