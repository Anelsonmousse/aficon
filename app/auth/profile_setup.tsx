// app/auth/profile-setup.tsx
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileSetup() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [selectedImg, setSelectedImg] = useState<string | null>(null);

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    photoPlaceholder: {
      backgroundColor: isDark ? '#1a1a1a' : '#f0f0f0',
      borderColor: isDark ? '#333' : '#ddd',
    },
  };

    const pickImage = async () =>{

        const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permissionResult.granted) {
             Alert.alert('Permission required', 'Permission to access the media library is required.');
      return;
        }

        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 1,
        })
        console.log(result);

        if (!result.canceled) {
            setSelectedImg(result.assets[0].uri);
        }
    }

  const handleSkip = () => {
    router.replace('/(tabs)'); 
  };

  const handleComplete = () => {
    router.replace('/(tabs)'); 
  }
  const handleAddPhoto = () => {
    pickImage();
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
        <Text style={[styles.title, dynamicStyles.title]}>Add a profile photo</Text>
        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          Add a profile photo so your friends know it's you
        </Text>

       <TouchableOpacity style={styles.photoContainer} onPress={handleAddPhoto}>
  <View style={[styles.photoPlaceholder, dynamicStyles.photoPlaceholder]}>
    {selectedImg ? (
      <Image source={{ uri: selectedImg }} style={styles.selectedImage} />
    ) : (
      <MaterialIcons name="add-a-photo" size={40} color={isDark ? '#999' : '#666'} />
    )}
  </View>
</TouchableOpacity>

        <TouchableOpacity style={styles.nextButton} onPress={handleComplete}>
          <Text style={styles.nextButtonText}>Complete</Text>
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
  photoContainer: {
    marginBottom: 40,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
    borderStyle: 'dashed',
  },
  nextButton: {
    width: '100%',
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
  selectedImage: {
  width: 120,
  height: 120,
  borderRadius: 60,
},
});