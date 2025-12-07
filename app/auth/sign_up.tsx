import { buildApiUrl } from '@/constants/api';
import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const { width, height } = Dimensions.get('window');

type SignUpProps = {
    visible: boolean;
    onClose?: () => void;
    onSignInPress?: () => void; 
};

export default function SignUp({ visible, onClose, onSignInPress }: SignUpProps) {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [showEmailExistsModal, setShowEmailExistsModal] = useState(false);

    const signIn = () => {
        if (onClose) {
            onClose(); 
        }
        if (onSignInPress) {
            onSignInPress(); 
        }
        // Always navigate to sign in page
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
                    if (onClose) {
                        onClose();
                    }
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
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose || undefined}
        >
            <KeyboardAvoidingView
                style={styles.modalOverlay}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => onClose && onClose()}>
                            <MaterialIcons name="help-outline" size={24} color="grey" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => onClose && onClose()}>
                            <MaterialIcons name="close" size={24} color="grey" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView 
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.scrollContent}
                    >
                        <View style={styles.content}>
                            <Text style={styles.title}>Sign up for Africon</Text>
                            <Text style={styles.subtitle}>
                                Create a profile, follow other accounts, make your own videos, and more.
                            </Text>

                            <TextInput
                                style={styles.emailInput}
                                placeholder="Email"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                value={email}
                                onChangeText={setEmail}
                                placeholderTextColor="#999"
                            />

                            <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
                                {loading ? <ActivityIndicator color="white" size="small" /> : <Text style={styles.continueButtonText}>Continue</Text>}
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.socialButton}>
                                <FontAwesome name="google" size={20} color="#DB4437" />
                                <Text style={styles.socialButtonText}>Continue with Google</Text>
                            </TouchableOpacity>

                            <Text style={styles.termsText}>
                                By continuing, you agree to Africon's{' '}
                                <Text style={styles.linkText}>Terms of Service</Text> and confirm that you have read Africon's{' '}
                                <Text style={styles.linkText}>Privacy Policy</Text>
                            </Text>

                            <View style={styles.bottom}>
                                <Text style={styles.bottomText}>Already have an account? </Text>
                                <TouchableOpacity onPress={signIn}>
                                    <Text style={[styles.bottomText, { color: '#20D5EC' }]}>Sign in</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>

            {/* Email Already Exists Modal */}
            <Modal
                visible={showEmailExistsModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowEmailExistsModal(false)}
            >
                <View style={styles.emailExistsModalOverlay}>
                    <View style={styles.emailExistsModalContent}>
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
                                    if (onClose) {
                                        onClose();
                                    }
                                    signIn();
                                }}
                            >
                                <Text style={styles.emailExistsSignInText}>Sign In</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingTop: 20,
        paddingHorizontal: 20,
        paddingBottom: 40,
        maxHeight: height * 0.9,
    },
    scrollContent: {
        flexGrow: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    content: {
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#000',
    },
    subtitle: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        marginBottom: 30,
        paddingHorizontal: 20,
    },
    emailInput: {
        width: '100%',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        paddingHorizontal: 15,
        paddingVertical: 15,
        fontSize: 16,
        color: '#000',
        backgroundColor: '#f9f9f9',
        marginBottom: 10,
    },
    continueButton: {
        width: '100%',
        backgroundColor: '#20D5EC',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 5,
    },
    continueButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
    socialButton: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 15,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ddd',
        marginBottom: 12,
        backgroundColor: 'white',
    },
    socialButtonText: {
        fontSize: 16,
        color: '#000',
        marginLeft: 10,
        fontWeight: '500',
    },
    termsText: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginTop: 20,
        lineHeight: 18,
        paddingHorizontal: 10,
    },
    linkText: {
        color: '#000',
        fontWeight: '600',
    },
    bottom: {
        marginTop: 10,
        backgroundColor: '#f5f5f5',
        width: '100%',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
    },
    bottomText: {
        fontWeight: '600',
        fontSize: 17,
    },
    emailExistsModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    emailExistsModalContent: {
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