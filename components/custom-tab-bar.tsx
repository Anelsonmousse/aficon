import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/components/ui/icon-symbol';

export function CustomTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const tabs = [
    { name: 'Home', route: '/(tabs)/index', icon: 'house.fill' },
    { name: 'Category', route: '/(tabs)/category', icon: 'square.grid.2x2.fill' },
    { name: 'Create', route: '/(tabs)/create', icon: 'add', isPlus: true },
    { name: 'LeaderBoard', route: '/(tabs)/leaderboard', icon: 'trophy.fill' },
    { name: 'Profile', route: '/(tabs)/profile', icon: 'person.fill' },
  ];

  const handleTabPress = (route: string, isPlus?: boolean) => {
    if (isPlus) {
      router.push('/(tabs)/create');
    } else {
      router.push(route as any);
    }
  };

  return (
    <View style={[styles.tabBar, { 
      height: Platform.OS === 'ios' ? 85 + insets.bottom : 60 + insets.bottom,
      paddingBottom: Platform.OS === 'ios' ? 25 + insets.bottom : 8 + insets.bottom,
    }]}>
      {tabs.map((tab) => {
        const isActive = pathname === tab.route;
        
        if (tab.isPlus) {
          return (
            <Pressable
              key={tab.name}
              style={styles.tabButton}
              onPress={() => handleTabPress(tab.route, true)}
            >
              <View style={styles.plusButtonContainer}>
                <View style={styles.plusButton}>
                  <Ionicons name="add" size={26} color="#000" />
                </View>
              </View>
            </Pressable>
          );
        }

        return (
          <Pressable
            key={tab.name}
            style={styles.tabButton}
            onPress={() => handleTabPress(tab.route)}
          >
            <IconSymbol 
              size={24} 
              name={tab.icon} 
              color={isActive ? '#fff' : '#666'} 
            />
            <View style={[styles.tabLabel, isActive && styles.activeTabLabel]}>
              {/* Tab labels can be added here if needed */}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    borderTopWidth: 0,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tabLabel: {
    marginTop: 4,
  },
  activeTabLabel: {
    // Active state styling
  },
  plusButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Platform.OS === 'ios' ? 20 : 0,
  },
});

