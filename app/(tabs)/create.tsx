import { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Pressable, Text, Platform, ActivityIndicator, Image, Modal, Dimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, CameraType, useCameraPermissions, Camera } from 'expo-camera';
import { Audio } from 'expo-av';
import { useRouter } from 'expo-router';

const { width, height } = Dimensions.get('window');

export default function CreateScreen() {
  const router = useRouter();
  const [facing, setFacing] = useState<CameraType>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraMode, setCameraMode] = useState<'picture' | 'video'>('picture');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [hasMicrophonePermission, setHasMicrophonePermssion] = useState(false);
  const [audioPermission, requestAudioPermission] = Audio.usePermissions();
  const cameraRef = useRef<CameraView>(null);
  const recordingPromiseRef = useRef<Promise<any> | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const insets = useSafeAreaInsets();

  const MINIMUM_RECORDING_DURATION = 1000; // 1 second minimum

  const handleClose = () => {
    router.push('/(tabs)/');
  };

  const handleCameraReady = () => {
    console.log('Camera is ready');
    setIsCameraReady(true);
  };

  useEffect(() => {
    (async () => {
      if (!permission?.granted) {
        await requestPermission();
      }
      if (!audioPermission?.granted) {
        await requestAudioPermission();
      }
      const microphonePermission = await Camera.requestMicrophonePermissionsAsync();
      setHasMicrophonePermssion(microphonePermission.status === "granted");
    })();
  }, [permission, audioPermission]);

  useEffect(() => {
    setIsCameraReady(false);
  }, [facing, cameraMode]);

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

    if (!audioPermission?.granted || !hasMicrophonePermission) {
      console.log('Audio/Microphone permission not granted');
      return;
    }
    
    try {
      setCameraMode('video');
      setIsRecording(true);
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      recordingStartTimeRef.current = Date.now();
      console.log('Starting recording...');
      
      recordingPromiseRef.current = cameraRef.current.recordAsync({
        maxDuration: 60, // 60 seconds max
      });
      
      const video = await recordingPromiseRef.current;
      setIsRecording(false);
      setCameraMode('picture'); 
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
      console.log('Video recorded (max duration):', video);
      console.log('Video URI:', video.uri);
      
    } catch (error: any) {
      if (error?.message?.includes('Recording was stopped')) {
        console.log('Recording was stopped by user');
      } else {
        console.error('Error during recording:', error);
      }
      setIsRecording(false);
      setCameraMode('picture'); 
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
    }
  };

  const stopRecording = async () => {
    if (!cameraRef.current || !isRecording) return;
    
    const recordingDuration = Date.now() - recordingStartTimeRef.current;
    
    if (recordingDuration < MINIMUM_RECORDING_DURATION) {
      const remainingTime = MINIMUM_RECORDING_DURATION - recordingDuration;
      console.log(`Waiting ${remainingTime}ms to meet minimum recording duration...`);
      
      await new Promise(resolve => setTimeout(resolve, remainingTime));
    }
    
    try {
      const finalDuration = Date.now() - recordingStartTimeRef.current;
      console.log(`Stopping recording (duration: ${finalDuration}ms)...`);
      
      cameraRef.current.stopRecording();
      
      if (recordingPromiseRef.current) {
        const video = await recordingPromiseRef.current;
        console.log('Video recorded:', video);
        console.log('Video URI:', video.uri);
        recordingPromiseRef.current = null;
        recordingStartTimeRef.current = 0;
      }
      
      setIsRecording(false);
      setCameraMode('picture'); 
    } catch (error: any) {
      if (error?.message?.includes('no data could be produced')) {
        console.log('Recording too short - no data produced');
      } else {
        console.error('Error stopping recording:', error);
      }
      setIsRecording(false);
      setCameraMode('picture'); 
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
    }
  };

  const takePicture = async () => {
    if (!cameraRef.current || !isCameraReady) {
      console.log('Camera not ready yet');
      return;
    }

    if (cameraMode !== 'picture') {
      setCameraMode('picture');
      await new Promise(resolve => setTimeout(resolve, 300));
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
    
    takePicture();
  };

  const handleLongPress = () => {
    if (!isCameraReady) {
      console.log('Please wait for camera to be ready');
      return;
    }
    
    if (!isRecording) {
      startRecording();
    }
  };

  const handlePressOut = () => {
    if (isRecording) {
      stopRecording();
    }
  };

  if (!permission || !audioPermission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  if (!permission.granted || !audioPermission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>We need camera and microphone permissions</Text>
        <Pressable 
          style={styles.button} 
          onPress={async () => {
            await requestPermission();
            await requestAudioPermission();
          }}
        >
          <Text style={styles.buttonText}>Grant Permissions</Text>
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
        mode={cameraMode}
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
            disabled={!isCameraReady || isRecording}
          >
            <Ionicons name="camera-reverse" size={28} color={isCameraReady && !isRecording ? "#fff" : "#666"} />
          </Pressable>

          <View style={styles.bottomControls}>
            <View style={styles.instructionsContainer}>
              <Text style={styles.instructionText}>
                {cameraMode === 'video' ? '🎥 Video Mode' : 'Tap for photo • Hold for video'}
              </Text>
            </View>
            
            <Pressable
              style={[
                styles.recordButton, 
                isRecording && styles.recordButtonActive,
                !isCameraReady && styles.recordButtonDisabled
              ]}
              onPress={handleRecordPress}
              onLongPress={handleLongPress}
              onPressOut={handlePressOut}
              delayLongPress={300}
              disabled={!isCameraReady}
            >
              {isRecording ? (
                <View style={styles.stopIcon} />
              ) : (
                <View style={styles.recordIcon} />
              )}
            </Pressable>
            
            {isRecording && (
              <Text style={styles.recordingText}>🔴 Recording... (hold for 1+ sec)</Text>
            )}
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
  instructionsContainer: {
    marginBottom: 12,
  },
  instructionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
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
  recordingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
    backgroundColor: 'rgba(255,0,0,0.8)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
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
