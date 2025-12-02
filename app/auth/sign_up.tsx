import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Dimensions, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const { width, height } = Dimensions.get('window');

type SignUpProps = {
    visible: boolean;
    onClose: () => void;
    onSignInPress?: () => void; 
};

export default function SignUp({ visible, onClose, onSignInPress }: SignUpProps) {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    const signIn = () => {
        onClose(); 
        if (onSignInPress) {
            onSignInPress(); 
        }
    };

    const handleContinue = () => {
        if (email.trim().length > 0) {
            // Basic email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                alert('Please enter a valid email address');
                return;
            }
            onClose();
            router.push({
                pathname: '/auth/otp_verify',
                params: {
                    email: email
                }
            });
        } else {
            alert('Please enter your email address');
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose}>
                            <MaterialIcons name="help-outline" size={24} color="grey" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={onClose}>
                            <MaterialIcons name="close" size={24} color="grey" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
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
            </View>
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
});