import { buildApiUrl, buildStorageUrl, fetchWithAuth } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [displayName, setDisplayName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [website, setWebsite] = useState('');
  const [email, setEmail] = useState('');
  const [profileImageUri, setProfileImageUri] = useState<string>('');
  const [selectedImageForUpload, setSelectedImageForUpload] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load user data on mount
  useEffect(() => {
    const loadUserData = async () => {
      try {
        setIsLoading(true);
        const accessToken = await AsyncStorage.getItem('accessToken');
        
        if (!accessToken) {
          Alert.alert('Error', 'Authentication token not found. Please sign in again.');
          router.back();
          return;
        }

        const response = await fetchWithAuth(buildApiUrl('/user/me/'), {
          method: 'GET',
          headers: {
            'accept': 'application/json',
          },
        });

        const data = await response.json();

        if (response.ok) {
          setFirstName(data.first_name || '');
          setLastName(data.last_name || '');
          setDisplayName(data.first_name && data.last_name 
            ? `${data.first_name} ${data.last_name}`.trim()
            : data.first_name || data.last_name || '');
          setUsername(data.user_name || '');
          setEmail(data.email || '');
          setBio(data.bio || '');
          setWebsite(data.website || '');
          
          // Set profile image
          if (data.profile_picture) {
            setProfileImageUri(buildStorageUrl(data.profile_picture));
          } else {
            setProfileImageUri('https://picsum.photos/200/200?random=profile');
          }
        }
      } catch (error) {
        console.error('Error loading user data:', error);
        Alert.alert('Error', 'Failed to load user data');
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, []);

  const handleUploadProfileImage = async () => {
    if (!selectedImageForUpload) {
      return;
    }

    setIsUploadingImage(true);
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        Alert.alert('Error', 'Authentication token not found. Please sign in again.');
        setIsUploadingImage(false);
        return;
      }

      // Create FormData for multipart/form-data
      const formData = new FormData();
      
      // Get file name and type from URI
      const uriParts = selectedImageForUpload.split('.');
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
      
      // Prepare image URI for FormData
      let imageUri = selectedImageForUpload;
      if (Platform.OS === 'ios') {
        imageUri = selectedImageForUpload.replace('file://', '');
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
      const response = await fetchWithAuth(buildApiUrl('/user/profile_image/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        // Update stored user data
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

        // Update profile image URI
        if (data.profile_picture) {
          setProfileImageUri(buildStorageUrl(data.profile_picture));
        }
        
        setSelectedImageForUpload(null);
        setIsUploadingImage(false);
        Alert.alert('Success', 'Profile picture updated successfully');
      } else {
        setIsUploadingImage(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsUploadingImage(false);
      console.error('Profile image upload error:', error);
      Alert.alert('Error', 'Unable to upload image. Please check your internet connection and try again.');
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        Alert.alert('Error', 'Authentication token not found. Please sign in again.');
        setIsSaving(false);
        return;
      }

      // Split displayName into first_name and last_name
      const nameParts = displayName.trim().split(' ');
      const firstNameValue = nameParts[0] || '';
      const lastNameValue = nameParts.slice(1).join(' ') || '';

      // Prepare request body
      const requestBody: any = {
        user_name: username.trim(),
        first_name: firstNameValue,
        last_name: lastNameValue,
      };

      // Add bio and website if they have values
      if (bio.trim()) {
        requestBody.bio = bio.trim();
      }
      
      if (website.trim()) {
        requestBody.website = website.trim();
      }

      // Make API call to update profile
      const response = await fetchWithAuth(buildApiUrl('api/user/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (response.ok) {
        // Update stored user data with the response data
        try {
          const existingUserData = await AsyncStorage.getItem('userData');
          let updatedUserData;
          if (existingUserData) {
            const userData = JSON.parse(existingUserData);
            updatedUserData = {
              ...userData,
              ...data, // Merge with response data which has the latest values
            };
          } else {
            updatedUserData = data;
          }
          await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
        } catch (storageError) {
          console.error('Error updating user data:', storageError);
        }

        setIsSaving(false);
        Alert.alert('Success', 'Profile updated successfully');
        
        // Navigate back - useFocusEffect in profile page will trigger and fetch fresh data
        router.back();
      } else {
        setIsSaving(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsSaving(false);
      console.error('Profile update error:', error);
      Alert.alert('Error', 'Unable to update profile. Please check your internet connection and try again.');
    }
  };

  const pickImage = async () => {
    // Request permission to access media library
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission required', 'Permission to access the media library is required.');
      return;
    }

    // Launch image picker
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedImageForUpload(result.assets[0].uri);
      setProfileImageUri(result.assets[0].uri); // Preview the selected image
    }
  };

  const navBarHeight = Platform.OS === 'ios' ? 40 + insets.bottom : 30 + insets.bottom;

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    cancelText: { color: isDark ? '#fff' : '#000' },
    headerTitle: { color: isDark ? '#fff' : '#000' },
    content: { backgroundColor: isDark ? '#000' : '#fff' },
    profileImageSection: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    changePhotoText: { color: isDark ? '#20D5EC' : '#20D5EC' },
    inputCard: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    label: { color: isDark ? '#fff' : '#000' },
    input: {
      borderColor: isDark ? '#333' : '#e0e0e0',
      color: isDark ? '#fff' : '#000',
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
    },
    charCount: { color: isDark ? '#666' : '#999' },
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
          <Pressable onPress={() => router.back()} style={styles.cancelButton}>
            <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
          </Pressable>
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Edit Profile</Text>
          <Pressable onPress={handleSave} style={styles.saveButton} disabled={isSaving || isUploadingImage}>
            {isSaving ? (
              <ActivityIndicator size="small" color="#20D5EC" />
            ) : (
              <Text style={styles.saveText}>Done</Text>
            )}
          </Pressable>
        </View>

        <ScrollView 
          style={[styles.content, dynamicStyles.content]} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: navBarHeight + 20 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Profile Image Section */}
          <View style={[styles.profileImageSection, dynamicStyles.profileImageSection]}>
            {isLoading ? (
              <ActivityIndicator size="large" color={isDark ? '#fff' : '#000'} />
            ) : (
              <>
                <Pressable onPress={pickImage} style={styles.profileImageContainer} disabled={isUploadingImage}>
                  <Image 
                    source={{ uri: selectedImageForUpload || profileImageUri }}
                    style={styles.profileImage}
                  />
                  <View style={styles.editImageButton}>
                    <Ionicons name="camera" size={18} color="#fff" />
                  </View>
                </Pressable>
                {selectedImageForUpload && (
                  <Pressable 
                    onPress={handleUploadProfileImage} 
                    style={styles.uploadImageButton}
                    disabled={isUploadingImage}
                  >
                    {isUploadingImage ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.uploadImageText}>Upload Photo</Text>
                    )}
                  </Pressable>
                )}
                <Pressable onPress={pickImage} style={styles.changePhotoButton} disabled={isUploadingImage}>
                  <Text style={[styles.changePhotoText, dynamicStyles.changePhotoText]}>
                    {selectedImageForUpload ? 'Change Photo' : 'Change Profile Photo'}
                  </Text>
                </Pressable>
              </>
            )}
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            {/* Name Input Card */}
            <View style={[styles.inputCard, dynamicStyles.inputCard]}>
              <Text style={[styles.label, dynamicStyles.label]}>Name</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input]}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Enter your name"
                placeholderTextColor={isDark ? '#666' : '#999'}
              />
            </View>

            {/* Username Input Card */}
            <View style={[styles.inputCard, dynamicStyles.inputCard]}>
              <Text style={[styles.label, dynamicStyles.label]}>Username</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input]}
                value={username}
                onChangeText={setUsername}
                placeholder="Enter username"
                placeholderTextColor={isDark ? '#666' : '#999'}
                autoCapitalize="none"
              />
            </View>

            {/* Bio Input Card */}
            <View style={[styles.inputCard, dynamicStyles.inputCard]}>
              <Text style={[styles.label, dynamicStyles.label]}>Bio</Text>
              <TextInput
                style={[styles.input, styles.bioInput, dynamicStyles.input]}
                value={bio}
                onChangeText={setBio}
                placeholder="Tell us about yourself"
                placeholderTextColor={isDark ? '#666' : '#999'}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={150}
              />
              <Text style={[styles.charCount, dynamicStyles.charCount]}>{bio.length}/150</Text>
            </View>

            {/* Website Input Card */}
            <View style={[styles.inputCard, dynamicStyles.inputCard]}>
              <Text style={[styles.label, dynamicStyles.label]}>Website</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input]}
                value={website}
                onChangeText={setWebsite}
                placeholder="Add website"
                placeholderTextColor={isDark ? '#666' : '#999'}
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>

            {/* Email Input Card */}
            <View style={[styles.inputCard, dynamicStyles.inputCard]}>
              <Text style={[styles.label, dynamicStyles.label]}>Email</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input, styles.readOnlyInput]}
                value={email}
                editable={false}
                placeholder="Enter email"
                placeholderTextColor={isDark ? '#666' : '#999'}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>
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
  cancelButton: {
    padding: 4,
    width: 40,
    alignItems: 'flex-start',
  },
  cancelText: {
    fontSize: 16,
    color: '#000',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  saveButton: {
    padding: 4,
    minWidth: 50,
    alignItems: 'flex-end',
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#20D5EC',
  },
  content: {
    flex: 1,
  },
  profileImageSection: {
    alignItems: 'center',
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#20D5EC',
  },
  editImageButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#20D5EC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  changePhotoButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  changePhotoText: {
    fontSize: 15,
    color: '#20D5EC',
    fontWeight: '600',
  },
  formSection: {
    padding: 20,
    gap: 16,
  },
  inputCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#000',
    backgroundColor: '#fff',
  },
  bioInput: {
    minHeight: 100,
    paddingTop: 12,
  },
  charCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 6,
  },
  readOnlyInput: {
    opacity: 0.6,
  },
  uploadImageButton: {
    backgroundColor: '#20D5EC',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  uploadImageText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});
