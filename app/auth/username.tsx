// app/auth/username.tsx
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import React, { useState } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Username() {
  const router = useRouter();
  const [username, setUsername] = useState('');

  const handleNext = () => {
    if (username.trim()) {
      router.push('/auth/profile_setup');
    } else {
      alert('Please enter a username');
    }
  };

  const handleSkip = () =>{
    router.push('/');
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
                
                 <TouchableOpacity  style={styles.backButton} onPress={handleSkip}>
                 <Text>Skip</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={()=>router.back()} style={styles.backButton}>
                  <MaterialIcons name="help-outline" size={24} color="black" />
                </TouchableOpacity>
              </View>
      <View style={styles.content}>
        <Text style={styles.title}>Create nickname</Text>
        <Text style={styles.subtitle}>
          This can be anything you like and can be changed later. if you skip this step, you will automatically be assigned a default nickname.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Add  your nickname"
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
  },
  nextButton: {
    backgroundColor: '#ff0050',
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