import { buildApiUrl, fetchWithAuth } from '@/constants/api';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface AccountDetails {
  bank_name: string;
  account_name: string;
  account_number: string;
}

interface UserData {
  balance_amount: number;
  account_details: AccountDetails | null;
}

interface WithdrawalItem {
  id: number;
  amount: number;
  status: string;
  created_at: string;
  updated_at: string;
  user_info: any;
}

export default function BalanceScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  const [userData, setUserData] = useState<UserData>({
    balance_amount: 0,
    account_details: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawalHistory, setWithdrawalHistory] = useState<WithdrawalItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Format balance amount with commas
  const formatBalance = (amount: number): string => {
    return amount.toLocaleString('en-US');
  };

  // Fetch user data
  const fetchUserData = useCallback(async () => {
    try {
      setIsLoading(true);
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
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
        setUserData({
          balance_amount: data.balance_amount || 0,
          account_details: data.account_details || null,
        });
        
        // Pre-fill form if account details exist
        if (data.account_details) {
          setBankName(data.account_details.bank_name || '');
          setAccountName(data.account_details.account_name || '');
          setAccountNumber(data.account_details.account_number || '');
        }
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      Alert.alert('Error', 'Failed to load balance information');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  // Fetch withdrawal history
  const fetchWithdrawalHistory = useCallback(async (showLoading: boolean = true) => {
    try {
      if (showLoading) {
        setIsLoadingHistory(true);
      }
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        return;
      }

      const response = await fetchWithAuth(buildApiUrl('/api/withdraw/me/'), {
        method: 'GET',
        headers: {
          'accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setWithdrawalHistory(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching withdrawal history:', error);
    } finally {
      if (showLoading) {
        setIsLoadingHistory(false);
      }
    }
  }, []);

  // Handle pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Fetch both user data and withdrawal history
      await Promise.all([
        fetchUserData(),
        fetchWithdrawalHistory(false), // Don't show loading spinner during refresh
      ]);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchUserData, fetchWithdrawalHistory]);

  // Fetch data on mount and when screen comes into focus
  useEffect(() => {
    fetchUserData();
    fetchWithdrawalHistory();
  }, [fetchUserData, fetchWithdrawalHistory]);

  useFocusEffect(
    useCallback(() => {
      fetchUserData();
      fetchWithdrawalHistory();
    }, [fetchUserData, fetchWithdrawalHistory])
  );

  // Handle withdrawal
  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    
    if (!withdrawAmount.trim() || isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid withdrawal amount');
      return;
    }

    if (amount > userData.balance_amount) {
      Alert.alert('Error', 'Insufficient balance. You cannot withdraw more than your available balance.');
      return;
    }

    setIsWithdrawing(true);
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        Alert.alert('Error', 'Authentication token not found. Please sign in again.');
        router.replace('/auth/sign_in');
        return;
      }

      const response = await fetchWithAuth(buildApiUrl('api/withdraw/'), {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amount,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setShowWithdrawModal(false);
        setWithdrawAmount('');
        // Refresh user data to update balance
        await fetchUserData();
        Alert.alert('Success', 'Withdrawal request submitted successfully. Your funds will be processed shortly.');
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.detail || errorData.message || 'Failed to process withdrawal request';
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      console.error('Error processing withdrawal:', error);
      Alert.alert('Error', 'Failed to process withdrawal request. Please try again.');
    } finally {
      setIsWithdrawing(false);
    }
  };

  // Handle account details submission
  const handleSubmitAccountDetails = async () => {
    if (!bankName.trim() || !accountName.trim() || !accountNumber.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const accessToken = await AsyncStorage.getItem('accessToken');
      
      if (!accessToken) {
        Alert.alert('Error', 'Authentication token not found. Please sign in again.');
        router.replace('/auth/sign_in');
        return;
      }

      const response = await fetchWithAuth(buildApiUrl('/api/user/account_details/'), {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bank_name: bankName.trim(),
          account_name: accountName.trim(),
          account_number: accountNumber.trim(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setUserData({
          balance_amount: data.balance_amount || userData.balance_amount,
          account_details: data.account_details || null,
        });
        setShowAccountModal(false);
        Alert.alert('Success', 'Account details saved successfully');
      } else {
        const errorData = await response.json();
        const errorMsg = errorData.message || errorData.detail || 'Failed to save account details';
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      console.error('Error saving account details:', error);
      Alert.alert('Error', 'Failed to save account details. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalBalance = formatBalance(userData.balance_amount);

  const dynamicStyles = {
    safeArea: { backgroundColor: isDark ? '#000' : '#fff' },
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    headerTitle: { color: isDark ? '#fff' : '#000' },
    balanceCard: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    balanceLabel: { color: isDark ? '#999' : '#666' },
    balanceAmount: { color: isDark ? '#fff' : '#000' },
    sectionTitle: { color: isDark ? '#fff' : '#000' },
    historyItem: {
      backgroundColor: isDark ? '#1a1a1a' : '#f8f9fa',
      borderColor: isDark ? '#333' : '#e9ecef',
    },
    historyTitle: { color: isDark ? '#fff' : '#000' },
    historyDate: { color: isDark ? '#999' : '#666' },
    historyAmount: { color: '#20D5EC' },
  };

  // Format date for display
  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        return 'Today';
      } else if (diffDays === 1) {
        return 'Yesterday';
      } else if (diffDays < 7) {
        return `${diffDays} days ago`;
      } else {
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
      }
    } catch (error) {
      return dateString;
    }
  };

  // Get status color and icon
  const getStatusInfo = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
      case 'approved':
        return { color: '#34C759', icon: 'checkmark-circle' as const, label: 'Completed' };
      case 'pending':
        return { color: '#FF9500', icon: 'time' as const, label: 'Pending' };
      case 'rejected':
      case 'failed':
        return { color: '#FF3B30', icon: 'close-circle' as const, label: 'Failed' };
      default:
        return { color: '#999', icon: 'help-circle' as const, label: status };
    }
  };

  const renderHistoryItem = ({ item }: { item: WithdrawalItem }) => {
    const statusInfo = getStatusInfo(item.status);
    const formattedAmount = formatBalance(item.amount);
    
    return (
      <View style={[styles.historyItem, dynamicStyles.historyItem]}>
        <View style={styles.historyItemLeft}>
          <View style={[styles.historyIconContainer, { backgroundColor: `${statusInfo.color}20` }]}>
            <Ionicons name={statusInfo.icon} size={24} color={statusInfo.color} />
          </View>
          <View style={styles.historyItemInfo}>
            <Text style={[styles.historyTitle, dynamicStyles.historyTitle]}>
              Withdrawal - {statusInfo.label}
            </Text>
            <Text style={[styles.historyDate, dynamicStyles.historyDate]}>
              {formatDate(item.created_at)}
            </Text>
          </View>
        </View>
        <View style={styles.historyItemRight}>
          <Text style={[styles.historyAmount, dynamicStyles.historyAmount]}>
            -{formattedAmount}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, dynamicStyles.safeArea]} edges={['top']}>
      <View style={[styles.container, dynamicStyles.container]}>
        {/* Header */}
        <View style={[styles.header, dynamicStyles.header]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={isDark ? '#fff' : '#000'} />
          </Pressable>
          <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Balance</Text>
          <View style={styles.placeholder} />
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#20D5EC" />
          </View>
        ) : (
          <ScrollView 
            style={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#20D5EC"
                colors={['#20D5EC']}
              />
            }
          >
            {/* Balance Card */}
            <View style={[styles.balanceCard, dynamicStyles.balanceCard]}>
              <Text style={[styles.balanceLabel, dynamicStyles.balanceLabel]}>Total Balance</Text>
              <Text style={[styles.balanceAmount, dynamicStyles.balanceAmount]}>{totalBalance}</Text>
              <View style={styles.balanceIconContainer}>
                <Ionicons name="wallet" size={32} color="#20D5EC" />
              </View>
              
              {/* Withdraw Button */}
              <Pressable
                style={[
                  styles.withdrawButton,
                  (!userData.account_details || userData.balance_amount <= 0) && styles.withdrawButtonDisabled
                ]}
                onPress={() => setShowWithdrawModal(true)}
                disabled={!userData.account_details || userData.balance_amount <= 0}
              >
                <Ionicons name="arrow-down-circle-outline" size={20} color="#fff" />
                <Text style={styles.withdrawButtonText}>Withdraw</Text>
              </Pressable>
            </View>

            {/* Account Details Section */}
            <View style={styles.accountSection}>
              <View style={styles.accountSectionHeader}>
                <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Account Details</Text>
                <Pressable 
                  style={styles.editButton}
                  onPress={() => setShowAccountModal(true)}
                >
                  <Ionicons 
                    name={userData.account_details ? "create-outline" : "add-circle-outline"} 
                    size={20} 
                    color="#20D5EC" 
                  />
                  <Text style={styles.editButtonText}>
                    {userData.account_details ? 'Edit' : 'Add'}
                  </Text>
                </Pressable>
              </View>
              
              {userData.account_details ? (
                <View style={[styles.accountDetailsCard, dynamicStyles.balanceCard]}>
                  <View style={styles.accountDetailRow}>
                    <Text style={[styles.accountDetailLabel, dynamicStyles.balanceLabel]}>Bank Name</Text>
                    <Text style={[styles.accountDetailValue, dynamicStyles.historyTitle]}>
                      {userData.account_details.bank_name}
                    </Text>
                  </View>
                  <View style={styles.accountDetailRow}>
                    <Text style={[styles.accountDetailLabel, dynamicStyles.balanceLabel]}>Account Name</Text>
                    <Text style={[styles.accountDetailValue, dynamicStyles.historyTitle]}>
                      {userData.account_details.account_name}
                    </Text>
                  </View>
                  <View style={styles.accountDetailRow}>
                    <Text style={[styles.accountDetailLabel, dynamicStyles.balanceLabel]}>Account Number</Text>
                    <Text style={[styles.accountDetailValue, dynamicStyles.historyTitle]}>
                      {userData.account_details.account_number}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={[styles.noAccountCard, dynamicStyles.balanceCard]}>
                  <Ionicons name="card-outline" size={48} color={isDark ? '#666' : '#999'} />
                  <Text style={[styles.noAccountText, dynamicStyles.balanceLabel]}>
                    No account details added
                  </Text>
                  <Text style={[styles.noAccountSubtext, dynamicStyles.historyDate]}>
                    Add your bank account details to receive payments
                  </Text>
                </View>
              )}
            </View>

            {/* History Section */}
            <View style={styles.historySection}>
              <Text style={[styles.sectionTitle, dynamicStyles.sectionTitle]}>Withdrawal History</Text>
              {isLoadingHistory ? (
                <View style={styles.historyLoadingContainer}>
                  <ActivityIndicator size="small" color="#20D5EC" />
                </View>
              ) : withdrawalHistory.length === 0 ? (
                <View style={[styles.noHistoryCard, dynamicStyles.balanceCard]}>
                  <Ionicons name="receipt-outline" size={48} color={isDark ? '#666' : '#999'} />
                  <Text style={[styles.noHistoryText, dynamicStyles.balanceLabel]}>
                    No withdrawal history
                  </Text>
                  <Text style={[styles.noHistorySubtext, dynamicStyles.historyDate]}>
                    Your withdrawal requests will appear here
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={withdrawalHistory}
                  renderItem={renderHistoryItem}
                  keyExtractor={(item) => item.id.toString()}
                  scrollEnabled={false}
                  ItemSeparatorComponent={() => <View style={styles.separator} />}
                />
              )}
            </View>
          </ScrollView>
        )}

        {/* Account Details Modal */}
        <Modal
          visible={showAccountModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowAccountModal(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
          >
            <View style={styles.modalOverlayInner}>
              <View style={[styles.modalContent, dynamicStyles.container]}>
                <View style={[styles.modalHeader, dynamicStyles.header]}>
                  <Text style={[styles.modalTitle, dynamicStyles.headerTitle]}>
                    {userData.account_details ? 'Edit Account Details' : 'Add Account Details'}
                  </Text>
                  <Pressable 
                    onPress={() => setShowAccountModal(false)}
                    style={styles.closeButton}
                  >
                    <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
                  </Pressable>
                </View>

                <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, dynamicStyles.historyTitle]}>Bank Name</Text>
                  <TextInput
                    style={[styles.input, dynamicStyles.balanceCard, { color: isDark ? '#fff' : '#000' }]}
                    value={bankName}
                    onChangeText={setBankName}
                    placeholder="Enter bank name"
                    placeholderTextColor={isDark ? '#666' : '#999'}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, dynamicStyles.historyTitle]}>Account Name</Text>
                  <TextInput
                    style={[styles.input, dynamicStyles.balanceCard, { color: isDark ? '#fff' : '#000' }]}
                    value={accountName}
                    onChangeText={setAccountName}
                    placeholder="Enter account name"
                    placeholderTextColor={isDark ? '#666' : '#999'}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, dynamicStyles.historyTitle]}>Account Number</Text>
                  <TextInput
                    style={[styles.input, dynamicStyles.balanceCard, { color: isDark ? '#fff' : '#000' }]}
                    value={accountNumber}
                    onChangeText={setAccountNumber}
                    placeholder="Enter account number"
                    placeholderTextColor={isDark ? '#666' : '#999'}
                    keyboardType="numeric"
                  />
                </View>

                <Pressable
                  style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
                  onPress={handleSubmitAccountDetails}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.submitButtonText}>Save</Text>
                  )}
                </Pressable>
              </ScrollView>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Withdrawal Modal */}
        <Modal
          visible={showWithdrawModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowWithdrawModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, dynamicStyles.container]}>
              <View style={[styles.modalHeader, dynamicStyles.header]}>
                <Text style={[styles.modalTitle, dynamicStyles.headerTitle]}>Withdraw Funds</Text>
                <Pressable 
                  onPress={() => {
                    setShowWithdrawModal(false);
                    setWithdrawAmount('');
                  }}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
                </Pressable>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                <View style={styles.withdrawInfoCard}>
                  <Text style={[styles.withdrawInfoLabel, dynamicStyles.balanceLabel]}>Available Balance</Text>
                  <Text style={[styles.withdrawInfoAmount, dynamicStyles.balanceAmount]}>{totalBalance}</Text>
                </View>

                {userData.account_details && (
                  <View style={[styles.accountPreviewCard, dynamicStyles.balanceCard]}>
                    <Text style={[styles.accountPreviewTitle, dynamicStyles.historyTitle]}>Withdrawal Account</Text>
                    <View style={styles.accountPreviewRow}>
                      <Text style={[styles.accountPreviewLabel, dynamicStyles.balanceLabel]}>Bank:</Text>
                      <Text style={[styles.accountPreviewValue, dynamicStyles.historyTitle]}>
                        {userData.account_details.bank_name}
                      </Text>
                    </View>
                    <View style={styles.accountPreviewRow}>
                      <Text style={[styles.accountPreviewLabel, dynamicStyles.balanceLabel]}>Account:</Text>
                      <Text style={[styles.accountPreviewValue, dynamicStyles.historyTitle]}>
                        {userData.account_details.account_name}
                      </Text>
                    </View>
                    <View style={styles.accountPreviewRow}>
                      <Text style={[styles.accountPreviewLabel, dynamicStyles.balanceLabel]}>Number:</Text>
                      <Text style={[styles.accountPreviewValue, dynamicStyles.historyTitle]}>
                        {userData.account_details.account_number}
                      </Text>
                    </View>
                  </View>
                )}

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, dynamicStyles.historyTitle]}>Withdrawal Amount</Text>
                  <TextInput
                    style={[styles.input, dynamicStyles.balanceCard, { color: isDark ? '#fff' : '#000' }]}
                    value={withdrawAmount}
                    onChangeText={setWithdrawAmount}
                    placeholder="Enter amount"
                    placeholderTextColor={isDark ? '#666' : '#999'}
                    keyboardType="decimal-pad"
                  />
                  <Text style={[styles.inputHint, dynamicStyles.historyDate]}>
                    Maximum: {totalBalance}
                  </Text>
                </View>

                <Pressable
                  style={[
                    styles.submitButton,
                    (isWithdrawing || !withdrawAmount.trim() || parseFloat(withdrawAmount) <= 0 || parseFloat(withdrawAmount) > userData.balance_amount) && styles.submitButtonDisabled
                  ]}
                  onPress={handleWithdraw}
                  disabled={isWithdrawing || !withdrawAmount.trim() || parseFloat(withdrawAmount) <= 0 || parseFloat(withdrawAmount) > userData.balance_amount}
                >
                  {isWithdrawing ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.submitButtonText}>Submit Withdrawal Request</Text>
                  )}
                </Pressable>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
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
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  balanceCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 24,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center',
    position: 'relative',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 48,
    fontWeight: '700',
    color: '#000',
  },
  balanceIconContainer: {
    position: 'absolute',
    top: 20,
    right: 20,
  },
  historySection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 16,
  },
  historyItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  historyItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  historyIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  historyItemInfo: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  historyDate: {
    fontSize: 12,
    color: '#666',
  },
  historyItemRight: {
    alignItems: 'flex-end',
  },
  historyAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#20D5EC',
  },
  separator: {
    height: 12,
  },
  historyLoadingContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noHistoryCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
  },
  noHistoryText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 4,
  },
  noHistorySubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountSection: {
    marginBottom: 32,
  },
  accountSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
  },
  editButtonText: {
    color: '#20D5EC',
    fontSize: 14,
    fontWeight: '600',
  },
  accountDetailsCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  accountDetailRow: {
    marginBottom: 12,
  },
  accountDetailLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginBottom: 4,
  },
  accountDetailValue: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
  },
  noAccountCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
  },
  noAccountText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 4,
  },
  noAccountSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalOverlayInner: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
    color: '#000',
  },
  submitButton: {
    backgroundColor: '#20D5EC',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  withdrawButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#20D5EC',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 20,
  },
  withdrawButtonDisabled: {
    backgroundColor: '#666',
    opacity: 0.5,
  },
  withdrawButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  withdrawInfoCard: {
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  withdrawInfoLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 8,
  },
  withdrawInfoAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#20D5EC',
  },
  accountPreviewCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  accountPreviewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  accountPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  accountPreviewLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  accountPreviewValue: {
    fontSize: 14,
    color: '#000',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  inputHint: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
});

