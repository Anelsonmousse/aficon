import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [displayName, setDisplayName] = useState('Africon User');
  const [username, setUsername] = useState('Africon_user');
  const [bio, setBio] = useState('Digital Creator 🎬\nFollow for daily content!\n📧: contact@example.com');
  const [website, setWebsite] = useState('');
  const [email, setEmail] = useState('contact@example.com');
  const [profileImageUri, setProfileImageUri] = useState<string>('https://picsum.photos/200/200?random=profile');

  const handleSave = () => {
    // Save profile changes
    console.log('Saving profile:', { displayName, username, bio, website, email, profileImageUri });
    router.back();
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
      setProfileImageUri(result.assets[0].uri);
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
          <Pressable onPress={handleSave} style={styles.saveButton}>
            <Text style={styles.saveText}>Done</Text>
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
            <Pressable onPress={pickImage} style={styles.profileImageContainer}>
              <Image 
                source={{ uri: profileImageUri }}
                style={styles.profileImage}
              />
              <View style={styles.editImageButton}>
                <Ionicons name="camera" size={18} color="#fff" />
              </View>
            </Pressable>
            <Pressable onPress={pickImage} style={styles.changePhotoButton}>
              <Text style={[styles.changePhotoText, dynamicStyles.changePhotoText]}>Change Profile Photo</Text>
            </Pressable>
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
});
