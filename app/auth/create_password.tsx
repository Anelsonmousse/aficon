import { buildApiUrl } from '@/constants/api';
import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Password() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const email = params.email as string;
    const otp = params.otp as string;
    const userType = params.userType as string | undefined;

    // Debug: Log params when component mounts or params change
    useEffect(() => {
        console.log('Password page - Email:', email);
        console.log('Password page - OTP:', otp);
        console.log('Password page - All params:', params);
    }, [email, otp, params]);

    const dynamicStyles = {
        container: { backgroundColor: isDark ? '#000' : '#fff' },
        title: { color: isDark ? '#fff' : '#000' },
        lockContainer: { backgroundColor: isDark ? '#1a1a1a' : '#fff0f5' },
        inputContainer: {
            backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
            borderColor: isDark ? '#333' : '#ddd',
        },
        input: { color: isDark ? '#fff' : '#000' },
        requirementText: { color: isDark ? '#999' : '#666' },
    };

    // Individual requirements
    const hasMinLength = password.length >= 8 && password.length <= 20;
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[#?!@$%^&*]/.test(password);
    const hasLetterNumberSpecial = hasLetter && hasNumber && hasSpecialChar;
    
    const isStrongPassword = hasMinLength && hasLetterNumberSpecial;

    const isPasswordValid = isStrongPassword;

    const handleNext = async () => {
        if (!isPasswordValid) {
            Alert.alert('Invalid Password', 'Please meet all password requirements');
            return;
        }

        if (!email || !otp) {
            Alert.alert('Error', 'Missing required information. Please start over.');
            router.push('/auth/sign_up_page');
            return;
        }

        setIsSubmitting(true);
        try {
            const encodedEmail = encodeURIComponent(email);
            const encodedPassword = encodeURIComponent(password);
            const encodedOtp = encodeURIComponent(otp);
            const url = `${buildApiUrl('/user/password/reset/')}?email=${encodedEmail}&password=${encodedPassword}&otp=${encodedOtp}`;
            
            console.log('Password reset request:', { email, otp: otp.substring(0, 2) + '****' });
            
            const response = await fetch(url, {
                method: 'PUT',
                headers: {
                    'accept': 'application/json',
                },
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
                    
                    // Store new user stats fields for quick access
                    if (data.followers !== undefined) {
                        await AsyncStorage.setItem('userFollowers', data.followers.toString());
                    }
                    if (data.following !== undefined) {
                        await AsyncStorage.setItem('userFollowing', data.following.toString());
                    }
                    if (data.videos !== undefined) {
                        await AsyncStorage.setItem('userVideos', data.videos.toString());
                    }
                    if (data.likes !== undefined) {
                        await AsyncStorage.setItem('userLikes', data.likes.toString());
                    }
                    
                    console.log('User data and tokens stored successfully');
                } catch (storageError) {
                    console.error('Error storing user data:', storageError);
                    Alert.alert('Warning', 'Account created but failed to save login information. Please sign in again.');
                }

                setIsSubmitting(false);
                // Navigate to sponsor info page for sponsors, birthday for regular users
                if (userType === 'sponsor') {
                  router.push('/auth/sponsor_info');
                } else {
                  router.push('/auth/birthday');
                }
            } else {
                setIsSubmitting(false);
                const errorMsg = typeof data === 'string' ? data : (data.message || data.detail?.[0]?.msg || 'Something went wrong. Please try again.');
                Alert.alert('Error', errorMsg);
            }
        } catch (error) {
            setIsSubmitting(false);
            console.error('Password reset error:', error);
            Alert.alert('Error', 'Unable to connect to the server. Please check your internet connection and try again.');
        }
    };

    return (
        <SafeAreaView style={[styles.container, dynamicStyles.container]} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <MaterialIcons name="arrow-back" size={24} color={isDark ? '#fff' : '#000'} />
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                <View style={styles.titleContainer}>
                    <Text style={[styles.title, dynamicStyles.title]}>Create password</Text>
                    <View style={[styles.lockContainer, dynamicStyles.lockContainer]}>
                        <Text style={styles.lockEmoji}>🔒</Text>
                    </View>
                </View>

                <View style={[styles.inputContainer, dynamicStyles.inputContainer]}>
                    <TextInput
                        style={[styles.input, dynamicStyles.input]}
                        placeholder="Password"
                        placeholderTextColor={isDark ? '#666' : '#999'}
                        secureTextEntry={!showPassword}
                        value={password}
                        onChangeText={setPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                    <TouchableOpacity
                        onPress={() => setShowPassword(!showPassword)}
                        style={styles.eyeButton}
                    >
                        <MaterialIcons
                            name={showPassword ? "visibility" : "visibility-off"}
                            size={24}
                            color={isDark ? '#999' : '#666'}
                        />
                    </TouchableOpacity>
                </View>

                <View style={styles.requirementsContainer}>

                    <View style={styles.requirement}>
                        {hasMinLength ? (
                            <MaterialIcons name="check" size={16} color="#00d65f" />
                        ) : (
                            <FontAwesome name="circle" size={6} color={isDark ? '#999' : '#666'} />
                        )}
                        <Text style={[styles.requirementText, dynamicStyles.requirementText, hasMinLength && styles.requirementMet]}>
                            8 characters (20 max)
                        </Text>
                    </View>

                    <View style={styles.requirement}>
                        {hasLetterNumberSpecial ? (
                            <MaterialIcons name="check" size={16} color="#00d65f" />
                        ) : (
                            <FontAwesome name="circle" size={6} color={isDark ? '#999' : '#666'} />
                        )}
                        <Text style={[styles.requirementText, dynamicStyles.requirementText, hasLetterNumberSpecial && styles.requirementMet]}>
                            1 letter, 1 number 1 special character (#?!@)
                        </Text>
                    </View>

                    <View style={styles.requirement}>
                        {isStrongPassword ? (
                            <MaterialIcons name="check" size={16} color="#00d65f" />
                        ) : (
                            <FontAwesome name="circle" size={6} color={isDark ? '#999' : '#666'} />
                        )}
                        <Text style={[styles.requirementText, dynamicStyles.requirementText, isStrongPassword && styles.requirementMet]}>
                            Strong password
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={[
                        styles.nextButton,
                        (!isPasswordValid || isSubmitting) && styles.nextButtonDisabled
                    ]}
                    onPress={handleNext}
                    disabled={!isPasswordValid || isSubmitting}
                >
                    {isSubmitting ? (
                        <ActivityIndicator color="white" size="small" />
                    ) : (
                        <Text style={styles.nextButtonText}>Continue</Text>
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
        paddingTop: 10,
        paddingBottom: 10,
    },
    backButton: {
        padding: 8,
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 10,
    },
    titleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#000',
        flex: 1,
    },
    lockContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#fff0f5',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 12,
    },
    lockEmoji: {
        fontSize: 40,
    },
    subtitle: {
        fontSize: 15,
        color: '#666',
        marginBottom: 30,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        backgroundColor: '#f9f9f9',
        marginBottom: 30,
    },
    input: {
        flex: 1,
        paddingVertical: 16,
        paddingHorizontal: 16,
        fontSize: 16,
        color: '#000',
    },
    eyeButton: {
        padding: 16,
    },
    requirementsContainer: {
        marginBottom: 30,
        paddingHorizontal: 14,
    },
    requirementsTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#000',
        marginBottom: 16,
    },
    requirement: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    requirementText: {
        fontSize: 15,
        color: '#666',
        marginLeft: 10,
        fontWeight: '400',
    },
    requirementMet: {
        color: '#00d65f',
        fontWeight: '500',
    },
    nextButton: {
        backgroundColor: '#20D5EC',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 'auto',
        marginBottom: 20,
    },
    nextButtonDisabled: {
        backgroundColor: '#20D5EC',
        opacity: 0.5,
    },
    nextButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});