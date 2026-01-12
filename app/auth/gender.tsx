import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildApiUrl } from '../../constants/api';
import { registerForPushNotificationsAsync } from '../../utils/notifications';

const genderOptions = [
  { id: 'male', label: 'Male', icon: '👨' },
  { id: 'female', label: 'Female', icon: '👩' },
];

export default function GenderScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [selectedGender, setSelectedGender] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get all params from previous screens
  const username = params.username as string;
  const firstName = params.firstName as string;
  const lastName = params.lastName as string;
  const country = params.country as string;
  const countryName = params.countryName as string;
  const dialCode = params.dialCode as string;
  const phoneNumber = params.phoneNumber as string;
  const address = params.address as string;
  const dob = params.dob as string;

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    genderOption: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    selectedGenderOption: {
      backgroundColor: isDark ? '#0a1a1f' : '#f0f9ff',
      borderColor: '#20D5EC',
    },
    genderText: { color: isDark ? '#fff' : '#000' },
    genderIconContainer: { backgroundColor: isDark ? '#1a1a1a' : '#fff0f5' },
  };

  const handleNext = async () => {
    if (!selectedGender) {
      alert('Please select your gender');
      return;
    }

    // Validate all required fields
    if (!username || !firstName || !lastName || !countryName || !phoneNumber || !dob) {
      Alert.alert('Error', 'Missing required information. Please start over.');
      router.push('/auth/sign_up_page');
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

      // Register for push notifications and get device token
      const deviceToken = await registerForPushNotificationsAsync();

      // Prepare request body
      const requestBody: any = {
        user_name: username,
        first_name: firstName,
        last_name: lastName,
        gender: selectedGender,
        country: countryName,
        phone: phoneNumber,
        address: address || '',
        dob: dob,
      };

      // Add device_token if available
      if (deviceToken) {
        requestBody.device_token = deviceToken;
      }

      // Make API call
      const response = await fetch(buildApiUrl('/user/'), {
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
        // Navigate to interests page
        router.push('/auth/interests');
      } else {
        setIsSubmitting(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsSubmitting(false);
      console.error('Profile update error:', error);
      Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
    }
  };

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
          <Text style={[styles.title, dynamicStyles.title]}>What's your gender?</Text>
          <View style={[styles.genderIconContainer, dynamicStyles.genderIconContainer]}>
            <Text style={styles.genderEmoji}>⚧️</Text>
          </View>
        </View>

        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          This helps us personalize your experience
        </Text>

        <View style={styles.genderOptions}>
          {genderOptions.map((option) => {
            const isSelected = selectedGender === option.id;
            return (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.genderOption,
                  dynamicStyles.genderOption,
                  isSelected && [styles.selectedGenderOption, dynamicStyles.selectedGenderOption],
                ]}
                onPress={() => setSelectedGender(option.id)}
              >
                <View style={styles.genderOptionContent}>
                  <Text style={styles.genderEmojiOption}>{option.icon}</Text>
                  <Text style={[styles.genderText, dynamicStyles.genderText]}>{option.label}</Text>
                </View>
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
            (!selectedGender || isSubmitting) && styles.nextButtonDisabled,
          ]}
          onPress={handleNext}
          disabled={!selectedGender || isSubmitting}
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
  genderIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff0f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  genderEmoji: {
    fontSize: 40,
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 30,
    fontWeight: '500',
  },
  genderOptions: {
    marginBottom: 30,
  },
  genderOption: {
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
  selectedGenderOption: {
    backgroundColor: '#f0f9ff',
    borderColor: '#20D5EC',
    borderWidth: 2,
  },
  genderOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  genderEmojiOption: {
    fontSize: 24,
    marginRight: 12,
  },
  genderText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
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
});

