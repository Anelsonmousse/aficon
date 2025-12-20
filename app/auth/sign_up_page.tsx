import { buildApiUrl } from '@/constants/api';
import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [showEmailExistsModal, setShowEmailExistsModal] = useState(false);
  const [userType, setUserType] = useState<'user' | 'sponsor'>('user');

  const signIn = () => {
    router.push('/auth/sign_in');
  };

  const handleContinue = async () => {
    if (email.trim().length > 0) {
      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        Alert.alert('Invalid Email', 'Please enter a valid email address');
        return;
      }

      setLoading(true);
      try {
        // Encode email for URL
        const encodedEmail = encodeURIComponent(email.trim());
        const url = `${buildApiUrl('/user/direct/register')}?email=${encodedEmail}`;
        
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'accept': 'application/json',
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();

        if (response.ok) {
          // Success - OTP has been sent
          setLoading(false);
          router.push({
            pathname: '/auth/otp_verify',
            params: {
              email: email.trim()
            }
          });
        } else {
          // Handle error response
          setLoading(false);
          if (response.status === 409) {
            // Email already exists
            setShowEmailExistsModal(true);
          } else if (response.status === 422) {
            // Validation error
            const errorMessage = data.detail?.[0]?.msg || 'Please check your email and try again';
            Alert.alert('Validation Error', errorMessage);
          } else {
            const errorMessage = typeof data === 'string' ? data : (data.message || 'Something went wrong. Please try again.');
            Alert.alert('Error', errorMessage);
          }
        }
      } catch (error) {
        setLoading(false);
        console.error('Sign up error:', error);
        Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
      }
    } else {
      Alert.alert('Required Field', 'Please enter your email address');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sign up</Text>
        <TouchableOpacity>
          <MaterialIcons name="help-outline" size={24} color="black" />
        </TouchableOpacity>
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
            <View style={styles.formContainer}>
              {/* User/Sponsor Switch */}
              <View style={styles.switchContainer}>
                <TouchableOpacity
                  style={[styles.switchOption, userType === 'user' && styles.switchOptionActive]}
                  onPress={() => setUserType('user')}
                >
                  <Text style={[styles.switchText, userType === 'user' && styles.switchTextActive]}>
                    User
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.switchOption, userType === 'sponsor' && styles.switchOptionActive]}
                  onPress={() => setUserType('sponsor')}
                >
                  <Text style={[styles.switchText, userType === 'sponsor' && styles.switchTextActive]}>
                    Sponsor
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.title}>Sign up for Africon</Text>
              {userType === 'user' ? (
                <Text style={styles.subtitle}>
                  Create a profile, follow other accounts, make your own videos, and more.
                </Text>
              ) : (
                <Text style={styles.subtitle}>
                  Sign up as a sponsor to promote your brand and reach a wider audience.
                </Text>
              )}

              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.emailInput}
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                placeholderTextColor="#999"
                editable={!loading}
              />

              <TouchableOpacity 
                style={[
                  styles.continueButton,
                  (!email.trim() || loading) && styles.continueButtonDisabled
                ]}
                onPress={handleContinue}
                disabled={!email.trim() || loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.continueButtonText}>Continue</Text>
                )}
              </TouchableOpacity>

              <View style={styles.dividerContainer}>
                <View style={styles.line} />
                <Text style={styles.orText}>OR</Text>
                <View style={styles.line} />
              </View>

              <TouchableOpacity style={styles.googleButton} disabled={loading}>
                <FontAwesome name="google" size={20} color="#DB4437" />
                <Text style={styles.googleButtonText}>Continue with Google</Text>
              </TouchableOpacity>

              <Text style={styles.termsText}>
                By continuing, you agree to Africon's{' '}
                <Text style={styles.linkText}>Terms of Service</Text> and confirm that you have read Africon's{' '}
                <Text style={styles.linkText}>Privacy Policy</Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <TouchableOpacity onPress={signIn}>
          <Text style={styles.signInText}>Sign in</Text>
        </TouchableOpacity>
      </View>

      {/* Email Already Exists Modal */}
      {showEmailExistsModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.emailExistsIconContainer}>
              <MaterialIcons name="email" size={48} color="#ff3b30" />
            </View>
            
            <Text style={styles.emailExistsTitle}>Email Already Exists</Text>
            <Text style={styles.emailExistsMessage}>
              This email is already registered. Would you like to sign in instead?
            </Text>

            <View style={styles.emailExistsButtons}>
              <TouchableOpacity
                style={styles.emailExistsCancelButton}
                onPress={() => setShowEmailExistsModal(false)}
              >
                <Text style={styles.emailExistsCancelText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.emailExistsSignInButton}
                onPress={() => {
                  setShowEmailExistsModal(false);
                  signIn();
                }}
              >
                <Text style={styles.emailExistsSignInText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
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
  },
  formContainer: {
    flex: 1,
    paddingTop: 20,
  },
  switchContainer: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 4,
    marginBottom: 20,
    width: '100%',
    maxWidth: 300,
    alignSelf: 'center',
  },
  switchOption: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchOptionActive: {
    backgroundColor: '#20D5EC',
  },
  switchText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  switchTextActive: {
    color: '#fff',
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
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  emailInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
    marginBottom: 20,
    color: '#000',
  },
  continueButton: {
    backgroundColor: '#20D5EC',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  continueButtonDisabled: {
    backgroundColor: '#20D5EC',
    opacity: 0.5,
  },
  continueButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  orText: {
    marginHorizontal: 16,
    color: '#999',
    fontSize: 14,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 14,
    backgroundColor: 'white',
    marginBottom: 20,
  },
  googleButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  termsText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 10,
  },
  linkText: {
    color: '#000',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    backgroundColor: 'white',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
  },
  signInText: {
    fontSize: 14,
    color: '#20D5EC',
    fontWeight: '600',
  },
  // Email Exists Modal Styles
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  emailExistsIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emailExistsTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
    textAlign: 'center',
  },
  emailExistsMessage: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  emailExistsButtons: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  emailExistsCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
    alignItems: 'center',
  },
  emailExistsCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  emailExistsSignInButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#20D5EC',
    alignItems: 'center',
  },
  emailExistsSignInText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

