import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import React, { useState } from 'react';
import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Password() {
    const router = useRouter();
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Individual requirements
    const hasMinLength = password.length >= 8 && password.length <= 20;
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[#?!@$%^&*]/.test(password);
    const hasLetterNumberSpecial = hasLetter && hasNumber && hasSpecialChar;
    
    const isStrongPassword = hasMinLength && hasLetterNumberSpecial;

    const isPasswordValid = isStrongPassword;

    const handleNext = () => {
        if (isPasswordValid) {
            router.push('/auth/username');
            alert('Password created successfully!');
        } else {
            alert('Please meet all password requirements');
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <MaterialIcons name="arrow-back" size={24} color="black" />
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                <View style={styles.titleContainer}>
                    <Text style={styles.title}>Create password</Text>
                    <View style={styles.lockContainer}>
                        <Text style={styles.lockEmoji}>🔒</Text>
                    </View>
                </View>

                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder="Password"
                        placeholderTextColor="#999"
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
                            color="#666"
                        />
                    </TouchableOpacity>
                </View>

                <View style={styles.requirementsContainer}>

                    <View style={styles.requirement}>
                        {hasMinLength ? (
                            <MaterialIcons name="check" size={16} color="#00d65f" />
                        ) : (
                            <FontAwesome name="circle" size={6} color="#666" />
                        )}
                        <Text style={[styles.requirementText, hasMinLength && styles.requirementMet]}>
                            8 characters (20 max)
                        </Text>
                    </View>

                    <View style={styles.requirement}>
                        {hasLetterNumberSpecial ? (
                            <MaterialIcons name="check" size={16} color="#00d65f" />
                        ) : (
                            <FontAwesome name="circle" size={6} color="#666" />
                        )}
                        <Text style={[styles.requirementText, hasLetterNumberSpecial && styles.requirementMet]}>
                            1 letter, 1 number 1 special character (#?!@)
                        </Text>
                    </View>

                    <View style={styles.requirement}>
                        {isStrongPassword ? (
                            <MaterialIcons name="check" size={16} color="#00d65f" />
                        ) : (
                            <FontAwesome name="circle" size={6} color="#666" />
                        )}
                        <Text style={[styles.requirementText, isStrongPassword && styles.requirementMet]}>
                            Strong password
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={[
                        styles.nextButton,
                        !isPasswordValid && styles.nextButtonDisabled
                    ]}
                    onPress={handleNext}
                    disabled={!isPasswordValid}
                >
                    <Text style={styles.nextButtonText}>Continue</Text>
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
        backgroundColor: '#ff0050',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 'auto',
        marginBottom: 20,
    },
    nextButtonDisabled: {
        backgroundColor: '#ffb3c9',
    },
    nextButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});