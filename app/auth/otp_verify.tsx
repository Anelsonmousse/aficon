import { buildApiUrl } from '@/constants/api';
import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Keyboard, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
const { width, height } = Dimensions.get('window');

export default function OTPVerification() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const router = useRouter();
  const params = useLocalSearchParams();

  const email = params.email as string;
  const userType = params.userType as string | undefined;

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    header: { borderBottomColor: isDark ? '#333' : '#f0f0f0' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    phoneText: { color: isDark ? '#fff' : '#000' },
    otpBox: {
      backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
      borderColor: isDark ? '#333' : '#ddd',
      color: isDark ? '#fff' : '#000',
    },
    otpBoxFilled: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      borderColor: isDark ? '#20D5EC' : '#666',
    },
    timerTextActive: { color: isDark ? '#999' : '#666' },
    timerNumber: { color: isDark ? '#fff' : '#000' },
  };

  useEffect(() => {
    if ( timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [timer]);

  useEffect(() => {
    setOtp(['', '', '', '', '', '']);
    setTimer(60);
    setCanResend(false);
    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 300);
  }, []);


  const handleOtpChange = (value: string, index: number) => {
    if (value && !/^\d+$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (index === 5 && value) {
      const otpCode = newOtp.join('');
      if (otpCode.length === 6) {
        handleVerify(otpCode);
      }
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

  const handleVerify = async (otpCode: string) => {
    Keyboard.dismiss();
    setErrorMessage(null);
    
    if (otpCode.length !== 6) {
      setErrorMessage('Please enter all 6 digits');
      return;
    }

    setIsVerifying(true);
    try {
      const encodedEmail = encodeURIComponent(email);
      const url = `${buildApiUrl('/user/verify_email')}?email=${encodedEmail}&otp=${otpCode}`;
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'accept': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        // Success - Email verified
        setIsVerifying(false);
        // Use the otpCode parameter directly (already joined string)
        router.push({
          pathname: '/auth/create_password',
          params: {
            email: email,
            otp: otpCode, // Use the parameter directly, not otp.join('')
            userType: userType || 'user',
          }
        });
      } else if (response.status === 400) {
        // Invalid OTP
        setIsVerifying(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || 'Invalid OTP');
        setErrorMessage(errorMsg);
        // Clear OTP inputs
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      } else {
        setIsVerifying(false);
        const errorMsg = typeof data === 'string' ? data : (data.message || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMsg);
      }
    } catch (error) {
      setIsVerifying(false);
      console.error('OTP verification error:', error);
      Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
    }
  };

const handleResend = async () => {
  if (!canResend || !email) {
    return;
  }

  setIsResending(true);
  setErrorMessage(null);
  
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
      // Success - OTP has been resent
      setIsResending(false);
      setOtp(['', '', '', '', '', '']);
      setTimer(60);
      setCanResend(false);
      Alert.alert('Success', 'OTP has been resent to your email');
      inputRefs.current[0]?.focus();
    } else {
      // Handle error response
      setIsResending(false);
      if (response.status === 409) {
        Alert.alert('Error', 'This email is already registered. Please sign in instead.');
      } else if (response.status === 422) {
        const errorMessage = data.detail?.[0]?.msg || 'Please check your email and try again';
        Alert.alert('Validation Error', errorMessage);
      } else {
        const errorMessage = typeof data === 'string' ? data : (data.message || 'Something went wrong. Please try again.');
        Alert.alert('Error', errorMessage);
      }
    }
  } catch (error) {
    setIsResending(false);
    console.error('Resend OTP error:', error);
    Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
  }
};
  const handleManualVerify = () => {
    const otpCode = otp.join('');
    if (otpCode.length === 6) {
      handleVerify(otpCode);
    } else {
      setErrorMessage('Please enter all 6 digits');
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
          <Text style={[styles.title, dynamicStyles.title]}>Enter 6-digit code</Text>
          <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
            Enter the 6-digit code we sent to{' '}
            <Text style={[styles.phoneText, dynamicStyles.phoneText]}>{email}</Text>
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
                onChangeText={(value) => {
                  setErrorMessage(null);
                  handleOtpChange(value, index);
                }}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                editable={!isVerifying}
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

          <View style={styles.resendContainer}>
  {!canResend ? (
    <Text style={[styles.timerTextActive, dynamicStyles.timerTextActive]}>
      Resend code in <Text style={[styles.timerNumber, dynamicStyles.timerNumber]}>{timer}s</Text>
    </Text>
  ) : (
    <TouchableOpacity 
      onPress={handleResend} 
      disabled={isResending}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent:'space-between' }}
    >
      <Text style={styles.resendText}>Resend code</Text>
      {isResending && (
        <ActivityIndicator 
          style={{ marginLeft: 10 }} 
          size="small" 
          color={isDark ? '#999' : '#666'} 
        />
      )}
    </TouchableOpacity>
  )}
</View>

          {/* Verify Button */}
          <TouchableOpacity 
            style={[
              styles.verifyButton,
              (otp.join('').length !== 6 || isVerifying) && styles.verifyButtonDisabled
            ]}
            onPress={handleManualVerify}
            disabled={otp.join('').length !== 6 || isVerifying}
          >
            {isVerifying ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text style={styles.verifyButtonText}>Verify</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 20 : 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 20 : 10,
  },
  title: {
    fontSize: 38,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  phoneText: {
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
    // borderColor: '#666',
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
    marginTop: 12,
    marginBottom: 8,
    gap: 6,
  },
  errorText: {
    color: '#ff3b30',
    fontSize: 14,
    fontWeight: '500',
  },
  resendContainer: {
    marginBottom: 30,
  },
  timerText: {
    fontSize: 14,
    color: '#20D5EC',
    fontWeight: '600',
  },
   timerTextActive: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  timerNumber: {
    fontWeight: '600',
    color: '#000',
  },
  resendText: {
    fontSize: 14,
    color: '#20D5EC',
    fontWeight: '600',
  },
  verifyButton: {
    width: '100%',
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  verifyButtonDisabled: {
    backgroundColor: '#20D5EC',
    opacity: 0.5,
  },
  verifyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  helpContainer: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '60%',
  },
  helpText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',

  },
    helpTextII: {
    fontSize: 16,
    color: '#20D5EC',
    fontWeight: '500',

  },
});