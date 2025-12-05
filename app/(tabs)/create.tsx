import { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Pressable, Text, Platform, ActivityIndicator, Image, Modal, Dimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';

const { width, height } = Dimensions.get('window');

export default function CreateScreen() {
  const router = useRouter();
  const [facing, setFacing] = useState<CameraType>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const insets = useSafeAreaInsets();

  const handleClose = () => {
    router.push('/(tabs)/');
  };

  const handleCameraReady = () => {
    console.log('Camera is ready');
    setIsCameraReady(true);
  };

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    // Reset camera ready state when facing changes
    setIsCameraReady(false);
  }, [facing]);

  const toggleCameraFacing = () => {
    setIsCameraReady(false);
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const startRecording = async () => {
    if (!cameraRef.current) {
      console.log('Camera ref not available');
      return;
    }

    if (!isCameraReady) {
      console.log('Camera not ready yet, please wait...');
      return;
    }
    
    try {
      setIsRecording(true);
      console.log('Starting recording...');
      const recording = cameraRef.current.recordAsync({
        quality: '720p',
        maxDuration: 60, // 60 seconds max
      });
      console.log('Recording promise created');
      // Note: recordAsync returns a promise that resolves when recording stops
      // We don't await it here, we'll handle it in stopRecording
    } catch (error) {
      console.error('Error starting recording:', error);
      setIsRecording(false);
    }
  };

  const stopRecording = async () => {
    if (!cameraRef.current) return;
    
    try {
      const video = await cameraRef.current.stopRecording();
      setIsRecording(false);
      console.log('Video recorded:', video);
      // Handle the recorded video here (e.g., navigate to preview/edit screen)
    } catch (error) {
      console.error('Error stopping recording:', error);
      setIsRecording(false);
    }
  };

  const takePicture = async () => {
    if (!cameraRef.current || !isCameraReady) {
      console.log('Camera not ready yet');
      return;
    }
    
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 1,
        base64: false,
      });
      console.log('Photo taken:', photo);
      if (photo?.uri) {
        setCapturedPhoto(photo.uri);
      }
    } catch (error) {
      console.error('Error taking picture:', error);
    }
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
  };

  const handleUsePhoto = () => {
    // Handle using the photo (e.g., navigate to edit screen or save)
    console.log('Using photo:', capturedPhoto);
    // For now, just close the preview
    setCapturedPhoto(null);
    // You can add navigation or save logic here
  };

  const handleRecordPress = () => {
    if (!isCameraReady) {
      console.log('Please wait for camera to be ready');
      return;
    }
    
    // Take a picture on single press
    takePicture();
  };

  const handleLongPress = () => {
    if (!isCameraReady) {
      console.log('Please wait for camera to be ready');
      return;
    }
    
    // Start recording on long press
    if (!isRecording) {
      startRecording();
    }
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>We need your permission to use the camera</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        onCameraReady={handleCameraReady}
      >
        <View style={styles.overlay}>
          {!isCameraReady && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.loadingText}>Preparing camera...</Text>
            </View>
          )}
          
          <Pressable
            style={[styles.closeButton, { top: insets.top + 16 }]}
            onPress={handleClose}
          >
            <Ionicons name="close" size={28} color="#fff" />
          </Pressable>
          <Pressable
            style={[styles.flipButton, { top: insets.top + 16 }]}
            onPress={toggleCameraFacing}
            disabled={!isCameraReady}
          >
            <Ionicons name="camera-reverse" size={28} color={isCameraReady ? "#fff" : "#666"} />
          </Pressable>

          <View style={styles.bottomControls}>
            <Pressable
              style={[
                styles.recordButton, 
                isRecording && styles.recordButtonActive,
                !isCameraReady && styles.recordButtonDisabled
              ]}
              onPress={handleRecordPress}
              onLongPress={handleLongPress}
              delayLongPress={300}
              disabled={!isCameraReady}
            >
              {isRecording ? (
                <View style={styles.stopIcon} />
              ) : (
                <View style={styles.recordIcon} />
              )}
            </Pressable>
          </View>
        </View>
      </CameraView>

      {/* Photo Preview Modal */}
      <Modal
        visible={capturedPhoto !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={handleRetake}
      >
        <View style={styles.photoPreviewContainer}>
          {capturedPhoto && (
            <Image 
              source={{ uri: capturedPhoto }} 
              style={styles.photoPreview}
              resizeMode="contain"
            />
          )}
          
          <View style={styles.photoPreviewControls}>
            <Pressable
              style={styles.photoPreviewButton}
              onPress={handleRetake}
            >
              <Ionicons name="close-circle" size={40} color="#fff" />
              <Text style={styles.photoPreviewButtonText}>Retake</Text>
            </Pressable>
            
            <Pressable
              style={[styles.photoPreviewButton, styles.usePhotoButton]}
              onPress={handleUsePhoto}
            >
              <Ionicons name="checkmark-circle" size={40} color="#20D5EC" />
              <Text style={[styles.photoPreviewButtonText, styles.usePhotoButtonText]}>Use Photo</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  closeButton: {
    position: 'absolute',
    left: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 25,
    padding: 12,
    zIndex: 10,
  },
  flipButton: {
    position: 'absolute',
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 25,
    padding: 12,
    zIndex: 10,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    paddingTop: 20,
  },
  recordButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordButtonActive: {
    backgroundColor: '#20D5EC',
    borderColor: '#20D5EC',
  },
  recordIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#20D5EC',
  },
  stopIcon: {
    width: 30,
    height: 30,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  message: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#20D5EC',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
    fontWeight: '500',
  },
  recordButtonDisabled: {
    opacity: 0.5,
  },
  photoPreviewContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoPreview: {
    width: width,
    height: height,
  },
  photoPreviewControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    paddingTop: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  photoPreviewButton: {
    alignItems: 'center',
    gap: 8,
  },
  photoPreviewButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  usePhotoButton: {
    // Additional styling if needed
  },
  usePhotoButtonText: {
    color: '#20D5EC',
  },
});
