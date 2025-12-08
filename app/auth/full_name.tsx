import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function FullNameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const dob = params.dob as string;
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    input: {
      backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
      borderColor: isDark ? '#333' : '#ddd',
      color: isDark ? '#fff' : '#000',
    },
    nameContainer: { backgroundColor: isDark ? '#1a1a1a' : '#fff0f5' },
    label: { color: isDark ? '#fff' : '#000' },
  };

  const handleNext = () => {
    if (firstName.trim() && lastName.trim()) {
      router.push({
        pathname: '/auth/country_phone',
        params: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          dob,
        },
      });
    } else {
      alert('Please enter both first name and last name');
    }
  };

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.titleContainer}>
            <Text style={[styles.title, dynamicStyles.title]}>What's your name?</Text>
            <View style={[styles.nameContainer, dynamicStyles.nameContainer]}>
              <Text style={styles.nameEmoji}>👤</Text>
            </View>
          </View>

          <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
            Enter your first and last name
          </Text>

          <View style={styles.inputWrapper}>
            <Text style={[styles.label, dynamicStyles.label]}>First Name</Text>
            <TextInput
              style={[styles.input, dynamicStyles.input]}
              placeholder="First Name"
              placeholderTextColor={isDark ? '#666' : '#999'}
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={[styles.label, dynamicStyles.label]}>Last Name</Text>
            <TextInput
              style={[styles.input, dynamicStyles.input]}
              placeholder="Last Name"
              placeholderTextColor={isDark ? '#666' : '#999'}
              value={lastName}
              onChangeText={setLastName}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.nextButton,
              (!firstName.trim() || !lastName.trim()) && styles.nextButtonDisabled,
            ]}
            onPress={handleNext}
            disabled={!firstName.trim() || !lastName.trim()}
          >
            <Text style={styles.nextButtonText}>Continue</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  keyboardView: {
    flex: 1,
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
  nameContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff0f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  nameEmoji: {
    fontSize: 40,
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 30,
    fontWeight: '500',
  },
  inputWrapper: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  nextButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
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

