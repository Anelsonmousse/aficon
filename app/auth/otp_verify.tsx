import { Modal, StyleSheet, Text, TouchableOpacity, View, Dimensions, TextInput, Keyboard, ActivityIndicator } from 'react-native';
import React, { useState, useRef, useEffect } from 'react';
import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
const { width, height } = Dimensions.get('window');

type OTPVerificationProps = {
  visible: boolean;
  onClose: () => void;
  phoneNumber: string;
  countryCode: string;
};

export default function OTPVerification({ visible, onClose }: OTPVerificationProps) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const router = useRouter();
  const params = useLocalSearchParams();

    const phoneNumber = params.phoneNumber as string;
  const countryCode = params.countryCode as string;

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
  }, [visible, timer]);

  useEffect(() => {
    if (visible) {
      setOtp(['', '', '', '', '', '']);
      setTimer(60);
      setCanResend(false);
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 300);
    }
  }, [visible]);

const handleResendCode = () => {
    if (canResend) {
      setOtp(['', '', '', '', '', '']);
      setTimer(60);
      setCanResend(false);
      setIsResending(true);
      inputRefs.current[0]?.focus();
    }
  };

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

  const handleVerify = (otpCode: string) => {
    Keyboard.dismiss();
    console.log('Verifying OTP:', otpCode);
    setIsResending(true);
    
    setTimeout(() => {
      alert('Phone number verified successfully!');

      router.push('/auth/birthday');
    //   onClose();
    }, 500);
  };

const handleResend = () => {
  if (canResend) { 
    setOtp(['', '', '', '', '', '']);
    setTimer(5); 
    setCanResend(false);
    setIsResending(true);
    
    setTimeout(() => {
      setIsResending(false); 
      alert('OTP sent successfully!');
      inputRefs.current[0]?.focus();
    }, 2000); 
  }
};
  const handleManualVerify = () => {
    const otpCode = otp.join('');
    if (otpCode.length === 6) {
      handleVerify(otpCode);
    } else {
      alert('Please enter all 6 digits');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color="black" />
          </TouchableOpacity>
           <TouchableOpacity onPress={onClose} style={styles.backButton}>
            <MaterialIcons name="help-outline" size={24} color="black" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>Enter 6-digit code</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code we sent to{' '}
            <Text style={styles.phoneText}>+{countryCode} {phoneNumber}</Text>
          </Text>

          {/* OTP Input Boxes */}
          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => (inputRefs.current[index] = ref)}
                style={[
                  styles.otpBox,
                  digit ? styles.otpBoxFilled : null,
                ]}
                value={digit}
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
              />
            ))}
          </View>

          <View style={styles.resendContainer}>
  {!canResend ? (
    <Text style={styles.timerTextActive}>
      Resend code in <Text style={styles.timerNumber}>{timer}s</Text>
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
          color="#666" 
        />
      )}
    </TouchableOpacity>
  )}
</View>

          {/* Verify Button */}
          <TouchableOpacity 
            style={[
              styles.verifyButton,
              otp.join('').length !== 6 && styles.verifyButtonDisabled
            ]}
            onPress={handleManualVerify}
            disabled={otp.join('').length !== 6}
          >
            <Text style={styles.verifyButtonText}>Verify</Text>
          </TouchableOpacity>

          {/* Help Text */}
          <TouchableOpacity style={styles.helpContainer}>
            <Text style={styles.helpText}>Didn't get a code? </Text> 
             <Text style={styles.helpTextII}>Request Phone Call</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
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
    paddingTop: 10,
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
    paddingTop: 10,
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
  resendContainer: {
    marginBottom: 30,
  },
  timerText: {
    fontSize: 14,
    color: '#ff0050',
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
    color: '#ff0050',
    fontWeight: '600',
  },
  verifyButton: {
    width: '100%',
    backgroundColor: '#ff0050',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  verifyButtonDisabled: {
    backgroundColor: '#ffb3c9',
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
    color: '#ff0050',
    fontWeight: '500',

  },
});