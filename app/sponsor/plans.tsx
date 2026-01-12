import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

interface Category {
  id: number;
  name: string;
}

interface SponsorPlan {
  id: number;
  plan_type: 'monthly' | 'competition';
  duration_months?: number;
  competition_timeframe?: string;
  ad_type?: 'category' | 'home_feed';
  category_id?: number;
  category_name?: string;
  status: 'active' | 'expired' | 'pending';
  start_date: string;
  end_date?: string;
}

export default function SponsorPlans() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  
  const [plans, setPlans] = useState<SponsorPlan[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddPlanModal, setShowAddPlanModal] = useState(false);
  const [planType, setPlanType] = useState<'monthly' | 'competition'>('monthly');
  const [durationMonths, setDurationMonths] = useState('1');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [adType, setAdType] = useState<'category' | 'home_feed'>('home_feed');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  const dynamicStyles = getDynamicStyles(isDark);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.replace('/auth/sign_in');
        return;
      }

      // Fetch existing plans
      const plansResponse = await fetchWithAuth(buildApiUrl('/sponsor/plans/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (plansResponse.ok) {
        const plansData = await plansResponse.json();
        setPlans(plansData.data || []);
      }

      // Fetch categories for competition plans
      const categoriesResponse = await fetchWithAuth(buildApiUrl('/api/categories/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (categoriesResponse.ok) {
        const categoriesData = await categoriesResponse.json();
        setCategories(categoriesData.data || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Failed to load data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPlan = async () => {
    // Validate: max 2 plans
    const activePlans = plans.filter(p => p.status === 'active' || p.status === 'pending');
    if (activePlans.length >= 2) {
      Alert.alert('Limit Reached', 'You can have a maximum of 2 active plans.');
      return;
    }

    // Validate form
    if (planType === 'monthly' && (!durationMonths || parseInt(durationMonths) < 1)) {
      Alert.alert('Validation Error', 'Please enter a valid duration (at least 1 month).');
      return;
    }

    if (planType === 'competition' && adType === 'category' && !selectedCategory) {
      Alert.alert('Validation Error', 'Please select a category for category-specific ads.');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        router.replace('/auth/sign_in');
        return;
      }

      const requestBody: any = {
        plan_type: planType,
      };

      if (planType === 'monthly') {
        requestBody.duration_months = parseInt(durationMonths);
      } else {
        requestBody.ad_type = adType;
        if (adType === 'category' && selectedCategory) {
          requestBody.category_id = selectedCategory;
        }
      }

      const response = await fetchWithAuth(buildApiUrl('/sponsor/plans/'), {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        throw new Error('Failed to parse response');
      }

      if (response.ok) {
        Alert.alert('Success', 'Plan added successfully!', [
          { text: 'OK', onPress: () => {
            setShowAddPlanModal(false);
            fetchData();
          }}
        ]);
      } else {
        const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      console.error('Error adding plan:', error);
      Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Manage Plans</Text>
        <TouchableOpacity 
          onPress={() => {
            const activePlans = plans.filter(p => p.status === 'active' || p.status === 'pending');
            if (activePlans.length >= 2) {
              Alert.alert('Limit Reached', 'You can have a maximum of 2 active plans.');
            } else {
              setShowAddPlanModal(true);
            }
          }}
        >
          <MaterialIcons name="add" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {plans.length === 0 ? (
          <View style={[styles.emptyCard, dynamicStyles.emptyCard]}>
            <Text style={[styles.emptyText, dynamicStyles.emptyText]}>No plans yet</Text>
            <TouchableOpacity 
              style={styles.addPlanButton}
              onPress={() => setShowAddPlanModal(true)}
            >
              <Text style={styles.addPlanButtonText}>Add Your First Plan</Text>
            </TouchableOpacity>
          </View>
        ) : (
          plans.map((plan) => (
            <View key={plan.id} style={[styles.planCard, dynamicStyles.planCard]}>
              <View style={styles.planHeader}>
                <View>
                  <Text style={[styles.planType, dynamicStyles.planType]}>
                    {plan.plan_type === 'monthly' ? 'Monthly Plan' : 'Competition Sponsorship'}
                  </Text>
                  {plan.plan_type === 'monthly' && plan.duration_months && (
                    <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                      {plan.duration_months} month{plan.duration_months > 1 ? 's' : ''}
                    </Text>
                  )}
                  {plan.plan_type === 'competition' && (
                    <Text style={[styles.planDetail, dynamicStyles.planDetail]}>
                      {plan.ad_type === 'category' 
                        ? `Category: ${plan.category_name || 'N/A'}`
                        : 'Home Feed Ads'
                      }
                    </Text>
                  )}
                </View>
                <View style={[
                  styles.statusBadge,
                  plan.status === 'active' ? styles.statusActive : 
                  plan.status === 'expired' ? styles.statusExpired : styles.statusPending
                ]}>
                  <Text style={styles.statusText}>{plan.status.toUpperCase()}</Text>
                </View>
              </View>
              <View style={styles.planDates}>
                <Text style={[styles.dateText, dynamicStyles.dateText]}>
                  Started: {formatDate(plan.start_date)}
                </Text>
                {plan.end_date && (
                  <Text style={[styles.dateText, dynamicStyles.dateText]}>
                    Ends: {formatDate(plan.end_date)}
                  </Text>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add Plan Modal */}
      <Modal
        visible={showAddPlanModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddPlanModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, dynamicStyles.modalContent]}>
            <View style={[styles.modalHeader, dynamicStyles.modalHeader]}>
              <Text style={[styles.modalTitle, dynamicStyles.modalTitle]}>Add New Plan</Text>
              <TouchableOpacity onPress={() => setShowAddPlanModal(false)}>
                <MaterialIcons name="close" size={24} color={isDark ? '#fff' : '#000'} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.planTypeSelector}>
                <TouchableOpacity
                  style={[
                    styles.planTypeOption,
                    planType === 'monthly' && styles.planTypeOptionActive,
                    dynamicStyles.planTypeOption
                  ]}
                  onPress={() => setPlanType('monthly')}
                >
                  <Text style={[styles.planTypeOptionText, dynamicStyles.planTypeOptionText]}>
                    Monthly Plan
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.planTypeOption,
                    planType === 'competition' && styles.planTypeOptionActive,
                    dynamicStyles.planTypeOption
                  ]}
                  onPress={() => setPlanType('competition')}
                >
                  <Text style={[styles.planTypeOptionText, dynamicStyles.planTypeOptionText]}>
                    Competition Sponsorship
                  </Text>
                </TouchableOpacity>
              </View>

              {planType === 'monthly' && (
                <View style={styles.formGroup}>
                  <Text style={[styles.label, dynamicStyles.label]}>Duration (Months) *</Text>
                  <TextInput
                    style={[styles.input, dynamicStyles.input]}
                    placeholder="Enter duration"
                    placeholderTextColor={isDark ? '#666' : '#999'}
                    value={durationMonths}
                    onChangeText={setDurationMonths}
                    keyboardType="number-pad"
                  />
                </View>
              )}

              {planType === 'competition' && (
                <>
                  <View style={styles.formGroup}>
                    <Text style={[styles.label, dynamicStyles.label]}>Ad Type *</Text>
                    <View style={styles.adTypeSelector}>
                      <TouchableOpacity
                        style={[
                          styles.adTypeOption,
                          adType === 'home_feed' && styles.adTypeOptionActive,
                          dynamicStyles.adTypeOption
                        ]}
                        onPress={() => {
                          setAdType('home_feed');
                          setSelectedCategory(null);
                        }}
                      >
                        <Text style={[styles.adTypeOptionText, dynamicStyles.adTypeOptionText]}>
                          Home Feed
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.adTypeOption,
                          adType === 'category' && styles.adTypeOptionActive,
                          dynamicStyles.adTypeOption
                        ]}
                        onPress={() => setAdType('category')}
                      >
                        <Text style={[styles.adTypeOptionText, dynamicStyles.adTypeOptionText]}>
                          Category
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {adType === 'category' && (
                    <View style={styles.formGroup}>
                      <Text style={[styles.label, dynamicStyles.label]}>Select Category *</Text>
                      <TouchableOpacity
                        style={[styles.input, dynamicStyles.input, styles.pickerButton]}
                        onPress={() => setShowCategoryPicker(!showCategoryPicker)}
                      >
                        <Text style={[styles.pickerText, dynamicStyles.pickerText, !selectedCategory && styles.placeholderText]}>
                          {selectedCategory 
                            ? categories.find(c => c.id === selectedCategory)?.name || 'Select category'
                            : 'Select category'
                          }
                        </Text>
                        <MaterialIcons name="arrow-drop-down" size={24} color={isDark ? '#999' : '#666'} />
                      </TouchableOpacity>

                      {showCategoryPicker && (
                        <View style={[styles.categoryPicker, dynamicStyles.categoryPicker]}>
                          <ScrollView style={styles.categoryList} nestedScrollEnabled>
                            {categories.map((category) => (
                              <TouchableOpacity
                                key={category.id}
                                style={[styles.categoryOption, dynamicStyles.categoryOption]}
                                onPress={() => {
                                  setSelectedCategory(category.id);
                                  setShowCategoryPicker(false);
                                }}
                              >
                                <Text style={[styles.categoryOptionText, dynamicStyles.categoryOptionText]}>
                                  {category.name}
                                </Text>
                                {selectedCategory === category.id && (
                                  <MaterialIcons name="check" size={20} color="#20D5EC" />
                                )}
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      )}
                    </View>
                  )}
                </>
              )}

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  isSubmitting && styles.submitButtonDisabled
                ]}
                onPress={handleAddPlan}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>Add Plan</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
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
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  planCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  planType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  planDetail: {
    fontSize: 14,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#4CAF50',
  },
  statusExpired: {
    backgroundColor: '#999',
  },
  statusPending: {
    backgroundColor: '#FFA500',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  planDates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateText: {
    fontSize: 12,
    color: '#666',
  },
  emptyCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  addPlanButton: {
    backgroundColor: '#20D5EC',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addPlanButtonText: {
    color: '#fff',
    fontSize: 14,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  modalScroll: {
    padding: 16,
  },
  planTypeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  planTypeOption: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  planTypeOptionActive: {
    borderColor: '#20D5EC',
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
  },
  planTypeOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  formGroup: {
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
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
    color: '#000',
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
  categoryPicker: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
    maxHeight: 200,
  },
  categoryList: {
    maxHeight: 200,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  categoryOptionText: {
    fontSize: 16,
    color: '#000',
  },
  adTypeSelector: {
    flexDirection: 'row',
    gap: 12,
  },
  adTypeOption: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  adTypeOptionActive: {
    borderColor: '#20D5EC',
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
  },
  adTypeOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  submitButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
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
  planCard: {
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    borderColor: isDark ? '#333' : '#e0e0e0',
  },
  planType: {
    color: isDark ? '#fff' : '#000',
  },
  planDetail: {
    color: isDark ? '#999' : '#666',
  },
  dateText: {
    color: isDark ? '#999' : '#666',
  },
  emptyCard: {
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    borderColor: isDark ? '#333' : '#e0e0e0',
  },
  emptyText: {
    color: isDark ? '#999' : '#666',
  },
  loadingText: {
    color: isDark ? '#999' : '#666',
  },
  modalContent: {
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  modalHeader: {
    borderBottomColor: isDark ? '#333' : '#f0f0f0',
  },
  modalTitle: {
    color: isDark ? '#fff' : '#000',
  },
  planTypeOption: {
    borderColor: isDark ? '#333' : '#e0e0e0',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  planTypeOptionText: {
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
  categoryPicker: {
    borderColor: isDark ? '#333' : '#ddd',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  categoryOption: {
    borderBottomColor: isDark ? '#333' : '#f0f0f0',
  },
  categoryOptionText: {
    color: isDark ? '#fff' : '#000',
  },
  adTypeOption: {
    borderColor: isDark ? '#333' : '#e0e0e0',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  adTypeOptionText: {
    color: isDark ? '#fff' : '#000',
  },
});


