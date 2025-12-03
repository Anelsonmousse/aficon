import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const historyData = [
  {
    id: '1',
    type: 'win',
    title: 'Top Creator - Week 1',
    amount: '500',
    date: '2024-01-15',
    icon: 'trophy',
  },
  {
    id: '2',
    type: 'win',
    title: 'Category Winner - Dance',
    amount: '300',
    date: '2024-01-10',
    icon: 'medal',
  },
  {
    id: '3',
    type: 'win',
    title: 'Daily Challenge',
    amount: '50',
    date: '2024-01-08',
    icon: 'star',
  },
  {
    id: '4',
    type: 'win',
    title: 'Video Contest',
    amount: '200',
    date: '2024-01-05',
    icon: 'videocam',
  },
  {
    id: '5',
    type: 'win',
    title: 'Engagement Bonus',
    amount: '100',
    date: '2024-01-01',
    icon: 'heart',
  },
];

export default function BalanceScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const totalBalance = '1,150';

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    headerTitle: { color: isDark ? '#fff' : '#000' },
    balanceCard: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    balanceLabel: { color: isDark ? '#999' : '#666' },
    balanceAmount: { color: isDark ? '#fff' : '#000' },
    sectionTitle: { color: isDark ? '#fff' : '#000' },
    historyItem: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    historyTitle: { color: isDark ? '#fff' : '#000' },
    historyDate: { color: isDark ? '#999' : '#666' },
    historyAmount: { color: '#20D5EC' },
  };

  const renderHistoryItem = ({ item }: { item: typeof historyData[0] }) => (
    <View style={[styles.historyItem, dynamicStyles.historyItem]}>
      <View style={styles.historyItemLeft}>
        <View style={styles.historyIconContainer}>
          <Ionicons name={item.icon as any} size={24} color="#20D5EC" />
        </View>
        <View style={styles.historyItemInfo}>
          <Text style={[styles.historyTitle, dynamicStyles.historyTitle]}>{item.title}</Text>
          <Text style={[styles.historyDate, dynamicStyles.historyDate]}>{item.date}</Text>
        </View>
      </View>
      <View style={styles.historyItemRight}>
        <Text style={[styles.historyAmount, dynamicStyles.historyAmount]}>+{item.amount}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
      <View style={[styles.container, dynamicStyles.container]}>
        {/* Header */}
        <View style={[styles.header, dynamicStyles.header]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={isDark ? '#fff' : '#000'} />
          </Pressable>
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Balance</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Balance Card */}
          <View style={[styles.balanceCard, dynamicStyles.balanceCard]}>
            <Text style={[styles.balanceLabel, dynamicStyles.balanceLabel]}>Total Balance</Text>
            <Text style={[styles.balanceAmount, dynamicStyles.balanceAmount]}>{totalBalance}</Text>
            <View style={styles.balanceIconContainer}>
              <Ionicons name="wallet" size={32} color="#20D5EC" />
            </View>
          </View>

          {/* History Section */}
          <View style={styles.historySection}>
            <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Winning History</Text>
            <FlatList
              data={historyData}
              renderItem={renderHistoryItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          </View>
        </ScrollView>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  balanceCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 24,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center',
    position: 'relative',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 48,
    fontWeight: '700',
    color: '#000',
  },
  balanceIconContainer: {
    position: 'absolute',
    top: 20,
    right: 20,
  },
  historySection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 16,
  },
  historyItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  historyItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  historyIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  historyItemInfo: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  historyDate: {
    fontSize: 12,
    color: '#666',
  },
  historyItemRight: {
    alignItems: 'flex-end',
  },
  historyAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#20D5EC',
  },
  separator: {
    height: 12,
  },
});

