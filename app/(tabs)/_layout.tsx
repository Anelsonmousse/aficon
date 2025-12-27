import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Tabs, usePathname, useRouter, useSegments } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useRefresh } from '@/contexts/RefreshContext';
import { useVideo } from '@/contexts/VideoContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

function CreateTabButton(props: any) {
  const router = useRouter();
  
  const handlePress = async () => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!accessToken) {
        // Redirect to login before navigating to create
        setTimeout(() => {
          try {
            router.replace('/auth/sign_in');
          } catch (navError) {
            console.error('[CREATE-TAB] Navigation error:', navError);
            try {
              router.push('/auth/sign_in');
            } catch (pushError) {
              console.error('[CREATE-TAB] Push navigation also failed:', pushError);
            }
          }
        }, 50);
        // Don't navigate to create
        return;
      }
      // User is authenticated, allow navigation
      router.push('/(tabs)/create');
    } catch (error) {
      console.error('[CREATE-TAB] Error checking auth:', error);
      // On error, redirect to login to be safe
      setTimeout(() => {
        try {
          router.replace('/auth/sign_in');
        } catch (navError) {
          try {
            router.push('/auth/sign_in');
          } catch (pushError) {
            console.error('[CREATE-TAB] Navigation failed:', pushError);
          }
        }
      }, 50);
    }
  };
  
  return (
    <Pressable
      {...props}
      style={[props.style, styles.plusButtonWrapper]}
      onPress={handlePress}
    />
  );
}

function CategoryTabButton(props: any) {
  const router = useRouter();
  
  const handlePress = async (e: any) => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!accessToken) {
        // Redirect to login before navigating to category
        setTimeout(() => {
          try {
            router.replace('/auth/sign_in');
          } catch (navError) {
            console.error('[CATEGORY-TAB] Navigation error:', navError);
            try {
              router.push('/auth/sign_in');
            } catch (pushError) {
              console.error('[CATEGORY-TAB] Push navigation also failed:', pushError);
            }
          }
        }, 50);
        // Don't call props.onPress to prevent navigation to category
        return;
      }
      // User is authenticated, allow navigation
      props.onPress?.(e);
    } catch (error) {
      console.error('[CATEGORY-TAB] Error checking auth:', error);
      // On error, redirect to login to be safe
      setTimeout(() => {
        try {
          router.replace('/auth/sign_in');
        } catch (navError) {
          try {
            router.push('/auth/sign_in');
          } catch (pushError) {
            console.error('[CATEGORY-TAB] Navigation failed:', pushError);
          }
        }
      }, 50);
    }
  };
  
  return (
    <HapticTab
      {...props}
      onPress={handlePress}
    />
  );
}

function HomeTabButton(props: any) {
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();
  const { setIsRefreshing } = useRefresh();
  const lastPathnameRef = useRef(pathname);
  
  // Update ref when pathname changes
  useEffect(() => {
    lastPathnameRef.current = pathname;
  }, [pathname]);
  
  const handlePress = (e: any) => {
    const currentPathname = pathname || lastPathnameRef.current;
    
    // Check if we're on the home/index page using multiple methods
    const currentPathnameStr = String(currentPathname);
    const isOnHomePage = 
      currentPathnameStr.includes('index') || 
      currentPathnameStr === '/(tabs)' ||
      currentPathnameStr === '/' ||
      (segments.length === 1 && segments[0] === '(tabs)') ||
      (segments.length === 2 && segments[0] === '(tabs)' && String(segments[1]) === 'index');
    
    console.log('HomeTabButton pressed - pathname:', currentPathname, 'segments:', segments, 'isOnHomePage:', isOnHomePage);
    
    if (isOnHomePage) {
      // If already on home page, trigger refresh and prevent navigation
      console.log('Already on home - triggering refresh');
      setIsRefreshing(true);
      // Don't call props.onPress to prevent navigation
      // Return early to prevent default navigation
      return;
    } else {
      // Navigate to home page normally
      console.log('Not on home - navigating to home');
      // Call the original onPress to allow navigation
      props.onPress?.(e);
    }
  };
  
  return (
    <HapticTab
      {...props}
      onPress={handlePress}
    />
  );
}

