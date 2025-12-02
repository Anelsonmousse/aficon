import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Dimensions, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const { width, height } = Dimensions.get('window');

type SignInModalProps = {
    visible: boolean;
    onClose: () => void;
    onSignUpPress?: () => void; 
};

export default function SignInModal({ visible, onClose, onSignUpPress }: SignInModalProps) {
    const [phoneOrEmail, setPhoneOrEmail] = useState('');

    const handleContinue = () => {
            onClose();
            router.push('/auth/sign_in');
       
    };

    const handleSignUp = () => {
        onClose();
        if (onSignUpPress) {
            onSignUpPress(); 
            router.push('/auth/sign_up');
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
                            <Text style={styles.title}>Log in to Africon</Text>

                            {/* <View style={styles.inputContainer}>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Phone, email, or username"
                                    value={phoneOrEmail}
                                    onChangeText={setPhoneOrEmail}
                                    placeholderTextColor="#999"
                                    autoCapitalize="none"
                                />
                            </View>

                            <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
                                <Text style={styles.continueButtonText}>Continue</Text>
                            </TouchableOpacity>

                            <View style={styles.orDividerContainer}>
                                <View style={styles.orLine} />
                                <Text style={styles.orText}>OR</Text>
                                <View style={styles.orLine} />
                            </View> */}
                            <TouchableOpacity style={styles.socialButton} onPress={handleContinue}>
                                <FontAwesome name="user" size={20} color="#ccc" />
                                <Text style={styles.socialButtonText}>use phone/email/username</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.socialButton}>
                                <FontAwesome name="facebook" size={20} color="#1877F2" />
                                <Text style={styles.socialButtonText}>Continue with Facebook</Text>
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
                                <Text style={styles.bottomText}>Don't have an account? </Text>
                                <TouchableOpacity onPress={handleSignUp}>
                                    <Text style={[styles.bottomText, {color: '#20D5EC'}]}>Sign up</Text>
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
        maxHeight: height * 0.85,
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
        marginBottom: 30,
        color: '#000',
    },
    inputContainer: {
        width: '100%',
        marginBottom: 10,
    },
    input: {
        width: '100%',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        paddingHorizontal: 15,
        paddingVertical: 15,
        fontSize: 16,
        color: '#000',
        backgroundColor: 'white',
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
    orDividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        marginBottom: 20,
    },
    orLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#ddd',
    },
    orText: {
        marginHorizontal: 15,
        color: '#666',
        fontSize: 14,
        fontWeight: '500',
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
        color: '#191818ff',
        marginLeft: 10,
        fontWeight: '700',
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