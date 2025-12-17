import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs, usePathname, useRouter, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useRefresh } from '@/contexts/RefreshContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

function CreateTabButton(props: any) {
  const router = useRouter();
  return (
    <Pressable
      {...props}
      style={[props.style, styles.plusButtonWrapper]}
      onPress={() => {
        router.push('/(tabs)/create');
      }}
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
    const isOnHomePage = 
      currentPathname === '/(tabs)/index' || 
      currentPathname === '/(tabs)' ||
      currentPathname === '/' ||
      currentPathname?.includes('/(tabs)/index') ||
      currentPathname?.endsWith('/index') ||
      (segments.length === 1 && segments[0] === '(tabs)') ||
      (segments.length === 2 && segments[0] === '(tabs)' && segments[1] === 'index') ||
      (segments.length === 0) ||
      (segments.length === 1 && segments[0] === 'index');
    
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

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const { isRefreshing } = useRefresh();

  return (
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
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: '',
          tabBarIcon: () => (
            <View style={styles.plusButtonContainer}>
              <View style={styles.glowContainer}>
                <LinearGradient
                  colors={['#20D5EC', '#20D5EC']}
                  style={styles.glowGradient}
                />
              </View>
              <View style={styles.plusButton}>
                <Ionicons name="add" size={Platform.OS === 'ios' ? 24 : 20} color="#fff" />
              </View>
            </View>
          ),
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
        }}
      />
    </Tabs>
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
});