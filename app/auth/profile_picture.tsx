import { buildApiUrl } from '@/constants/api';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfilePicture() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [selectedImg, setSelectedImg] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Get image URI from params if provided
  const imageUri = params.imageUri as string | undefined;
  
  useEffect(() => {
    if (imageUri) {
      setSelectedImg(imageUri);
    }
  }, [imageUri]);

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

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Permission to access the media library is required.');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], // Square aspect ratio for profile pictures
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImg(result.assets[0].uri);
    }
  };

  const handleSkip = async () => {
    router.replace('/(tabs)');
  };

  const handleUpload = async () => {
    if (!selectedImg) {
      Alert.alert('No Image', 'Please select an image first');
      return;
    }

    setIsUploading(true);
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        Alert.alert('Error', 'Authentication token not found. Please sign in again.');
        router.push('/auth/sign_up_page');
        setIsUploading(false);
        return;
      }

      // Create FormData for multipart/form-data
      const formData = new FormData();
      
      // Get file name and type from URI
      const uriParts = selectedImg.split('.');
      const fileExtension = uriParts[uriParts.length - 1].toLowerCase();
      
      // Map file extension to MIME type
      const mimeTypeMap: { [key: string]: string } = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp',
      };
      const mimeType = mimeTypeMap[fileExtension] || 'image/jpeg';
      const fileName = `profile_image.${fileExtension}`;
      
      // Prepare image URI for FormData (handle platform differences)
      let imageUri = selectedImg;
      if (Platform.OS === 'ios') {
        // iOS may need the file:// prefix removed
        imageUri = selectedImg.replace('file://', '');
      }
      
      // Add image to FormData
      formData.append('image', {
        uri: imageUri,
        type: mimeType,
        name: fileName,
      } as any);
      
      // Add remove flag
      formData.append('remove', 'false');

      // Make API call
      const response = await fetch(buildApiUrl('/user/profile_image/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: formData,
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

        setIsUploading(false);
        router.replace('/(tabs)');
      } else {
        setIsUploading(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsUploading(false);
      console.error('Profile image upload error:', error);
      Alert.alert('Error', 'Unable to upload image. Please check your internet connection and try again.');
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
        <Text style={[styles.title, dynamicStyles.title]}>Add a profile photo</Text>
        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          Add a profile photo so your friends know it's you
        </Text>

        <TouchableOpacity style={styles.photoContainer} onPress={pickImage} disabled={isUploading}>
          <View style={[styles.photoPlaceholder, dynamicStyles.photoPlaceholder]}>
            {selectedImg ? (
              <Image source={{ uri: selectedImg }} style={styles.selectedImage} />
            ) : (
              <MaterialIcons name="add-a-photo" size={40} color={isDark ? '#999' : '#666'} />
            )}
          </View>
        </TouchableOpacity>

        {selectedImg && (
          <TouchableOpacity 
            style={styles.changePhotoButton}
            onPress={pickImage}
            disabled={isUploading}
          >
            <Text style={styles.changePhotoText}>Change Photo</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity 
          style={[
            styles.uploadButton, 
            (!selectedImg || isUploading) && styles.uploadButtonDisabled
          ]} 
          onPress={handleUpload}
          disabled={!selectedImg || isUploading}
        >
          {isUploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.uploadButtonText}>Upload & Continue</Text>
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
  photoContainer: {
    marginBottom: 20,
  },
  photoPlaceholder: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
    borderStyle: 'dashed',
  },
  selectedImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  changePhotoButton: {
    marginBottom: 30,
  },
  changePhotoText: {
    color: '#20D5EC',
    fontSize: 16,
    fontWeight: '600',
  },
  uploadButton: {
    width: '100%',
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  uploadButtonDisabled: {
    opacity: 0.5,
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

