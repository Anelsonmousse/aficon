import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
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

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();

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
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="house.fill" color={color} />,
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
                <Ionicons name="add" size={Platform.OS === 'ios' ? 34 : 26} color="#fff" />
              </View>
            </View>
          ),
          tabBarButton: CreateTabButton,
          tabBarStyle: { position: 'absolute', display: 'none' },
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
  },
  glowContainer: {
    position: 'absolute',
    width: Platform.OS === 'ios' ? 70 : 60,
    height: Platform.OS === 'ios' ? 70 : 60,
    borderRadius: Platform.OS === 'ios' ? 35 : 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowGradient: {
    width: '100%',
    height: '100%',
    borderRadius: Platform.OS === 'ios' ? 35 : 30,
    opacity: 0.6,
  },
  plusButton: {
    width: Platform.OS === 'ios' ? 60 : 50,
    height: Platform.OS === 'ios' ? 60 : 50,
    borderRadius: Platform.OS === 'ios' ? 30 : 25,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#20D5EC',
  },
  plusButtonWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});