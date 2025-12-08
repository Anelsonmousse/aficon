import { buildApiUrl } from '@/constants/api';
import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Platform, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ResetPassword() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const email = params.email as string;

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    emailText: { color: isDark ? '#fff' : '#000' },
    otpBox: {
      backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
      borderColor: isDark ? '#333' : '#ddd',
      color: isDark ? '#fff' : '#000',
    },
    otpBoxFilled: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      borderColor: isDark ? '#20D5EC' : '#666',
    },
    inputContainer: {
      backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
      borderColor: isDark ? '#333' : '#ddd',
    },
    input: { color: isDark ? '#fff' : '#000' },
    requirementText: { color: isDark ? '#999' : '#666' },
  };

  useEffect(() => {
    setOtp(['', '', '', '', '', '']);
    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 300);
  }, []);

  const handleOtpChange = (value: string, index: number) => {
    if (value && !/^\d+$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setErrorMessage(null);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      } else {
        const newOtp = [...otp];
        newOtp[index] = '';
        setOtp(newOtp);
      }
    }
  };

  // Password validation
  const hasMinLength = password.length >= 8 && password.length <= 20;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[#?!@$%^&*]/.test(password);
  const hasLetterNumberSpecial = hasLetter && hasNumber && hasSpecialChar;
  const isStrongPassword = hasMinLength && hasLetterNumberSpecial;
  const isPasswordValid = isStrongPassword;

  const handleSubmit = async () => {
    Keyboard.dismiss();
    setErrorMessage(null);

    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setErrorMessage('Please enter all 6 digits');
      return;
    }

    if (!isPasswordValid) {
      Alert.alert('Invalid Password', 'Please meet all password requirements');
      return;
    }

    if (!email) {
      Alert.alert('Error', 'Missing email. Please start over.');
      router.push('/auth/forgot_password');
      return;
    }

    setIsSubmitting(true);
    try {
      const encodedEmail = encodeURIComponent(email);
      const encodedPassword = encodeURIComponent(password);
      const encodedOtp = encodeURIComponent(otpCode);
      const url = `${buildApiUrl('/user/password/reset/')}?email=${encodedEmail}&password=${encodedPassword}&otp=${encodedOtp}`;
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        // Success - Password reset
        setIsSubmitting(false);
        Alert.alert('Success', 'Your password has been reset successfully', [
          {
            text: 'OK',
            onPress: () => {
              router.replace('/auth/sign_in');
            },
          },
        ]);
      } else {
        setIsSubmitting(false);
        if (response.status === 400) {
          // Invalid OTP
          const errorMsg = typeof data === 'string' ? data : (data.message || 'Invalid OTP');
          setErrorMessage(errorMsg);
          setOtp(['', '', '', '', '', '']);
          inputRefs.current[0]?.focus();
        } else {
          const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
          Alert.alert('Error', errorMsg);
        }
      }
    } catch (error) {
      setIsSubmitting(false);
      console.error('Reset password error:', error);
      Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.backButton}>
          <MaterialIcons name="help-outline" size={24} color={isDark ? '#fff' : '#000'} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, dynamicStyles.title]}>Reset Password</Text>
        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          Enter the 6-digit code sent to{' '}
          <Text style={[styles.emailText, dynamicStyles.emailText]}>{email}</Text>
        </Text>

        {/* OTP Input Boxes */}
        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => { inputRefs.current[index] = ref; }}
              style={[
                styles.otpBox,
                dynamicStyles.otpBox,
                digit ? [styles.otpBoxFilled, dynamicStyles.otpBoxFilled] : null,
                errorMessage && styles.otpBoxError,
              ]}
              value={digit}
              onChangeText={(value) => handleOtpChange(value, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              editable={!isSubmitting}
            />
          ))}
        </View>

        {/* Error Message */}
        {errorMessage && (
          <View style={styles.errorContainer}>
            <MaterialIcons name="error-outline" size={16} color="#ff3b30" />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        {/* Password Input */}
        <Text style={[styles.label, dynamicStyles.title]}>New Password</Text>
        <View style={[styles.passwordContainer, dynamicStyles.inputContainer]}>
          <TextInput
            style={[styles.passwordInput, dynamicStyles.input]}
            placeholder="Enter new password"
            placeholderTextColor={isDark ? '#666' : '#999'}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            editable={!isSubmitting}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <MaterialIcons
              name={showPassword ? 'visibility' : 'visibility-off'}
              size={20}
              color={isDark ? '#999' : '#666'}
            />
          </TouchableOpacity>
        </View>

        {/* Password Requirements */}
        <View style={styles.requirementsContainer}>
          <Text style={[styles.requirementText, dynamicStyles.requirementText, hasMinLength && styles.requirementMet]}>
            {hasMinLength ? '✓' : '•'} 8-20 characters
          </Text>
          <Text style={[styles.requirementText, dynamicStyles.requirementText, hasLetterNumberSpecial && styles.requirementMet]}>
            {hasLetterNumberSpecial ? '✓' : '•'} Letters, numbers, and special characters (#?!@$%^&*)
          </Text>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            (otp.join('').length !== 6 || !isPasswordValid || isSubmitting) && styles.submitButtonDisabled
          ]}
          onPress={handleSubmit}
          disabled={otp.join('').length !== 6 || !isPasswordValid || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text style={styles.submitButtonText}>Reset Password</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 20 : 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 30,
    fontWeight: '500',
    lineHeight: 22,
  },
  emailText: {
    color: '#000',
    fontWeight: '600',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 30,
  },
  otpBox: {
    width: 48,
    height: 56,
    borderWidth: 1.5,
    borderColor: '#ddd',
    borderRadius: 8,
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    color: '#000',
    backgroundColor: '#f9f9f9',
  },
  otpBoxFilled: {
    backgroundColor: '#fff',
  },
  otpBoxError: {
    borderColor: '#ff3b30',
    borderWidth: 2,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
    marginBottom: 20,
    gap: 6,
  },
  errorText: {
    color: '#ff3b30',
    fontSize: 14,
    fontWeight: '500',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: '#000',
  },
  requirementsContainer: {
    marginBottom: 30,
  },
  requirementText: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
    lineHeight: 18,
  },
  requirementMet: {
    color: '#20D5EC',
  },
  submitButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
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
});

