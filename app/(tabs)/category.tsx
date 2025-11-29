import { View, StyleSheet, Pressable, Text, Dimensions, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';

const { width } = Dimensions.get('window');

const categories = [
  {
    id: 'dance',
    name: 'Dance',
    icon: 'musical-notes',
    creators: '245K',
    videos: '12.4M',
  },
  {
    id: 'comedy',
    name: 'Comedy',
    icon: 'happy',
    creators: '189K',
    videos: '8.9M',
  },
  {
    id: 'music',
    name: 'Music',
    icon: 'headset',
    creators: '312K',
    videos: '15.2M',
  },
  {
    id: 'fitness',
    name: 'Fitness',
    icon: 'barbell-outline',
    creators: '156K',
    videos: '6.7M',
  },
  {
    id: 'food',
    name: 'Food',
    icon: 'restaurant',
    creators: '278K',
    videos: '11.3M',
  },
  {
    id: 'fashion',
    name: 'Fashion',
    icon: 'shirt',
    creators: '198K',
    videos: '9.1M',
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: 'airplane',
    creators: '167K',
    videos: '7.4M',
  },
  {
    id: 'gaming',
    name: 'Gaming',
    icon: 'game-controller',
    creators: '423K',
    videos: '18.6M',
  },
  {
    id: 'beauty',
    name: 'Beauty',
    icon: 'star',
    creators: '234K',
    videos: '10.8M',
  },
  {
    id: 'sports',
    name: 'Sports',
    icon: 'football',
    creators: '145K',
    videos: '5.9M',
  },
  {
    id: 'education',
    name: 'Education',
    icon: 'school',
    creators: '112K',
    videos: '4.2M',
  },
  {
    id: 'pets',
    name: 'Pets',
    icon: 'heart',
    creators: '201K',
    videos: '8.5M',
  },
];

export default function CategoryScreen() {
  const [selectedCategory, setSelectedCategory] = useState(null);

  const handleCategoryPress = (category: typeof categories[0]) => {
    setSelectedCategory(category);
    // Here you would navigate to category detail or show videos
    // For now, we'll just show a placeholder
    console.log('Selected category:', category.name);
  };

  const renderCategoryCard = ({ item }: { item: typeof categories[0] }) => (
    <Pressable
      style={styles.categoryCard}
      onPress={() => handleCategoryPress(item)}
    >
      <View style={styles.categoryContent}>
        <View style={styles.categoryLeft}>
          <View style={styles.iconContainer}>
            <Ionicons name={item.icon as any} size={24} color="#000" />
          </View>
          <View style={styles.categoryInfo}>
            <Text style={styles.categoryName}>{item.name}</Text>
            <View style={styles.categoryStats}>
              <Text style={styles.categoryStatText}>{item.creators} creators</Text>
              <Text style={styles.categoryStatSeparator}>•</Text>
              <Text style={styles.categoryStatText}>{item.videos} videos</Text>
            </View>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#999" />
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Categories</Text>
          <Pressable style={styles.searchButton}>
            <Ionicons name="search" size={24} color="#000" />
          </Pressable>
        </View>

        <FlatList
          data={categories}
          renderItem={renderCategoryCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: '#000',
  },
  searchButton: {
    padding: 4,
  },
  listContent: {
    paddingVertical: 8,
  },
  row: {
    justifyContent: 'space-between',
  },
  categoryCard: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  categoryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f8f8f8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  categoryStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryStatText: {
    fontSize: 13,
    color: '#666',
  },
  categoryStatSeparator: {
    fontSize: 13,
    color: '#999',
    marginHorizontal: 6,
  },
});
