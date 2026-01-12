import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Country list (same as used in sponsor_info.tsx)
const countries = [
  'Algeria', 'Angola', 'Benin', 'Botswana', 'Burkina Faso', 'Burundi',
  'Cape Verde', 'Cameroon', 'Central African Republic', 'Chad', 'Comoros',
  'Congo', 'DR Congo', 'Ivory Coast', 'Djibouti', 'Egypt', 'Equatorial Guinea',
  'Eritrea', 'Eswatini', 'Ethiopia', 'Gabon', 'Gambia', 'Ghana', 'Guinea',
  'Guinea-Bissau', 'Kenya', 'Lesotho', 'Liberia', 'Libya', 'Madagascar',
  'Malawi', 'Mali', 'Mauritania', 'Mauritius', 'Morocco', 'Mozambique',
  'Namibia', 'Niger', 'Nigeria', 'Rwanda', 'São Tomé and Príncipe', 'Senegal',
  'Seychelles', 'Sierra Leone', 'Somalia', 'South Africa', 'South Sudan',
  'Sudan', 'Tanzania', 'Togo', 'Tunisia', 'Uganda', 'Zambia', 'Zimbabwe',
];

export default function SponsorEditProfile() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyContactNumber, setCompanyContactNumber] = useState('');
  const [companyCountry, setCompanyCountry] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const dynamicStyles = getDynamicStyles(isDark);

  useEffect(() => {
    fetchSponsorProfile();
  }, []);

  const fetchSponsorProfile = async () => {
    try {
      setIsLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.replace('/auth/sign_in');
        return;
      }

      const response = await fetchWithAuth(buildApiUrl('/user/me/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCompanyName(data.company_name || '');
        setCompanyAddress(data.company_address || '');
        setCompanyContactNumber(data.company_contact_number || '');
        setCompanyCountry(data.company_country || '');
        setCompanyWebsite(data.company_website || '');
      }
    } catch (error) {
      console.error('Error fetching sponsor profile:', error);
      Alert.alert('Error', 'Failed to load profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Validate website URL format
  const isValidWebsite = (url: string): boolean => {
    if (!url.trim()) return true; // Website is optional
    const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
    return urlPattern.test(url);
  };

  // Validate phone number (basic validation)
  const isValidPhoneNumber = (phone: string): boolean => {
    if (!phone.trim()) return false;
    // Allow digits, spaces, dashes, parentheses, and plus sign
    const phonePattern = /^[\d\s\-\+\(\)]+$/;
    return phonePattern.test(phone) && phone.replace(/\D/g, '').length >= 8;
  };

  const isFormValid = (): boolean => {
    return (
      companyName.trim().length > 0 &&
      companyAddress.trim().length > 0 &&
      isValidPhoneNumber(companyContactNumber) &&
      companyCountry.trim().length > 0 &&
      isValidWebsite(companyWebsite)
    );
  };

  const handleSubmit = async () => {
    if (!isFormValid()) {
      Alert.alert('Validation Error', 'Please fill in all required fields correctly.');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        Alert.alert('Error', 'Session expired. Please sign in again.');
        router.replace('/auth/sign_in');
        return;
      }

      const response = await fetchWithAuth(buildApiUrl('/user/me/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          company_name: companyName.trim(),
          company_address: companyAddress.trim(),
          company_contact_number: companyContactNumber.trim(),
          company_country: companyCountry.trim(),
          company_website: companyWebsite.trim() || null,
        }),
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('Error parsing response:', jsonError);
        throw new Error('Failed to parse response');
      }

      if (response.ok) {
        // Update stored user data
        try {
          const existingUserData = await AsyncStorage.getItem('userData');
          if (existingUserData) {
            const userData = JSON.parse(existingUserData);
            const updatedUserData = {
              ...userData,
              company_name: companyName.trim(),
              company_address: companyAddress.trim(),
              company_contact_number: companyContactNumber.trim(),
              company_country: companyCountry.trim(),
              company_website: companyWebsite.trim() || null,
            };
            await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
          }
        } catch (storageError) {
          console.error('Error updating user data:', storageError);
        }

        setIsSubmitting(false);
        Alert.alert('Success', 'Profile updated successfully!', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        setIsSubmitting(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsSubmitting(false);
      console.error('Sponsor profile update error:', error);
      Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D5EC" />
          <Text style={[styles.loadingText, dynamicStyles.loadingText]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Edit Company Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.content}>
            <Text style={[styles.title, dynamicStyles.title]}>Company Information</Text>
            <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
              Update your company details below.
            </Text>

            <View style={styles.formContainer}>
              <Text style={[styles.label, dynamicStyles.label]}>Company Name *</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input]}
                placeholder="Enter company name"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={companyName}
                onChangeText={setCompanyName}
                autoCapitalize="words"
                editable={!isSubmitting}
              />

              <Text style={[styles.label, dynamicStyles.label]}>Company Address *</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input, styles.textArea]}
                placeholder="Enter company address"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={companyAddress}
                onChangeText={setCompanyAddress}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                autoCapitalize="words"
                editable={!isSubmitting}
              />

              <Text style={[styles.label, dynamicStyles.label]}>Company Contact Number *</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input]}
                placeholder="Enter contact number"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={companyContactNumber}
                onChangeText={setCompanyContactNumber}
                keyboardType="phone-pad"
                editable={!isSubmitting}
              />
              {companyContactNumber.trim() && !isValidPhoneNumber(companyContactNumber) && (
                <Text style={styles.errorText}>Please enter a valid phone number</Text>
              )}

              <Text style={[styles.label, dynamicStyles.label]}>Company Country *</Text>
              <TouchableOpacity
                style={[styles.input, dynamicStyles.input, styles.pickerButton]}
                onPress={() => setShowCountryPicker(!showCountryPicker)}
                disabled={isSubmitting}
              >
                <Text style={[styles.pickerText, dynamicStyles.pickerText, !companyCountry && styles.placeholderText]}>
                  {companyCountry || 'Select country'}
                </Text>
                <MaterialIcons name="arrow-drop-down" size={24} color={isDark ? '#999' : '#666'} />
              </TouchableOpacity>

              {showCountryPicker && (
                <View style={[styles.countryPicker, dynamicStyles.countryPicker]}>
                  <ScrollView style={styles.countryList} nestedScrollEnabled>
                    {countries.map((country) => (
                      <TouchableOpacity
                        key={country}
                        style={[styles.countryOption, dynamicStyles.countryOption]}
                        onPress={() => {
                          setCompanyCountry(country);
                          setShowCountryPicker(false);
                        }}
                      >
                        <Text style={[styles.countryOptionText, dynamicStyles.countryOptionText]}>{country}</Text>
                        {companyCountry === country && (
                          <MaterialIcons name="check" size={20} color="#20D5EC" />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              <Text style={[styles.label, dynamicStyles.label]}>Company Website</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input]}
                placeholder="https://example.com (optional)"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={companyWebsite}
                onChangeText={setCompanyWebsite}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isSubmitting}
              />
              {companyWebsite.trim() && !isValidWebsite(companyWebsite) && (
                <Text style={styles.errorText}>Please enter a valid website URL</Text>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.submitButton,
                (!isFormValid() || isSubmitting) && styles.submitButtonDisabled
              ]}
              onPress={handleSubmit}
              disabled={!isFormValid() || isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.submitButtonText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 30,
    lineHeight: 20,
  },
  formContainer: {
    marginBottom: 30,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
    color: '#000',
  },
  textArea: {
    minHeight: 80,
    paddingTop: 14,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerText: {
    fontSize: 16,
    color: '#000',
    flex: 1,
  },
  placeholderText: {
    color: '#999',
  },
  countryPicker: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
    maxHeight: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  countryList: {
    maxHeight: 200,
  },
  countryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  countryOptionText: {
    fontSize: 16,
    color: '#000',
  },
  errorText: {
    fontSize: 12,
    color: '#ff3b30',
    marginTop: 4,
    marginBottom: 4,
  },
  submitButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 'auto',
    marginBottom: 20,
  },
  submitButtonDisabled: {
    backgroundColor: '#20D5EC',
    opacity: 0.5,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
});

const getDynamicStyles = (isDark: boolean) => StyleSheet.create({
  container: {
    backgroundColor: isDark ? '#000' : '#fff',
  },
  header: {
    borderBottomColor: isDark ? '#333' : '#f0f0f0',
  },
  headerTitle: {
    color: isDark ? '#fff' : '#000',
  },
  title: {
    color: isDark ? '#fff' : '#000',
  },
  subtitle: {
    color: isDark ? '#999' : '#666',
  },
  label: {
    color: isDark ? '#fff' : '#000',
  },
  input: {
    borderColor: isDark ? '#333' : '#ddd',
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    color: isDark ? '#fff' : '#000',
  },
  pickerText: {
    color: isDark ? '#fff' : '#000',
  },
  countryPicker: {
    borderColor: isDark ? '#333' : '#ddd',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  countryOption: {
    borderBottomColor: isDark ? '#333' : '#f0f0f0',
  },
  countryOptionText: {
    color: isDark ? '#fff' : '#000',
  },
  loadingText: {
    color: isDark ? '#999' : '#666',
  },
});