function ProfileTabButton(props: any) {
  const router = useRouter();
  
  const handlePress = async (e: any) => {
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      if (!accessToken) {
        // Redirect to login before navigating to profile
        setTimeout(() => {
          try {
            router.replace('/auth/sign_in');
          } catch (navError) {
            console.error('[PROFILE-TAB] Navigation error:', navError);
            try {
              router.push('/auth/sign_in');
            } catch (pushError) {
              console.error('[PROFILE-TAB] Push navigation also failed:', pushError);
            }
          }
        }, 50);
        // Don't call props.onPress to prevent navigation to profile
        return;
      }
      // User is authenticated, allow navigation
      props.onPress?.(e);
    } catch (error) {
      console.error('[PROFILE-TAB] Error checking auth:', error);
      // On error, redirect to login to be safe
      setTimeout(() => {
        try {
          router.replace('/auth/sign_in');
        } catch (navError) {
          try {
            router.push('/auth/sign_in');
          } catch (pushError) {
            console.error('[PROFILE-TAB] Navigation failed:', pushError);
          }
        }
      }, 50);
    }
  };
  
  return (
    <HapticTab
      {...props}
      onPress={handlePress}
    />
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const { isRefreshing } = useRefresh();
  const { currentVideoItem, setCurrentVideoItem, isCaptionExpanded, setIsCaptionExpanded } = useVideo();
  const pathname = usePathname();
  const segments = useSegments();
  const router = useRouter();
  // Check if we're on the home screen
  const pathnameStr = String(pathname);
  const isOnHomeScreen = pathnameStr.includes('index') || 
                         pathnameStr === '/(tabs)' ||
                         pathnameStr === '/' ||
      (segments.length === 1 && segments[0] === '(tabs)') ||
      (segments.length === 2 && segments[0] === '(tabs)' && String(segments[1]) === 'index');
  
  // Clear current video item when leaving home screen
  useEffect(() => {
    if (!isOnHomeScreen && currentVideoItem) {
      setCurrentVideoItem(null);
    }
  }, [isOnHomeScreen, currentVideoItem, setCurrentVideoItem]);

  const handleProfilePress = () => {
    if (currentVideoItem) {
      router.push({
        pathname: '/user-profile',
        params: { userId: currentVideoItem.userId, username: currentVideoItem.username }
      });
    }
  };

  const tabBarHeight = Platform.OS === 'ios' ? 60 + insets.bottom : 60 + insets.bottom;
  
  // Check if user is navigating to protected pages and redirect to login if not authenticated
  useEffect(() => {
    const checkAuth = async () => {
      const isOnProfilePage = pathnameStr.includes('profile') || 
                              (segments.length === 2 && segments[0] === '(tabs)' && String(segments[1]) === 'profile');
      const isOnCategoryPage = pathnameStr.includes('category') || 
                              (segments.length === 2 && segments[0] === '(tabs)' && String(segments[1]) === 'category');
      const isOnCreatePage = pathnameStr.includes('create') || 
                            (segments.length === 2 && segments[0] === '(tabs)' && String(segments[1]) === 'create');
      
      if (isOnProfilePage || isOnCategoryPage || isOnCreatePage) {
        try {
          const accessToken = await AsyncStorage.getItem('accessToken');
          if (!accessToken) {
            // Redirect to login immediately before protected page renders
            setTimeout(() => {
              try {
                router.replace('/auth/sign_in');
              } catch (navError) {
                console.error('[TAB-LAYOUT] Navigation error:', navError);
                try {
                  router.push('/auth/sign_in');
                } catch (pushError) {
                  console.error('[TAB-LAYOUT] Push navigation also failed:', pushError);
                }
              }
            }, 50);
          }
        } catch (error) {
          console.error('[TAB-LAYOUT] Error checking auth:', error);
        }
      }
    };
    
    checkAuth();
  }, [pathnameStr, segments, router]);

  // Debug logging
  useEffect(() => {
    console.log('TabLayout - isOnHomeScreen:', isOnHomeScreen, 'currentVideoItem:', currentVideoItem ? 'exists' : 'null', 'pathname:', pathnameStr);
  }, [isOnHomeScreen, currentVideoItem, pathnameStr]);

  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#fff',
        tabBarInactiveTintColor: '#666',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          backgroundColor: '#000',
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 60 + insets.bottom : 60 + insets.bottom,
          paddingBottom: Platform.OS === 'ios' ? 25 + insets.bottom : 8 + insets.bottom,
          paddingTop: 8,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            isRefreshing ? (
              <ActivityIndicator size="small" color={color} />
            ) : (
              <IconSymbol size={24} name="house.fill" color={color} />
            )
          ),
          tabBarButton: HomeTabButton,
        }}
      />
      <Tabs.Screen
        name="category"
        options={{
          title: 'Category',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="square.grid.2x2.fill" color={color} />,
          tabBarButton: CategoryTabButton,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: '',
          tabBarIcon: () => {
            // Use simple View with backgroundColor as fallback for LinearGradient
            return (
              <View style={styles.plusButtonContainer}>
                <View style={[styles.glowContainer, { backgroundColor: '#20D5EC', opacity: 0.6 }]} />
                <View style={styles.plusButton}>
                  <Ionicons name="add" size={Platform.OS === 'ios' ? 24 : 20} color="#fff" />
                </View>
              </View>
            );
          },
          tabBarButton: CreateTabButton,
          tabBarStyle: { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        options={{
          title: 'LeaderBoard',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="trophy.fill" color={color} />,
        }}
      />
        <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="person.fill" color={color} />,
          tabBarButton: ProfileTabButton,
        }}
      />
    </Tabs>
    
    {/* Bottom Content Overlay - Only show on home screen */}
    {isOnHomeScreen && currentVideoItem && (
      <View style={[styles.bottomContentOverlay, { bottom: tabBarHeight }]} pointerEvents="box-none">
        <View style={styles.userInfo}>
          {/* Country flag above username */}
          {currentVideoItem.countryFlag && (
            <View style={styles.flagContainer}>
              <Text 
                style={styles.flagEmoji}
                allowFontScaling={false}
                adjustsFontSizeToFit={false}
              >
                {currentVideoItem.countryFlag}
              </Text>
            </View>
          )}
          <Pressable onPress={handleProfilePress}>
            <Text style={styles.username}>{currentVideoItem.username}</Text>
          </Pressable>
          <View style={styles.captionContainer}>
            {!isCaptionExpanded ? (
              <View style={styles.captionRow}>
                <Text 
                  style={styles.caption}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {currentVideoItem.caption}
                </Text>
                {currentVideoItem.caption.length > 50 && (
                  <Pressable onPress={() => setIsCaptionExpanded(true)} pointerEvents="auto">
                    <Text style={styles.seeMoreText}> see more</Text>
                  </Pressable>
                )}
              </View>
            ) : (
              <View>
                <Text style={styles.caption}>
                  {currentVideoItem.caption}
                </Text>
                <Pressable onPress={() => setIsCaptionExpanded(false)} pointerEvents="auto">
                  <Text style={styles.seeMoreText}>see less</Text>
                </Pressable>
              </View>
            )}
          </View>
          {currentVideoItem.categoryName && (
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryText}>{currentVideoItem.categoryName}</Text>
            </View>
          )}
        </View>
      </View>
    )}
    
    {/* Right Sidebar removed to prevent infinite loops */}
    </View>
  );
}

