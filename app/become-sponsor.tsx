import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const categories = [
  { id: 'dance', name: 'Dance' },
  { id: 'comedy', name: 'Comedy' },
  { id: 'music', name: 'Music' },
  { id: 'fitness', name: 'Fitness' },
  { id: 'food', name: 'Food' },
  { id: 'fashion', name: 'Fashion' },
  { id: 'travel', name: 'Travel' },
  { id: 'gaming', name: 'Gaming' },
  { id: 'beauty', name: 'Beauty' },
  { id: 'sports', name: 'Sports' },
  { id: 'education', name: 'Education' },
  { id: 'pets', name: 'Pets' },
];

export default function BecomeSponsorScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sponsorAmount, setSponsorAmount] = useState('');
  const [videos, setVideos] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    headerTitle: { color: isDark ? '#fff' : '#000' },
    sectionTitle: { color: isDark ? '#fff' : '#000' },
    sectionSubtitle: { color: isDark ? '#999' : '#666' },
    categoryCard: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    selectedCategoryCard: {
      backgroundColor: isDark ? '#0a1a1f' : '#f0f9ff',
      borderColor: '#20D5EC',
    },
    categoryText: { color: isDark ? '#fff' : '#000' },
    amountInput: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
      color: isDark ? '#fff' : '#000',
    },
    videoPlaceholder: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    submitButton: {
      backgroundColor: '#20D5EC',
      opacity: (selectedCategory && sponsorAmount && videos.length > 0) ? 1 : 0.5,
    },
  };

  const pickVideo = async () => {
    if (videos.length >= 1) {
      Alert.alert('Limit Reached', 'You can only upload 1 video');
      return;
    }

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Permission to access the media library is required.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled && result.assets[0]) {
      setVideos([...videos, result.assets[0].uri]);
    }
  };

  const removeVideo = (index: number) => {
    setVideos(videos.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (!selectedCategory) {
      Alert.alert('Error', 'Please select a category');
      return;
    }
    if (!sponsorAmount || parseFloat(sponsorAmount) <= 0) {
      Alert.alert('Error', 'Please enter a valid sponsor amount');
      return;
    }
    if (videos.length === 0) {
      Alert.alert('Error', 'Please upload at least one video');
      return;
    }

    setIsSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      Alert.alert(
        'Success',
        'Your sponsorship request has been submitted! Your videos will be reviewed and displayed as ads in the selected category.',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    }, 1500);
  };

  const renderCategoryItem = ({ item }: { item: typeof categories[0] }) => {
    const isSelected = selectedCategory === item.id;
    return (
      <Pressable
        style={[
          styles.categoryCard,
          dynamicStyles.categoryCard,
          isSelected && [styles.selectedCategoryCard, dynamicStyles.selectedCategoryCard],
        ]}
        onPress={() => setSelectedCategory(item.id)}
      >
        <Text style={[styles.categoryText, dynamicStyles.categoryText]}>{item.name}</Text>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={20} color="#20D5EC" style={styles.checkIcon} />
        )}
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
      <KeyboardAvoidingView
        style={[styles.container, dynamicStyles.container]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Header */}
        <View style={[styles.header, dynamicStyles.header]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={isDark ? '#fff' : '#000'} />
          </Pressable>
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Become a Sponsor</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Info Section */}
          <View style={styles.infoSection}>
            <Ionicons name="megaphone" size={32} color="#20D5EC" />
            <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>
              Promote Your Brand
            </Text>
            <Text style={[styles.sectionSubtitle, dynamicStyles.sectionSubtitle]}>
              Choose a category to sponsor and upload your video ads. Your videos will be displayed to users browsing that category.
            </Text>
          </View>

          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>
              Select Category <Text style={styles.required}>*</Text>
            </Text>
            <Text style={[styles.sectionSubtitle, dynamicStyles.sectionSubtitle]}>
              Choose which category you want to sponsor
            </Text>
            <FlatList
              data={categories}
              renderItem={renderCategoryItem}
              keyExtractor={(item) => item.id}
              numColumns={3}
              scrollEnabled={false}
              columnWrapperStyle={styles.categoryRow}
              contentContainerStyle={styles.categoryContainer}
            />
          </View>

          {/* Sponsor Amount */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>
              Sponsor Amount <Text style={styles.required}>*</Text>
            </Text>
            <Text style={[styles.sectionSubtitle, dynamicStyles.sectionSubtitle]}>
              Enter the amount you want to sponsor (USD)
            </Text>
            <View style={styles.amountContainer}>
              <Text style={[styles.currencySymbol, { color: isDark ? '#999' : '#666' }]}>$</Text>
              <TextInput
                style={[styles.amountInput, dynamicStyles.amountInput]}
                placeholder="0.00"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={sponsorAmount}
                onChangeText={setSponsorAmount}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Video Upload */}
          <View style={[styles.section, styles.videoSection]}>
            <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>
              Upload Videos <Text style={styles.required}>*</Text>
            </Text>
            <Text style={[styles.sectionSubtitle, dynamicStyles.sectionSubtitle, styles.videoSubtitle]}>
              Upload 1 video ad (required)
            </Text>
            
            <View style={styles.videosContainer}>
              {videos.map((video, index) => (
                <View key={index} style={styles.videoItem}>
                  <View style={[styles.videoPlaceholder, dynamicStyles.videoPlaceholder]}>
                    <Ionicons name="videocam" size={32} color={isDark ? '#666' : '#999'} />
                    <Text style={[styles.videoNumber, { color: isDark ? '#999' : '#666' }]}>
                      Video {index + 1}
                    </Text>
                  </View>
                  <Pressable
                    style={styles.removeVideoButton}
                    onPress={() => removeVideo(index)}
                  >
                    <Ionicons name="close-circle" size={24} color="#ff3b30" />
                  </Pressable>
                </View>
              ))}
              
              {videos.length < 1 && (
                <Pressable
                  style={[styles.videoPlaceholder, dynamicStyles.videoPlaceholder, styles.addVideoButton]}
                  onPress={pickVideo}
                >
                  <View style={styles.addVideoIconContainer}>
                    <Ionicons name="add" size={40} color="#20D5EC" />
                  </View>
                  <Text style={[styles.addVideoText, { color: '#20D5EC' }]}>Add Video</Text>
                  <Text style={[styles.addVideoSubtext, { color: isDark ? '#666' : '#999' }]}>
                    Tap to select from library
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Note */}
          <View style={styles.noteSection}>
            <Ionicons name="information-circle-outline" size={20} color={isDark ? '#999' : '#666'} />
            <Text style={[styles.noteText, { color: isDark ? '#999' : '#666' }]}>
              You can have multiple active sponsorships. Each sponsorship is independent and will display your ads in the selected category.
            </Text>
          </View>

          {/* Submit Button */}
          <Pressable
            style={[
              styles.submitButton,
              dynamicStyles.submitButton,
              (!selectedCategory || !sponsorAmount || videos.length === 0) && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!selectedCategory || !sponsorAmount || videos.length === 0 || isSubmitting}
          >
            {isSubmitting ? (
              <Text style={styles.submitButtonText}>Submitting...</Text>
            ) : (
              <Text style={styles.submitButtonText}>Submit Sponsorship</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
  infoSection: {
    alignItems: 'center',
    marginBottom: 0,
    paddingVertical: 20,
  },
  section: {
    marginBottom: 32,
  },
  videoSection: {
    marginBottom: 0,
  },
  videoSubtitle: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  required: {
    color: '#ff3b30',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  categoryContainer: {
    gap: 12,
  },
  categoryRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  categoryCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
    minHeight: 80,
    position: 'relative',
  },
  selectedCategoryCard: {
    backgroundColor: '#f0f9ff',
    borderColor: '#20D5EC',
    borderWidth: 2,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  checkIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: '600',
    color: '#666',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    fontWeight: '600',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  videosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  videoItem: {
    position: 'relative',
    width: '48%',
  },
  videoPlaceholder: {
    width: '100%',
    aspectRatio: 9 / 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  addVideoButton: {
    borderColor: '#20D5EC',
    borderWidth: 2,
    backgroundColor: 'rgba(32, 213, 236, 0.05)',
  },
  addVideoIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#20D5EC',
    borderStyle: 'dashed',
  },
  videoNumber: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
  },
  addVideoText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#20D5EC',
    marginBottom: 4,
    textAlign: 'center',
  },
  addVideoSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 4,
  },
  addVideoSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginTop: 4,
  },
  removeVideoButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  noteSection: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginTop: 0,
    marginBottom: 24,
    gap: 12,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  submitButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});

