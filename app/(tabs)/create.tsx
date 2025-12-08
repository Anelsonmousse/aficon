import { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Pressable, Text, Platform, ActivityIndicator, Image, Modal, Dimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, CameraType, useCameraPermissions, Camera } from 'expo-camera';
import { Audio } from 'expo-av';
import { useRouter, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { useCallback } from 'react';

const { width, height } = Dimensions.get('window');

export default function CreateScreen() {
  const router = useRouter();
  const [showChoiceModal, setShowChoiceModal] = useState(true);
  const [showCamera, setShowCamera] = useState(false);
  const [facing, setFacing] = useState<CameraType>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraMode, setCameraMode] = useState<'picture' | 'video'>('picture');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [capturedVideo, setCapturedVideo] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [showFileSizeError, setShowFileSizeError] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [hasMicrophonePermission, setHasMicrophonePermssion] = useState(false);
  const [audioPermission, requestAudioPermission] = Audio.usePermissions();
  const cameraRef = useRef<CameraView>(null);
  const recordingPromiseRef = useRef<Promise<any> | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const insets = useSafeAreaInsets();

  const MINIMUM_RECORDING_DURATION = 1000;
  const MAX_RECORDING_DURATION = 240; // 4 minutes in seconds
  const MAX_FILE_SIZE_MB = 100;

  // Reset modal state when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      // Reset all states when screen is focused
      setShowChoiceModal(true);
      setShowCamera(false);
      setIsRecording(false);
      setIsCameraReady(false);
      setCameraMode('picture');
      setCapturedPhoto(null);
      setCapturedVideo(null);
      setRecordingDuration(0);
      setShowFileSizeError(false);
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
      
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }

      // Cleanup when screen loses focus
      return () => {
        // Stop any ongoing recording
        if (isRecording && cameraRef.current) {
          try {
            cameraRef.current.stopRecording();
          } catch (error) {
            console.log('Error stopping recording on unmount:', error);
          }
        }
        
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
      };
    }, [])
  );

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

  const handleRecordChoice = async () => {
    setShowChoiceModal(false);
    setShowCamera(true);
  };

  const handleUploadChoice = async () => {
    setShowChoiceModal(false);
    
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      console.log('Media library permission denied');
      router.push('/(tabs)/');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: false,
      quality: 1,
      videoMaxDuration: MAX_RECORDING_DURATION,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      console.log('Selected media:', asset);
      
      // Check file size if it's a video
      if (asset.type === 'video' && asset.fileSize) {
        const fileSizeMB = asset.fileSize / (1024 * 1024);
        if (fileSizeMB > MAX_FILE_SIZE_MB) {
          setShowFileSizeError(true);
          setTimeout(() => {
            setShowFileSizeError(false);
            router.push('/(tabs)/');
          }, 3000);
          return;
        }
      }
      
      // Handle the uploaded media here
      // You can navigate to an edit screen or process it further
    }
    
    router.push('/(tabs)/');
  };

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
      setRecordingDuration(0);
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      recordingStartTimeRef.current = Date.now();
      console.log('Starting recording...');
      
      // Start duration timer
      recordingTimerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
        setRecordingDuration(elapsed);
      }, 1000);
      
      recordingPromiseRef.current = cameraRef.current.recordAsync({
        maxDuration: MAX_RECORDING_DURATION,
      });
      
      const video = await recordingPromiseRef.current;
      
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      
      setIsRecording(false);
      setCameraMode('picture'); 
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
      setRecordingDuration(0);
      
      if (video?.uri) {
        console.log('Video recorded:', video);
        
        // Check file size using new FileSystem API
        try {
          const fileInfo = await FileSystem.getInfoAsync(video.uri, { size: true });
          
          if (fileInfo.exists && fileInfo.size) {
            const fileSizeMB = fileInfo.size / (1024 * 1024);
            console.log(`Video size: ${fileSizeMB.toFixed(2)} MB`);
            
            if (fileSizeMB > MAX_FILE_SIZE_MB) {
              setShowFileSizeError(true);
              setTimeout(() => setShowFileSizeError(false), 3000);
              return;
            }
          }
          
          setCapturedVideo(video.uri);
        } catch (error) {
          console.error('Error checking file size:', error);
          // If we can't check size, still allow the video
          setCapturedVideo(video.uri);
        }
      }
      
    } catch (error: any) {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      
      if (error?.message?.includes('Recording was stopped')) {
        console.log('Recording was stopped by user');
      } else {
        console.error('Error during recording:', error);
      }
      setIsRecording(false);
      setCameraMode('picture'); 
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
      setRecordingDuration(0);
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
      
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      
      if (recordingPromiseRef.current) {
        const video = await recordingPromiseRef.current;
        console.log('Video recorded:', video);
        recordingPromiseRef.current = null;
        recordingStartTimeRef.current = 0;
        setRecordingDuration(0);
        
        if (video?.uri) {
          // Check file size
          try {
            const fileInfo = await FileSystem.getInfoAsync(video.uri, { size: true });
            
            if (fileInfo.exists && fileInfo.size) {
              const fileSizeMB = fileInfo.size / (1024 * 1024);
              console.log(`Video size: ${fileSizeMB.toFixed(2)} MB`);
              
              if (fileSizeMB > MAX_FILE_SIZE_MB) {
                setShowFileSizeError(true);
                setTimeout(() => setShowFileSizeError(false), 3000);
                setIsRecording(false);
                setCameraMode('picture');
                return;
              }
            }
            
            setCapturedVideo(video.uri);
          } catch (error) {
            console.error('Error checking file size:', error);
            // If we can't check size, still allow the video
            setCapturedVideo(video.uri);
          }
        }
      }
      
      setIsRecording(false);
      setCameraMode('picture'); 
    } catch (error: any) {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      
      if (error?.message?.includes('no data could be produced')) {
        console.log('Recording too short - no data produced');
      } else {
        console.error('Error stopping recording:', error);
      }
      setIsRecording(false);
      setCameraMode('picture'); 
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
      setRecordingDuration(0);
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
    console.log('Using photo:', capturedPhoto);
    setCapturedPhoto(null);
  };

  const handleRetakeVideo = () => {
    setCapturedVideo(null);
  };

  const handleUseVideo = () => {
    console.log('Using video:', capturedVideo);
    setCapturedVideo(null);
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
      {/* Choice Modal */}
      <Modal
        visible={showChoiceModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleClose}
      >
        <View style={styles.choiceModalContainer}>
          <View style={styles.choiceModalContent}>
            <Pressable
              style={styles.choiceCloseButton}
              onPress={handleClose}
            >
              <Ionicons name="close" size={28} color="#fff" />
            </Pressable>

            <Text style={styles.choiceTitle}>Create Content</Text>
            <Text style={styles.choiceSubtitle}>Choose how you want to create</Text>

            <View style={styles.choiceButtonsContainer}>
              <Pressable
                style={styles.choiceButton}
                onPress={handleRecordChoice}
              >
                <View style={styles.choiceIconContainer}>
                  <Ionicons name="videocam" size={40} color="#20D5EC" />
                </View>
                <Text style={styles.choiceButtonTitle}>Record</Text>
                <Text style={styles.choiceButtonDesc}>Take a photo or video</Text>
              </Pressable>

              <Pressable
                style={styles.choiceButton}
                onPress={handleUploadChoice}
              >
                <View style={styles.choiceIconContainer}>
                  <Ionicons name="cloud-upload" size={40} color="#20D5EC" />
                </View>
                <Text style={styles.choiceButtonTitle}>Upload</Text>
                <Text style={styles.choiceButtonDesc}>Choose from gallery</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Camera View */}
      {showCamera && (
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
                  {isRecording 
                    ? `🔴 ${Math.floor(recordingDuration / 60)}:${String(recordingDuration % 60).padStart(2, '0')} / 4:00` 
                    : cameraMode === 'video' 
                    ? '🎥 Video Mode' 
                    : 'Tap for photo • Hold for video'}
                </Text>
                {!isRecording && cameraMode === 'picture' && (
                  <Text style={styles.videoLimitText}>
                    📹 Video: Max 4 mins • Max 100 MB
                  </Text>
                )}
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
            </View>
          </View>
        </CameraView>
      )}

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

      {/* Video Preview Modal */}
      <Modal
        visible={capturedVideo !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={handleRetakeVideo}
      >
        <View style={styles.photoPreviewContainer}>
          <Text style={styles.videoPreviewText}>Video recorded successfully! ✓</Text>
          
          <View style={styles.photoPreviewControls}>
            <Pressable
              style={styles.photoPreviewButton}
              onPress={handleRetakeVideo}
            >
              <Ionicons name="close-circle" size={40} color="#fff" />
              <Text style={styles.photoPreviewButtonText}>Retake</Text>
            </Pressable>
            
            <Pressable
              style={[styles.photoPreviewButton, styles.usePhotoButton]}
              onPress={handleUseVideo}
            >
              <Ionicons name="checkmark-circle" size={40} color="#20D5EC" />
              <Text style={[styles.photoPreviewButtonText, styles.usePhotoButtonText]}>Use Video</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* File Size Error Modal */}
      <Modal
        visible={showFileSizeError}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.errorModalContainer}>
          <View style={styles.errorModalContent}>
            <Ionicons name="warning" size={60} color="#FF6B6B" />
            <Text style={styles.errorTitle}>File Too Large</Text>
            <Text style={styles.errorMessage}>
              Your video exceeds 100 MB. Please record a shorter video or compress it before uploading.
            </Text>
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
    textAlign: 'center',
  },
  videoLimitText: {
    color: '#20D5EC',
    fontSize: 10,
    fontWeight: '500',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
    textAlign: 'center',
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
  usePhotoButton: {},
  usePhotoButtonText: {
    color: '#20D5EC',
  },
  choiceModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  choiceModalContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 400,
    position: 'relative',
  },
  choiceCloseButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    padding: 8,
    zIndex: 10,
  },
  choiceTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  choiceSubtitle: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 32,
  },
  choiceButtonsContainer: {
    gap: 16,
  },
  choiceButton: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  choiceIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(32, 213, 236, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  choiceButtonTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  choiceButtonDesc: {
    fontSize: 14,
    color: '#999',
  },
  videoPreviewText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  errorModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorModalContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF6B6B',
    marginTop: 16,
    marginBottom: 12,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    color: '#ccc',
    textAlign: 'center',
    lineHeight: 24,
  },
});