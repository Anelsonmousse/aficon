import { buildApiUrl } from '@/constants/api';
import { getDeviceToken } from '@/utils/notifications';
import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SignIn() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userType, setUserType] = useState<'user' | 'sponsor'>('user');
  
  const dynamicStyles = getDynamicStyles(isDark);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required Fields', 'Please enter your email and password');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    try {
      // Get device token if available
      const deviceToken = await getDeviceToken();

      // Prepare request body
      const requestBody: any = {
        email: email.trim(),
        password: password,
      };

      // Add type if sponsor
      if (userType === 'sponsor') {
        requestBody.type = 'sponsor';
      }

      // Add device_token if available
      if (deviceToken) {
        requestBody.device_token = deviceToken;
      }

      const response = await fetch(buildApiUrl('/user/direct/login/'), {
        method: 'POST',
        headers: {
          'accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });
      
      const data = await response.json();

      if (response.ok) {
        // Success - Store user data and tokens
        try {
          // Store complete user data
          await AsyncStorage.setItem('userData', JSON.stringify(data));
          
          // Store tokens separately for easy access
          if (data.token) {
            await AsyncStorage.setItem('accessToken', data.token.access_token || '');
            await AsyncStorage.setItem('refreshToken', data.token.refresh_token || '');
            await AsyncStorage.setItem('tokenType', data.token.token_type || 'bearer');
            await AsyncStorage.setItem('accessTokenExpiry', data.token.access_token_expiry || '');
            await AsyncStorage.setItem('refreshTokenExpiry', data.token.refresh_token_expiry || '');
          }
          
          // Store user ID and email for quick access
          if (data.id) {
            await AsyncStorage.setItem('userId', data.id.toString());
          }
          if (data.email) {
            await AsyncStorage.setItem('userEmail', data.email);
          }
        } catch (storageError) {
          Alert.alert('Warning', 'Login successful but failed to save login information. Please sign in again.');
        }

        setIsLoading(false);
        
        // Check if username is null - route based on user type
        if (!data.user_name || data.user_name === null) {
          // Check user type to determine where to navigate
          if (data.type === 'sponsor') {
            // Sponsor without username - navigate to sponsor info page
            router.replace('/auth/sponsor_info');
          } else {
            // Regular user without username - navigate to birthday to complete profile
            router.replace('/auth/birthday');
          }
        } else {
          // User has username - navigate to main app
          router.replace('/(tabs)');
        }
      } else {
        setIsLoading(false);
        // Handle different error status codes
        if (response.status === 401) {
          Alert.alert('Login Failed', 'Invalid email or password. Please try again.');
        } else if (response.status === 400) {
          const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Invalid credentials');
          Alert.alert('Login Failed', errorMsg);
        } else {
          const errorMsg = typeof data === 'string' ? data : (data.message || 'Something went wrong. Please try again.');
          Alert.alert('Error', errorMsg);
        }
      }
    } catch (error) {
      setIsLoading(false);
      Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)')} style={styles.backButton}>
          <MaterialIcons name="close" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, dynamicStyles.headerTitle]}>Log in</Text>
        <TouchableOpacity>
          <MaterialIcons name="help-outline" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View style={styles.content}>
          <View style={styles.formContainer}>
            {/* User/Sponsor Switch */}
            <View style={[styles.switchContainer, dynamicStyles.switchContainer]}>
              <TouchableOpacity
                style={[styles.switchOption, userType === 'user' && styles.switchOptionActive]}
                onPress={() => setUserType('user')}
              >
                <Text style={[styles.switchText, dynamicStyles.switchText, userType === 'user' && styles.switchTextActive]}>
                  User
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.switchOption, userType === 'sponsor' && styles.switchOptionActive]}
                onPress={() => setUserType('sponsor')}
              >
                <Text style={[styles.switchText, dynamicStyles.switchText, userType === 'sponsor' && styles.switchTextActive]}>
                  Sponsor
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.label, dynamicStyles.label]}>Email</Text>
            <TextInput
              style={[styles.input, dynamicStyles.input]}
              placeholder="Email"
              placeholderTextColor={isDark ? '#999' : '#999'}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!isLoading}
            />

            <Text style={[styles.label, dynamicStyles.label]}>Password</Text>
            <View style={[styles.passwordContainer, dynamicStyles.passwordContainer]}>
              <TextInput
                style={[styles.passwordInput, dynamicStyles.passwordInput]}
                placeholder="Password"
                placeholderTextColor={isDark ? '#999' : '#999'}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialIcons
                  name={showPassword ? 'visibility' : 'visibility-off'}
                  size={20}
                  color={isDark ? '#999' : '#666'}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              onPress={() => router.push('/auth/forgot_password')}
              disabled={isLoading}
            >
              <Text style={styles.forgotPassword}>Forgot password?</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[
                styles.loginButton,
                (!email.trim() || !password.trim() || isLoading) && styles.loginButtonDisabled
              ]}
              onPress={handleLogin}
              disabled={!email.trim() || !password.trim() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.loginButtonText}>Log in</Text>
              )}
            </TouchableOpacity>

            {/* <View style={styles.dividerContainer}>
              <View style={[styles.line, dynamicStyles.line]} />
              <Text style={[styles.orText, dynamicStyles.orText]}>OR</Text>
              <View style={[styles.line, dynamicStyles.line]} />
            </View>

            <TouchableOpacity style={[styles.googleButton, dynamicStyles.googleButton]} disabled={isLoading}>
              <FontAwesome name="google" size={20} color="#DB4437" />
              <Text style={[styles.googleButtonText, dynamicStyles.googleButtonText]}>Continue with Google</Text>
            </TouchableOpacity> */}
          </View>
        </View>
      </KeyboardAvoidingView>

      <View style={[styles.footer, dynamicStyles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <Text style={[styles.footerText, dynamicStyles.footerText]}>Don't have an account? </Text>
        <TouchableOpacity onPress={() => router.push('/auth/sign_up_page')}>
          <Text style={styles.signUpText}>Sign up</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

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
  label: {
    color: isDark ? '#fff' : '#000',
  },
  input: {
    borderColor: isDark ? '#333' : '#ddd',
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
    color: isDark ? '#fff' : '#000',
  },
  passwordContainer: {
    borderColor: isDark ? '#333' : '#ddd',
    backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
  },
  passwordInput: {
    color: isDark ? '#fff' : '#000',
  },
  line: {
    backgroundColor: isDark ? '#333' : '#e0e0e0',
  },
  orText: {
    color: isDark ? '#999' : '#999',
  },
  googleButton: {
    borderColor: isDark ? '#333' : '#ddd',
    backgroundColor: isDark ? '#1a1a1a' : '#fff',
  },
  googleButtonText: {
    color: isDark ? '#fff' : '#000',
  },
  footer: {
    borderTopColor: isDark ? '#333' : '#f0f0f0',
    backgroundColor: isDark ? '#000' : '#fff',
  },
  footerText: {
    color: isDark ? '#999' : '#666',
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  keyboardView: {
    flex: 1,
    paddingBottom: 80,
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
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 20,
    marginBottom: 24,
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
    marginBottom: 16,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: '#000',
  },
  forgotPassword: {
    color: '#20D5EC',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 20,
  },
  codeButton: {
    backgroundColor: '#20D5EC',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  codeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loginButton: {
    backgroundColor: '#20D5EC',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  loginButtonDisabled: {
    backgroundColor: '#20D5EC',
    opacity: 0.5,
  },
  loginButtonText: {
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
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
  },
  socialButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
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
  signUpText: {
    fontSize: 14,
    color: '#20D5EC',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',

  },

});