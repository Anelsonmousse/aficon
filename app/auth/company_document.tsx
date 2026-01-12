import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SelectedDocument {
  uri: string;
  name: string;
  mimeType: string | null;
}

export default function CompanyDocument() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [selectedDoc, setSelectedDoc] = useState<SelectedDocument | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    docPlaceholder: {
      backgroundColor: isDark ? '#1a1a1a' : '#f0f0f0',
      borderColor: isDark ? '#333' : '#ddd',
    },
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedDoc({
          uri: asset.uri,
          name: asset.name || 'document.pdf',
          mimeType: asset.mimeType || 'application/pdf',
        });
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document. Please try again.');
    }
  };

  const handleUpload = async () => {
    if (!selectedDoc) {
      Alert.alert('No Document', 'Please select a document first');
      return;
    }

    setIsUploading(true);
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        Alert.alert('Error', 'Authentication token not found. Please sign in again.');
        router.push('/auth/sign_in');
        setIsUploading(false);
        return;
      }
      
      // Create FormData for multipart/form-data
      const formData = new FormData();
      
      // Prepare document URI for FormData (handle platform differences)
      let docUri = selectedDoc.uri;
      if (Platform.OS === 'ios') {
        // iOS may need the file:// prefix removed
        docUri = selectedDoc.uri.replace('file://', '');
      }
      
      // Add document to FormData
      formData.append('doc', {
        uri: docUri,
        type: selectedDoc.mimeType || 'application/pdf',
        name: selectedDoc.name || 'company_document.pdf',
      } as any);

      // Make API call
      const response = await fetchWithAuth(buildApiUrl('/api/user/sponsor/doc'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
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
        const errorMsg = typeof data === 'string' ? data : (data.detail || data.message || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsUploading(false);
      console.error('Company document upload error:', error);
      Alert.alert('Error', 'Unable to upload document. Please check your internet connection and try again.');
    }
  };

  const documentName = selectedDoc?.name || null;

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, dynamicStyles.title]}>Upload Company Document</Text>
        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          Upload a document that shows your company is registered (e.g., business registration certificate, DUNS certificate, etc.)
        </Text>

        <TouchableOpacity style={styles.docContainer} onPress={pickDocument} disabled={isUploading}>
          <View style={[styles.docPlaceholder, dynamicStyles.docPlaceholder]}>
            <MaterialIcons name="description" size={48} color={isDark ? '#999' : '#666'} />
            {documentName && (
              <Text style={[styles.docName, dynamicStyles.title]} numberOfLines={2}>
                {documentName}
              </Text>
            )}
            {!documentName && (
              <Text style={[styles.docPlaceholderText, dynamicStyles.subtitle]}>
                Tap to select PDF document
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {documentName && (
          <TouchableOpacity 
            style={styles.changeDocButton}
            onPress={pickDocument}
            disabled={isUploading}
          >
            <Text style={styles.changeDocText}>Change Document</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity 
          style={[
            styles.uploadButton, 
            (!documentName || isUploading) && styles.uploadButtonDisabled
          ]} 
          onPress={handleUpload}
          disabled={!documentName || isUploading}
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
    lineHeight: 22,
  },
  docContainer: {
    marginBottom: 20,
    width: '100%',
  },
  docPlaceholder: {
    width: '100%',
    minHeight: 200,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    padding: 20,
  },
  docName: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
    textAlign: 'center',
    maxWidth: '90%',
  },
  docPlaceholderText: {
    fontSize: 14,
    color: '#666',
    marginTop: 12,
    textAlign: 'center',
  },
  changeDocButton: {
    marginBottom: 30,
  },
  changeDocText: {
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
