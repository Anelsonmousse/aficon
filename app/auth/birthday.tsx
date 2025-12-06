import { View, Text, StyleSheet, TouchableOpacity, Platform, useColorScheme } from 'react-native';
import React, { useState } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function Birthday() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [date, setDate] = useState(new Date(2000, 0, 1));
  const [showPicker, setShowPicker] = useState(false);

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#000' : '#fff' },
    title: { color: isDark ? '#fff' : '#000' },
    subtitle: { color: isDark ? '#999' : '#666' },
    dateDisplay: {
      backgroundColor: isDark ? '#1a1a1a' : '#f9f9f9',
      borderColor: isDark ? '#333' : '#ddd',
    },
    dateText: { color: isDark ? '#fff' : '#000' },
    cakeContainer: { backgroundColor: isDark ? '#1a1a1a' : '#fff0f5' },
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (selectedDate) {
      setDate(selectedDate);
    }
  };

  const formatDate = (date: Date) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    return `${month} ${day}, ${year}`;
  };

  const formatDateForAPI = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleNext = () => {
    const today = new Date();
    const birthDate = new Date(date);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 13) {
      alert('You must be at least 13 years old to sign up');
      return;
    }

    const dob = formatDateForAPI(date);
    router.push({
      pathname: '/auth/full_name',
      params: { dob },
    });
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
          <Text style={[styles.title, dynamicStyles.title]}>When's your birthday?</Text>
          <View style={[styles.cakeContainer, dynamicStyles.cakeContainer]}>
            <Text style={styles.cakeEmoji}>🎂</Text>
          </View>
        </View>
        
        <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
          Your birthday won't be shown publicly
        </Text>

        <TouchableOpacity 
          style={[styles.dateDisplay, dynamicStyles.dateDisplay]}
          onPress={() => setShowPicker(true)}
        >
          <Text style={[styles.dateText, dynamicStyles.dateText]}>{formatDate(date)}</Text>
          <MaterialIcons name="arrow-drop-down" size={24} color={isDark ? '#999' : '#666'} />
        </TouchableOpacity>

        {(showPicker || Platform.OS === 'ios') && (
          <View style={styles.pickerContainer}>
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              maximumDate={new Date()}
              minimumDate={new Date(1900, 0, 1)}
              textColor={isDark ? '#fff' : '#000'}
              style={styles.picker}
              themeVariant={isDark ? 'dark' : 'light'}
            />
          </View>
        )}

        <TouchableOpacity 
          style={styles.nextButton} 
          onPress={handleNext}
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
    fontSize: 39,
    fontWeight: 'bold',
    color: '#000',
    flex: 1,
  },
  cakeContainer: {
    width: 100,
    height: 100,
    borderRadius: 40,
    backgroundColor: '#fff0f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: -90,
  },
  cakeEmoji: {
    fontSize: 40,
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    marginBottom: 30,
  },
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#f9f9f9',
    marginBottom: 20,
  },
  dateText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '500',
  },
  pickerContainer: {
    marginBottom: 30,
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    height: 200,
    width: '100%',
  },
  nextButton: {
    backgroundColor: '#20D5EC',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 'auto',
    marginBottom: 20,
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});