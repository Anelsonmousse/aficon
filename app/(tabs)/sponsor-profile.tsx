import { buildApiUrl, buildStorageUrl, fetchWithAuth } from '@/constants/api';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

interface SponsorData {
  id: number;
  username: string;
  email: string;
  company_name: string;
  company_address: string;
  company_contact_number: string;
  company_country: string;
  company_website: string | null;
  profile_picture: string | null;
}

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

export default function SponsorProfileScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  
  const [sponsorData, setSponsorData] = useState<SponsorData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  // Form fields
  const [companyName, setCompanyName] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyContactNumber, setCompanyContactNumber] = useState('');
  const [companyCountry, setCompanyCountry] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const dynamicStyles = getDynamicStyles(isDark);

  useEffect(() => {
    fetchSponsorData();
  }, []);

  const fetchSponsorData = async () => {
    try {
      setIsLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.replace('/auth/sign_in');
        return;
      }

      const response = await fetchWithAuth(buildApiUrl('/api/user/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSponsorData(data);
        setCompanyName(data.username || '');
        setCompanyAddress(data.address || '');
        setCompanyContactNumber(data.phone || '');
        setCompanyCountry(data.country || '');
        setCompanyWebsite(data.website || '');
      }
    } catch (error) {
      console.error('Error fetching sponsor data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!companyName.trim() || !companyAddress.trim() || !companyContactNumber.trim() || !companyCountry.trim()) {
      Alert.alert('Validation Error', 'Please fill in all required fields.');
      return;
    }

    setIsSaving(true);
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.replace('/auth/sign_in');
        return;
      }

      const payload = {
        username: companyName.trim(),
        address: companyAddress.trim(),
        phone: companyContactNumber.trim(),
        country: companyCountry.trim(),
        website: companyWebsite.trim() || null,
      };

      console.log('Sponsor Profile - Sending to backend:', JSON.stringify(payload, null, 2));

      const response = await fetchWithAuth(buildApiUrl('/api/user/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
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
              ...payload,
            };
            await AsyncStorage.setItem('userData', JSON.stringify(updatedUserData));
          }
        } catch (storageError) {
          console.error('Error updating user data:', storageError);
        }

        setIsEditing(false);
        fetchSponsorData();
        Alert.alert('Success', 'Profile updated successfully');
      } else {
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      console.error('Error saving sponsor profile:', error);
      Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Call logout API endpoint
      try {
        await fetchWithAuth(buildApiUrl('/api/user/logout/'), {
          method: 'POST',
          headers: {
            'accept': 'application/json',
          },
        });
      } catch (logoutError) {
        // Continue with logout even if API call fails
        console.error('Error calling logout API:', logoutError);
      }
      
      // Clear all AsyncStorage data
      await AsyncStorage.clear();
      router.replace('/auth/sign_in');
    } catch (error) {
      console.error('Error during logout:', error);
      // Still navigate to sign in even if clearing fails
      router.replace('/auth/sign_in');
    }
  };

  const isValidWebsite = (url: string): boolean => {
    if (!url.trim()) return true;
    const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
    return urlPattern.test(url);
  };

  const isValidPhoneNumber = (phone: string): boolean => {
    if (!phone.trim()) return false;
    const phonePattern = /^[\d\s\-\+\(\)]+$/;
    return phonePattern.test(phone) && phone.replace(/\D/g, '').length >= 8;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, dynamicStyles.container]}>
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
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Company Profile</Text>
        <TouchableOpacity onPress={() => setShowMenuModal(true)} style={styles.menuButton}>
          <Ionicons name="ellipsis-horizontal" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Picture Section */}
        <View style={styles.profilePictureSection}>
          <View style={styles.profilePictureContainer}>
            {sponsorData?.profile_picture ? (
              <Image 
                source={{ uri: buildStorageUrl(sponsorData.profile_picture) }}
                style={styles.profilePicture}
              />
            ) : (
              <View style={[styles.profilePicturePlaceholder, dynamicStyles.profilePicturePlaceholder]}>
                <Ionicons name="business-outline" size={48} color={isDark ? '#666' : '#999'} />
              </View>
            )}
          </View>
          <Text style={[styles.companyName, dynamicStyles.companyName]}>
            {sponsorData?.username || companyName || 'Company Name'}
          </Text>
        </View>

        {/* Company Information */}
        <View style={[styles.section, dynamicStyles.section]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Company Information</Text>
            {!isEditing && (
              <TouchableOpacity onPress={() => setIsEditing(true)} style={styles.editButton}>
                <Ionicons name="create-outline" size={20} color="#20D5EC" />
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>

          {isEditing ? (
            <View style={styles.formContainer}>
              <Text style={[styles.label, dynamicStyles.label]}>Company Name *</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input]}
                placeholder="Enter company name"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={companyName}
                onChangeText={setCompanyName}
                autoCapitalize="words"
                editable={!isSaving}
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
                editable={!isSaving}
              />

              <Text style={[styles.label, dynamicStyles.label]}>Company Contact Number *</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input]}
                placeholder="Enter contact number"
                placeholderTextColor={isDark ? '#666' : '#999'}
                value={companyContactNumber}
                onChangeText={setCompanyContactNumber}
                keyboardType="phone-pad"
                editable={!isSaving}
              />
              {companyContactNumber.trim() && !isValidPhoneNumber(companyContactNumber) && (
                <Text style={styles.errorText}>Please enter a valid phone number</Text>
              )}

              <Text style={[styles.label, dynamicStyles.label]}>Company Country *</Text>
              <TouchableOpacity
                style={[styles.input, dynamicStyles.input, styles.pickerButton]}
                onPress={() => setShowCountryPicker(!showCountryPicker)}
                disabled={isSaving}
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
                editable={!isSaving}
              />
              {companyWebsite.trim() && !isValidWebsite(companyWebsite) && (
                <Text style={styles.errorText}>Please enter a valid website URL</Text>
              )}

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.cancelButton, dynamicStyles.cancelButton]}
                  onPress={() => {
                    setIsEditing(false);
                    setCompanyName(sponsorData?.username || '');
                    setCompanyAddress(sponsorData?.address || '');
                    setCompanyContactNumber(sponsorData?.phone || '');
                    setCompanyCountry(sponsorData?.country || '');
                    setCompanyWebsite(sponsorData?.website || '');
                  }}
                  disabled={isSaving}
                >
                  <Text style={[styles.cancelButtonText, dynamicStyles.cancelButtonText]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                  onPress={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Text style={styles.saveButtonText}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.infoContainer}>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, dynamicStyles.infoLabel]}>Company Name</Text>
                <Text style={[styles.infoValue, dynamicStyles.infoValue]}>
                  {sponsorData?.username || 'Not set'}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, dynamicStyles.infoLabel]}>Address</Text>
                <Text style={[styles.infoValue, dynamicStyles.infoValue]}>
                  {sponsorData?.address || 'Not set'}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, dynamicStyles.infoLabel]}>Contact Number</Text>
                <Text style={[styles.infoValue, dynamicStyles.infoValue]}>
                  {sponsorData?.phone || 'Not set'}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, dynamicStyles.infoLabel]}>Country</Text>
                <Text style={[styles.infoValue, dynamicStyles.infoValue]}>
                  {sponsorData?.country || 'Not set'}
                </Text>
              </View>
              {sponsorData?.website && (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, dynamicStyles.infoLabel]}>Website</Text>
                  <Text style={[styles.infoValue, dynamicStyles.infoValue]}>
                    {sponsorData.website}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <View style={[styles.section, dynamicStyles.section]}>
          <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Quick Actions</Text>
          <TouchableOpacity 
            style={[styles.actionCard, dynamicStyles.actionCard]}
            onPress={() => router.push({ pathname: '/sponsor/dashboard' as any })}
          >
            <Ionicons name="bar-chart-outline" size={24} color="#20D5EC" />
            <Text style={[styles.actionText, dynamicStyles.actionText]}>Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionCard, dynamicStyles.actionCard]}
            onPress={() => router.push({ pathname: '/sponsor/plans' as any })}
          >
            <Ionicons name="calendar-outline" size={24} color="#20D5EC" />
            <Text style={[styles.actionText, dynamicStyles.actionText]}>Manage Plans</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionCard, dynamicStyles.actionCard]}
            onPress={() => router.push({ pathname: '/sponsor/analytics' as any })}
          >
            <Ionicons name="analytics-outline" size={24} color="#20D5EC" />
            <Text style={[styles.actionText, dynamicStyles.actionText]}>View Analytics</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Menu Modal */}
      <Modal
        visible={showMenuModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMenuModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowMenuModal(false)}
        >
          <View style={[styles.menuModal, dynamicStyles.menuModal]}>
            <TouchableOpacity 
              style={[styles.menuItem, dynamicStyles.menuItem]}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/sponsor/edit-profile' as any });
              }}
            >
              <Ionicons name="create-outline" size={20} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Edit Company Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.menuItem, dynamicStyles.menuItem]}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/sponsor/plans' as any });
              }}
            >
              <Ionicons name="calendar-outline" size={20} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Manage Plans</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.menuItem, dynamicStyles.menuItem]}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/sponsor/analytics' as any });
              }}
            >
              <Ionicons name="analytics-outline" size={20} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Analytics</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.menuItem, dynamicStyles.menuItem]}
              onPress={() => {
                setShowMenuModal(false);
                router.push({ pathname: '/sponsor/dashboard' as any });
              }}
            >
              <Ionicons name="bar-chart-outline" size={20} color={isDark ? '#fff' : '#000'} />
              <Text style={[styles.menuItemText, dynamicStyles.menuItemText]}>Dashboard</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.menuItem, dynamicStyles.menuItem, styles.menuItemDanger]}
              onPress={() => {
                setShowMenuModal(false);
                setShowLogoutModal(true);
              }}
            >
              <Ionicons name="log-out-outline" size={20} color="#ff3b30" />
              <Text style={[styles.menuItemText, styles.menuItemTextDanger]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.confirmModal, dynamicStyles.confirmModal]}>
            <Text style={[styles.confirmTitle, dynamicStyles.confirmTitle]}>Logout</Text>
            <Text style={[styles.confirmText, dynamicStyles.confirmText]}>
              Are you sure you want to logout?
            </Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmButtonCancel, dynamicStyles.confirmButtonCancel]}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={[styles.confirmButtonText, dynamicStyles.confirmButtonText]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmButtonConfirm]}
                onPress={handleLogout}
              >
                <Text style={styles.confirmButtonTextConfirm}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  menuButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  profilePictureSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  profilePictureContainer: {
    marginBottom: 12,
  },
  profilePicture: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  profilePicturePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  companyName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editButtonText: {
    color: '#20D5EC',
    fontSize: 14,
    fontWeight: '600',
  },
  formContainer: {
    gap: 16,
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
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#20D5EC',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  infoContainer: {
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  infoValue: {
    fontSize: 14,
    color: '#000',
    flex: 1,
    textAlign: 'right',
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 12,
    backgroundColor: '#fff',
    gap: 12,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    width: '80%',
    maxWidth: 300,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuItemDanger: {
    borderBottomWidth: 0,
  },
  menuItemText: {
    fontSize: 16,
    color: '#000',
  },
  menuItemTextDanger: {
    color: '#ff3b30',
  },
  confirmModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '80%',
    maxWidth: 400,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
  },
  confirmText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
  },
  confirmButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  confirmButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  confirmButtonCancel: {
    backgroundColor: '#f5f5f5',
  },
  confirmButtonConfirm: {
    backgroundColor: '#ff3b30',
  },
  confirmButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmButtonTextConfirm: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

