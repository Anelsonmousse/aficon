import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Dimensions, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import CountryPicker, { Country, CountryCode } from 'react-native-country-picker-modal';

const { width, height } = Dimensions.get('window');

type SignUpProps = {
    visible: boolean;
    onClose: () => void;
    onSignInPress?: () => void; 
};

export default function SignUp({ visible, onClose, onSignInPress }: SignUpProps) {
    const [countryCode, setCountryCode] = useState<CountryCode>('NG');
    const [country, setCountry] = useState<Country | null>(null);
    const [callingCode, setCallingCode] = useState('234');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [showCountryPicker, setShowCountryPicker] = useState(false);
    const [loading, setLoading] = useState(false);

    const onSelectCountry = (selectedCountry: Country) => {
        setCountryCode(selectedCountry.cca2);
        setCountry(selectedCountry);
        setCallingCode(selectedCountry.callingCode[0]);
    };

    const signIn = () => {
        onClose(); 
        if (onSignInPress) {
            onSignInPress(); 
        }
    };

    const handleContinue = () => {
        if (phoneNumber.trim().length > 0) {
            onClose();
            router.push({
                pathname: '/auth/otp_verify',
                params: {
                    phoneNumber: phoneNumber,
                    countryCode: callingCode
                }
            });
        } else {
            alert('Please enter your phone number');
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

                            <View style={styles.phoneInputContainer}>
                                <TouchableOpacity
                                    style={styles.countryCodeButton}
                                    onPress={() => setShowCountryPicker(true)}
                                >
                                    <CountryPicker
                                        countryCode={countryCode}
                                        withFilter
                                        withFlag
                                        withCallingCode
                                        withEmoji
                                        onSelect={onSelectCountry}
                                        visible={showCountryPicker}
                                        onClose={() => setShowCountryPicker(false)}
                                        containerButtonStyle={styles.countryPickerButton}
                                    />
                                    <Text style={styles.countryCodeText}>+{callingCode}</Text>
                                    <MaterialIcons name="arrow-drop-down" size={20} color="black" />
                                </TouchableOpacity>
                                <View style={styles.divider} />

                                <TextInput
                                    style={styles.phoneInput}
                                    placeholder="Phone number"
                                    keyboardType="phone-pad"
                                    value={phoneNumber}
                                    onChangeText={setPhoneNumber}
                                    placeholderTextColor="#999"
                                />
                            </View>

                            <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
                                {loading ? <ActivityIndicator color="white" size="small" /> : <Text style={styles.continueButtonText}>Continue</Text>}
                            </TouchableOpacity>

                            <View style={styles.orDividerContainer}>
                                <View style={styles.orLine} />
                                <Text style={styles.orText}>OR</Text>
                                <View style={styles.orLine} />
                            </View>

                            <TouchableOpacity style={styles.socialButton}>
                                <MaterialIcons name="email" size={20} color="black" />
                                <Text style={styles.socialButtonText}>Continue with email</Text>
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
                                <Text style={styles.bottomText}>Already have an account? </Text>
                                <TouchableOpacity onPress={signIn}>
                                    <Text style={[styles.bottomText, { color: '#ff0050' }]}>Sign in</Text>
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
    phoneInputContainer: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        overflow: 'hidden',
        marginBottom: 10,
    },
    countryCodeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 15,
    },
    countryPickerButton: {
        marginRight: 5,
    },
    countryCodeText: {
        fontSize: 16,
        color: '#000',
        marginRight: 4,
        marginLeft: 5,
    },
    divider: {
        width: 1,
        height: 30,
        backgroundColor: '#ddd',
    },
    phoneInput: {
        flex: 1,
        paddingHorizontal: 15,
        paddingVertical: 15,
        fontSize: 16,
        color: '#000',
    },
    continueButton: {
        width: '100%',
        backgroundColor: '#ff0050',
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