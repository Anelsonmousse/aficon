import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildApiUrl, fetchWithAuth } from '../../constants/api';
import { getDeviceToken } from '../../utils/notifications';

interface Category {
  id: number;
  name: string;
  media: string;
  video_count: number;
  created_at: string;
  updated_at: string;
}

interface CategoriesResponse {
  data: Category[];
  total_count: number;
}

export default function InterestsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    categoryOption: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    selectedCategoryOption: {
      backgroundColor: isDark ? '#0a1a1f' : '#f0f9ff',
      borderColor: '#20D5EC',
    },
    categoryText: { color: isDark ? '#fff' : '#000' },
    interestIconContainer: { backgroundColor: isDark ? '#1a1a1a' : '#fff0f5' },
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setIsLoading(true);
      const url = `${buildApiUrl('api/categories/')}?limit=50&offset=0`;
      const response = await fetchWithAuth(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      let data: CategoriesResponse;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('[INTERESTS] Error parsing categories JSON:', jsonError);
        Alert.alert('Error', 'Unable to load categories. Please try again.');
        return;
      }

      if (response.ok) {
        setCategories(data.data || []);
      } else {
        const errorMsg = typeof data === 'string' ? data : (data as any).message || 'Failed to load categories';
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      Alert.alert('Error', 'Unable to load categories. Please check your internet connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleInterest = (categoryName: string) => {
    setSelectedInterests((prev) => {
      if (prev.includes(categoryName)) {
        return prev.filter((name) => name !== categoryName);
      } else {
        return [...prev, categoryName];
      }
    });
  };

  const handleNext = async () => {
    if (selectedInterests.length === 0) {
      Alert.alert('Select Interests', 'Please select at least one interest to continue');
      return;
    }

    setIsSubmitting(true);
    try {
      // Get access token from AsyncStorage
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        Alert.alert('Error', 'Authentication token not found. Please sign in again.');
        router.push('/auth/sign_up_page');
        setIsSubmitting(false);
        return;
      }

      // Get device token if available
      const deviceToken = await getDeviceToken();

      // Prepare request body with interests array
      const requestBody: any = {
        interests: selectedInterests,
      };

      // Add device_token if available
      if (deviceToken) {
        requestBody.device_token = deviceToken;
      }

      // Make API call
      const response = await fetch(buildApiUrl('/api/user/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (response.ok) {
        // Success - Update stored user data
        try {
          const existingUserData = await AsyncStorage.getItem('userData');
          if (existingUserData) {
            const userData = JSON.parse(existingUserData);
            const updatedUserData = {
              ...userData,
              ...data,
            };
            await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
          }
        } catch (storageError) {
          console.error('Error updating user data:', storageError);
        }

        setIsSubmitting(false);
        // Navigate to profile picture page
        router.push('/auth/profile_picture');
      } else {
        setIsSubmitting(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsSubmitting(false);
      console.error('Interests update error:', error);
      Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
          <Text style={[styles.loadingText, dynamicStyles.subtitle]}>Loading interests...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleContainer}>
          <Text style={[styles.title, dynamicStyles.title]}>What are you interested in?</Text>
          <View style={[styles.interestIconContainer, dynamicStyles.interestIconContainer]}>
            <Text style={styles.interestEmoji}>🎯</Text>
          </View>
        </View>

        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          Select your interests to personalize your feed
        </Text>

        <View style={styles.categoriesContainer}>
          {categories.map((category) => {
            const isSelected = selectedInterests.includes(category.name);
            return (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryOption,
                  dynamicStyles.categoryOption,
                  isSelected && [styles.selectedCategoryOption, dynamicStyles.selectedCategoryOption],
                ]}
                onPress={() => toggleInterest(category.name)}
              >
                <Text style={[styles.categoryText, dynamicStyles.categoryText]}>
                  {category.name}
                </Text>
                {isSelected && (
                  <MaterialIcons name="check-circle" size={24} color="#20D5EC" />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[
            styles.nextButton,
            (selectedInterests.length === 0 || isSubmitting) && styles.nextButtonDisabled,
          ]}
          onPress={handleNext}
          disabled={selectedInterests.length === 0 || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.nextButtonText}>Continue</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  backButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    flex: 1,
  },
  interestIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff0f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  interestEmoji: {
    fontSize: 40,
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 30,
    fontWeight: '500',
  },
  categoriesContainer: {
    marginBottom: 30,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    backgroundColor: '#f8f9fa',
    marginBottom: 12,
  },
  selectedCategoryOption: {
    backgroundColor: '#f0f9ff',
    borderColor: '#20D5EC',
    borderWidth: 2,
  },
  categoryText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    flex: 1,
  },
  nextButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
});