const getDynamicStyles = (isDark: boolean) => StyleSheet.create({
  container: {
    backgroundColor: isDark ? '#000' : '#fff',
  },
  loadingText: {
    color: isDark ? '#fff' : '#000',
  },
  header: {
    borderBottomColor: isDark ? '#333' : '#f0f0f0',
  },
  headerTitle: {
    color: isDark ? '#fff' : '#000',
  },
  section: {},
  sectionTitle: {
    color: isDark ? '#fff' : '#000',
  },
  profilePicturePlaceholder: {
    backgroundColor: isDark ? '#1a1a1a' : '#f0f0f0',
  },
  companyName: {
    color: isDark ? '#fff' : '#000',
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
  cancelButton: {
    borderColor: isDark ? '#333' : '#ddd',
  },
  cancelButtonText: {
    color: isDark ? '#999' : '#666',
  },
  infoLabel: {
    color: isDark ? '#999' : '#666',
  },
  infoValue: {
    color: isDark ? '#fff' : '#000',
  },
  actionCard: {
    borderColor: isDark ? '#333' : '#e0e0e0',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  actionText: {
    color: isDark ? '#fff' : '#000',
  },
  menuModal: {
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  menuItem: {
    borderBottomColor: isDark ? '#333' : '#f0f0f0',
  },
  menuItemText: {
    color: isDark ? '#fff' : '#000',
  },
  confirmModal: {
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  confirmTitle: {
    color: isDark ? '#fff' : '#000',
  },
  confirmText: {
    color: isDark ? '#999' : '#666',
  },
  confirmButtonCancel: {
    backgroundColor: isDark ? '#2a2a2a' : '#f5f5f5',
  },
  confirmButtonText: {
    color: isDark ? '#fff' : '#666',
  },
});

