// app/auth/profile-setup.tsx
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildApiUrl } from '../../constants/api';

export default function ProfileSetup() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get all params from previous screens
  const username = params.username as string;
  const firstName = params.firstName as string;
  const lastName = params.lastName as string;
  const gender = params.gender as string;
  const country = params.country as string;
  const phone = params.phone as string;
  const dob = params.dob as string;

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    infoRow: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
  };

  const handleSkip = async () => {
    await handleComplete();
  };

  const handleComplete = async () => {
    // Validate all required fields
    if (!username || !firstName || !lastName || !gender || !country || !phone || !dob) {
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

      // Prepare request body
      const requestBody = {
        user_name: username,
        first_name: firstName,
        last_name: lastName,
        gender: gender,
        country: country,
        phone: phone,
        dob: dob,
      };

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
        // Navigate to profile picture page
        router.push('/auth/profile_picture');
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
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, dynamicStyles.title]}>Complete Your Profile</Text>
        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          Review your information and complete your profile setup
        </Text>

        <View style={styles.infoContainer}>
          <View style={[styles.infoRow, dynamicStyles.infoRow]}>
            <Text style={[styles.infoLabel, dynamicStyles.subtitle]}>Username:</Text>
            <Text style={[styles.infoValue, dynamicStyles.title]}>{username}</Text>
          </View>
          <View style={[styles.infoRow, dynamicStyles.infoRow]}>
            <Text style={[styles.infoLabel, dynamicStyles.subtitle]}>Name:</Text>
            <Text style={[styles.infoValue, dynamicStyles.title]}>{firstName} {lastName}</Text>
          </View>
          <View style={[styles.infoRow, dynamicStyles.infoRow]}>
            <Text style={[styles.infoLabel, dynamicStyles.subtitle]}>Gender:</Text>
            <Text style={[styles.infoValue, dynamicStyles.title]}>{gender}</Text>
          </View>
          <View style={[styles.infoRow, dynamicStyles.infoRow]}>
            <Text style={[styles.infoLabel, dynamicStyles.subtitle]}>Country:</Text>
            <Text style={[styles.infoValue, dynamicStyles.title]}>{country}</Text>
          </View>
          <View style={[styles.infoRow, dynamicStyles.infoRow]}>
            <Text style={[styles.infoLabel, dynamicStyles.subtitle]}>Phone:</Text>
            <Text style={[styles.infoValue, dynamicStyles.title]}>{phone}</Text>
          </View>
          <View style={[styles.infoRow, dynamicStyles.infoRow]}>
            <Text style={[styles.infoLabel, dynamicStyles.subtitle]}>Date of Birth:</Text>
            <Text style={[styles.infoValue, dynamicStyles.title]}>{dob}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.nextButton, isSubmitting && styles.nextButtonDisabled]} 
          onPress={handleComplete}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.nextButtonText}>Complete Setup</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
  },
  skipText: {
    color: '#20D5EC',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 40,
    textAlign: 'center',
  },
  infoContainer: {
    width: '100%',
    marginBottom: 40,
    padding: 20,
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  infoLabel: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 15,
    color: '#000',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  nextButton: {
    width: '100%',
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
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