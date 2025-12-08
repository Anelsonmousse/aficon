import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const faqData = [
  {
    id: '1',
    question: 'How do I create a video?',
    answer: 'Tap the + button in the center of the navigation bar to access the camera. You can take a photo or record a video by pressing and holding the record button.',
  },
  {
    id: '2',
    question: 'How do I edit my profile?',
    answer: 'Go to your profile page and tap the "Edit Profile" button. You can change your name, username, bio, and profile picture.',
  },
  {
    id: '3',
    question: 'How do I follow someone?',
    answer: 'Visit their profile page and tap the "Follow" button. You can also subscribe to get notifications about their new content.',
  },
  {
    id: '4',
    question: 'How do I participate in competitions?',
    answer: 'Check the Leaderboard page to see active competitions. Create and post videos in the relevant categories to participate.',
  },
  {
    id: '5',
    question: 'How do I report inappropriate content?',
    answer: 'Tap the three dots menu on any video or profile, then select "Report". Our team will review your report.',
  },
  {
    id: '6',
    question: 'How do I change my password?',
    answer: 'Go to Settings > Account > Change Password. You\'ll need to enter your current password and create a new one.',
  },
];

export default function HelpCenterScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    headerTitle: { color: isDark ? '#fff' : '#000' },
    searchInput: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
      color: isDark ? '#fff' : '#000',
    },
    faqItem: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    questionText: { color: isDark ? '#fff' : '#000' },
    answerText: { color: isDark ? '#ccc' : '#666' },
    contactCard: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    contactText: { color: isDark ? '#fff' : '#000' },
  };

  const toggleItem = (id: string) => {
    setExpandedItems(prev => 
      prev.includes(id) 
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  const filteredFaqs = faqData.filter(item =>
    item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
      <View style={[styles.container, dynamicStyles.container]}>
        {/* Header */}
        <View style={[styles.header, dynamicStyles.header]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={isDark ? '#fff' : '#000'} />
          </Pressable>
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Help Center</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={isDark ? '#999' : '#666'} style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, dynamicStyles.searchInput]}
              placeholder="Search for help..."
              placeholderTextColor={isDark ? '#666' : '#999'}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* FAQ Section */}
          <View style={styles.faqSection}>
            <Text style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}>Frequently Asked Questions</Text>
            {filteredFaqs.map((item) => (
              <Pressable
                key={item.id}
                style={[styles.faqItem, dynamicStyles.faqItem]}
                onPress={() => toggleItem(item.id)}
              >
                <View style={styles.faqHeader}>
                  <Text style={[styles.questionText, dynamicStyles.questionText]}>{item.question}</Text>
                  <Ionicons 
                    name={expandedItems.includes(item.id) ? 'chevron-up' : 'chevron-down'} 
                    size={20} 
                    color={isDark ? '#999' : '#666'} 
                  />
                </View>
                {expandedItems.includes(item.id) && (
                  <Text style={[styles.answerText, dynamicStyles.answerText]}>{item.answer}</Text>
                )}
              </Pressable>
            ))}
          </View>

          {/* Contact Support */}
          <View style={styles.contactSection}>
            <Text style={[styles.sectionTitle, { color: isDark ? '#fff' : '#000' }]}>Still Need Help?</Text>
            <View style={[styles.contactCard, dynamicStyles.contactCard]}>
              <Ionicons name="mail-outline" size={24} color="#20D5EC" />
              <View style={styles.contactInfo}>
                <Text style={[styles.contactTitle, dynamicStyles.contactText]}>Contact Support</Text>
                <Text style={[styles.contactSubtext, { color: isDark ? '#999' : '#666' }]}>
                  Email us at support@africon.com
                </Text>
              </View>
              <Pressable style={styles.contactButton}>
                <Ionicons name="chevron-forward" size={20} color="#20D5EC" />
              </Pressable>
            </View>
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingLeft: 44,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 16,
  },
  faqSection: {
    marginBottom: 32,
  },
  faqItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
    marginRight: 12,
  },
  answerText: {
    fontSize: 14,
    color: '#666',
    marginTop: 12,
    lineHeight: 20,
  },
  contactSection: {
    marginBottom: 20,
  },
  contactCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  contactInfo: {
    flex: 1,
    marginLeft: 12,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  contactSubtext: {
    fontSize: 13,
    color: '#666',
  },
  contactButton: {
    padding: 4,
  },
});

