// app/auth/username.tsx
import { buildApiUrl } from '@/constants/api';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Username() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [username, setUsername] = useState('');
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const checkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Get params from previous screens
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
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#c6c6c6ff' },
    input: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      borderColor: isDark ? '#333' : '#ddd',
      color: isDark ? '#fff' : '#000',
    },
    inputContainer: {
      borderColor: isAvailable === true ? '#4CAF50' : isAvailable === false ? '#ff3b30' : (isDark ? '#333' : '#ddd'),
    },
  };

  const checkUsernameAvailability = async (usernameToCheck: string) => {
    if (usernameToCheck.length < 5) {
      setIsAvailable(null);
      setIsChecking(false);
      return;
    }

    setIsChecking(true);
    try {
      // Get access token from AsyncStorage
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        setIsAvailable(false);
        setIsChecking(false);
        return;
      }

      const encodedUsername = encodeURIComponent(usernameToCheck);
      const url = buildApiUrl(`api/user/user_name/${encodedUsername}/`);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'accept': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();
      
      // API returns true if username is available, false if taken
      if (response.ok) {
        // If response is a boolean
        if (typeof data === 'boolean') {
          setIsAvailable(data); // true = available, false = taken
        } 
        // If response is an object, check for available property
        else if (typeof data === 'object' && data !== null) {
          setIsAvailable(data.available === true || data.exists === false);
        }
        else {
          // Default to available if response is unexpected
          setIsAvailable(true);
        }
      } else {
        // If API returns error, assume username is taken
        setIsAvailable(false);
      }
    } catch (error) {
      console.error('Error checking username availability:', error);
      setIsAvailable(false);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    // Clear previous timeout
    if (checkTimeoutRef.current) {
      clearTimeout(checkTimeoutRef.current);
    }

    // Reset availability if username is less than 5 characters
    if (username.length < 5) {
      setIsAvailable(null);
      setIsChecking(false);
      return;
    }

    // Debounce the API call
    checkTimeoutRef.current = setTimeout(() => {
      checkUsernameAvailability(username);
    }, 500); // Wait 500ms after user stops typing

    return () => {
      if (checkTimeoutRef.current) {
        clearTimeout(checkTimeoutRef.current);
      }
    };
  }, [username]);

  const handleNext = () => {
    if (username.trim().length >= 5 && isAvailable === true) {
      router.push({
        pathname: '/auth/gender',
        params: {
          username: username.trim(),
          firstName,
          lastName,
          country,
          countryName,
          dialCode,
          phoneNumber,
          address,
          dob,
        },
      });
    } else if (username.trim().length < 5) {
      alert('Username must be at least 5 characters');
    } else if (isAvailable === false) {
      alert('This username is already taken. Please choose another one.');
    }
  };

  const isButtonDisabled = username.trim().length < 5 || isAvailable !== true || isChecking;

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="help-outline" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, dynamicStyles.title]}>Create nickname</Text>
        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          This can be anything you like and can be changed later. If you skip this step, you will automatically be assigned a default nickname.
        </Text>

        <View style={styles.inputWrapper}>
          <TextInput
            style={[styles.input, dynamicStyles.input, dynamicStyles.inputContainer]}
            placeholder="Add your nickname"
            placeholderTextColor={isDark ? '#666' : '#999'}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {username.length >= 5 && (
            <View style={styles.validationIcon}>
              {isChecking ? (
                <ActivityIndicator size="small" color="#20D5EC" />
              ) : isAvailable === true ? (
                <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              ) : isAvailable === false ? (
                <Ionicons name="close-circle" size={24} color="#ff3b30" />
              ) : null}
            </View>
          )}
        </View>

        <TouchableOpacity 
          style={[
            styles.nextButton, 
            isButtonDisabled && styles.nextButtonDisabled
          ]} 
          onPress={handleNext}
          disabled={isButtonDisabled}
        >
          <Text style={[
            styles.nextButtonText,
            isButtonDisabled && styles.nextButtonTextDisabled
          ]}>
            Continue
          </Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: '#c6c6c6ff',
    marginBottom: 40,
    fontWeight: '500',
  },
  inputWrapper: {
    position: 'relative',
    marginBottom: 30,
  },
  input: {
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    paddingRight: 50,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  validationIcon: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: [{ translateY: -12 }],
  },
  nextButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  nextButtonTextDisabled: {
    color: '#999',
  },
  backButton: {
    padding: 8,
  },
});