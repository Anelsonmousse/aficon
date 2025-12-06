// app/auth/username.tsx
import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Username() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [username, setUsername] = useState('');

  // Get params from previous screens
  const firstName = params.firstName as string;
  const lastName = params.lastName as string;
  const country = params.country as string;
  const countryName = params.countryName as string;
  const dialCode = params.dialCode as string;
  const phoneNumber = params.phoneNumber as string;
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
  };

  const handleNext = () => {
    if (username.trim()) {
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
          dob,
        },
      });
    } else {
      alert('Please enter a username');
    }
  };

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

        <TextInput
          style={[styles.input, dynamicStyles.input]}
          placeholder="Add your nickname"
          placeholderTextColor={isDark ? '#666' : '#999'}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
          <Text style={styles.nextButtonText}>Continue</Text>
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
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 30,
    backgroundColor: '#fff',
  },
  nextButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
    backButton: {
    padding: 8,
  },
});