const styles = StyleSheet.create({
  plusButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: Platform.OS === 'ios' ? 50 : 45,
    height: Platform.OS === 'ios' ? 50 : 45,
    marginTop: Platform.OS === 'ios' ? 8 : 6,
  },
  glowContainer: {
    position: 'absolute',
    width: Platform.OS === 'ios' ? 50 : 45,
    height: Platform.OS === 'ios' ? 50 : 45,
    borderRadius: Platform.OS === 'ios' ? 25 : 22.5,
    alignItems: 'center',
    justifyContent: 'center',
    top: 0,
    left: 0,
    zIndex: 0,
  },
  glowGradient: {
    width: '100%',
    height: '100%',
    borderRadius: Platform.OS === 'ios' ? 25 : 22.5,
    opacity: 0.6,
  },
  plusButton: {
    width: Platform.OS === 'ios' ? 44 : 40,
    height: Platform.OS === 'ios' ? 44 : 40,
    borderRadius: Platform.OS === 'ios' ? 22 : 20,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#20D5EC',
    zIndex: 1,
    position: 'relative',
  },
  plusButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomContentOverlay: {
    position: 'absolute',
    left: 12,
    right: 80,
    zIndex: 9999,
    paddingBottom: Platform.OS === 'android' ? 20 : 0,
  },
  userInfo: {
    marginBottom: 0,
  },
  flagContainer: {
    width: Platform.OS === 'android' ? 32 : 28,
    height: Platform.OS === 'android' ? 32 : 28,
    borderRadius: Platform.OS === 'android' ? 16 : 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Platform.OS === 'android' ? 8 : 6,
  },
  flagEmoji: {
    fontSize: Platform.OS === 'android' ? 18 : 14,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  username: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 14 : 16,
    fontWeight: 'bold',
    marginBottom: Platform.OS === 'android' ? 4 : 6,
  },
  captionContainer: {
    marginBottom: Platform.OS === 'android' ? 4 : 6,
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  caption: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 12 : 14,
    lineHeight: Platform.OS === 'android' ? 16 : 18,
    flexShrink: 1,
  },
  seeMoreText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 12 : 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  categoryInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  categoryText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 11 : 12,
    fontWeight: '600',
  },
  rightSidebarOverlay: {
    position: 'absolute',
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  profileContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    backgroundColor: '#20D5EC',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    bottom: -4,
    alignSelf: 'center',
  },
  actionButtons: {
    alignItems: 'center',
  },
  actionButton: {
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
  },
  actionCount: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 10 : 12,
    marginTop: Platform.OS === 'android' ? 2 : 4,
    fontWeight: '600',
  },
  voteText: {
    color: '#fff',
    fontSize: Platform.OS === 'android' ? 16 : 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  voteTextActive: {
    color: '#20D5EC',
  },
  musicButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    top: Platform.OS === 'android' ? -20 : 0
  },
  musicDisc: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#fff',
  },
});