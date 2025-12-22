import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { Audio } from 'expo-av';
import { Camera, CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

// Helper function for formatting time
const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
};

// Draggable Text Component
const DraggableText = ({
  text,
  position,
  onPositionChange,
  containerHeight,
  containerWidth,
  headerHeight,
  onTextTap,
}: {
  text: string;
  position: { x: number; y: number };
  onPositionChange: (pos: { x: number; y: number }) => void;
  containerHeight: number;
  containerWidth: number;
  headerHeight: number;
  onTextTap: () => void;
}) => {
  const { PanResponder } = require('react-native');
  const [isDragging, setIsDragging] = useState(false);
  const startPos = useRef({ x: 0, y: 0 });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_evt: any, gestureState: any) => {
        // Only start dragging if there's significant movement
        return Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5;
      },
      onPanResponderGrant: (e: any) => {
        setIsDragging(false);
        startPos.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      },
      onPanResponderMove: (e: any, gestureState: any) => {
        if (Math.abs(gestureState.dx) > 10 || Math.abs(gestureState.dy) > 10) {
          setIsDragging(true);
          const { pageX, pageY } = e.nativeEvent;
          onPositionChange({
            x: Math.max(50, Math.min(containerWidth - 50, pageX)),
            y: Math.max(15, Math.min(containerHeight - 15, pageY - headerHeight)),
          });
        }
      },
      onPanResponderRelease: () => {
        // If it wasn't a drag, treat it as a tap
        if (!isDragging) {
          onTextTap();
        }
        setIsDragging(false);
      },
    })
  ).current;

  return (
    <View
      style={[
        styles.textOverlay,
        {
          left: position.x - 50,
          top: position.y - 15,
        },
      ]}
      {...panResponder.panHandlers}
    >
      <Text style={styles.textOverlayText}>{text}</Text>
    </View>
  );
};

// Video Editor Component
interface VideoEditorProps {
  videoUri: string;
  onRetake: () => void;
  onUse: () => void;
  videoDuration: number;
  setVideoDuration: (duration: number) => void;
  trimStart: number;
  setTrimStart: (start: number) => void;
  trimEnd: number;
  setTrimEnd: (end: number) => void;
  currentTime: number;
  setCurrentTime: (time: number) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  activeTab: 'trim' | 'text';
  setActiveTab: (tab: 'trim' | 'text') => void;
  videoText: string;
  setVideoText: (text: string) => void;
  textPosition: { x: number; y: number };
  setTextPosition: (pos: { x: number; y: number }) => void;
  videoPlayerRef: React.MutableRefObject<any>;
  formatTime: (seconds: number) => string;
  insets: { top: number; bottom: number };
}

const VideoEditor = ({
  videoUri,
  onRetake,
  onUse,
  videoDuration,
  setVideoDuration,
  trimStart,
  setTrimStart,
  trimEnd,
  setTrimEnd,
  currentTime,
  setCurrentTime,
  isPlaying,
  setIsPlaying,
  activeTab,
  setActiveTab,
  videoText,
  setVideoText,
  textPosition,
  setTextPosition,
  videoPlayerRef,
  formatTime,
  insets,
}: VideoEditorProps) => {
  const player = useVideoPlayer(videoUri, (player) => {
    player.loop = false;
    player.muted = false;
    player.play();
  });

  videoPlayerRef.current = player;

  useEffect(() => {
    if (player) {
      const updateDuration = () => {
        if (player.duration) {
          const duration = player.duration;
          setVideoDuration(duration);
          if (trimEnd === 0 || trimEnd > duration) {
            setTrimEnd(duration);
          }
        }
      };

      const updateTime = () => {
        if (player.currentTime !== undefined) {
          setCurrentTime(player.currentTime);
        }
      };

      const subscription = player.addListener('statusChange', (status) => {
        if (status.status === 'readyToPlay') {
          updateDuration();
        }
        const isCurrentlyPlaying = player.playing;
        setIsPlaying(isCurrentlyPlaying);
      });

      const timeInterval = setInterval(updateTime, 100);

      return () => {
        subscription.remove();
        clearInterval(timeInterval);
      };
    }
  }, [player, trimEnd, videoDuration]);

  const textInputRef = useRef<TextInput>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      setIsKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
      setIsKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const handleTextTap = () => {
    // Switch to text tab and focus the input
    setActiveTab('text');
    setTimeout(() => {
      textInputRef.current?.focus();
    }, 100);
  };

  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  const handlePlayPause = () => {
    if (player) {
      // Check player state directly instead of relying on isPlaying state
      if (player.playing) {
        player.pause();
        setIsPlaying(false);
      } else {
        player.play();
        setIsPlaying(true);
      }
    }
  };

  const handleSeek = (value: number) => {
    if (player) {
      player.currentTime = value;
      setCurrentTime(value);
    }
  };

  const handleTrimStartChange = (value: number) => {
    const newStart = Math.min(value, trimEnd - 1);
    setTrimStart(newStart);
    if (player && player.currentTime < newStart) {
      player.currentTime = newStart;
    }
  };

  const handleTrimEndChange = (value: number) => {
    const newEnd = Math.max(value, trimStart + 1);
    setTrimEnd(newEnd);
    if (player && player.currentTime > newEnd) {
      player.currentTime = newEnd;
    }
  };

  return (
    <View style={styles.videoEditorContainer}>
      {/* Header */}
      <View style={[styles.videoEditorHeader, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={onRetake} style={styles.editorCloseButton}>
          <Ionicons name="close" size={28} color="#fff" />
        </Pressable>
        <Text style={styles.editorTitle}>Edit Video</Text>
        <Pressable onPress={onUse} style={styles.editorDoneButton}>
          <Text style={styles.editorDoneText}>Done</Text>
        </Pressable>
      </View>

      {/* Video Player */}
      <View style={styles.videoPlayerContainer}>
        <View style={styles.videoPlayerWrapper}>
          <VideoView
            player={player}
            style={styles.videoPlayer}
            contentFit="contain"
            nativeControls={false}
          />
        </View>
        {videoText && (
          <DraggableText
            text={videoText}
            position={textPosition}
            onPositionChange={setTextPosition}
            containerHeight={height * 0.5}
            containerWidth={width}
            headerHeight={insets.top + 60}
            onTextTap={handleTextTap}
          />
        )}
      </View>

      {/* Playback Controls */}
      <View style={styles.playbackControls}>
        <Pressable onPress={handlePlayPause} style={styles.playButton}>
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={24}
            color="#fff"
          />
        </Pressable>
        <View style={styles.timeContainer}>
          <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
          <Text style={styles.timeText}> / {formatTime(videoDuration)}</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.editorTabs}>
        <Pressable
          style={[styles.editorTab, activeTab === 'trim' && styles.editorTabActive]}
          onPress={() => setActiveTab('trim')}
        >
          <Ionicons
            name="cut"
            size={20}
            color={activeTab === 'trim' ? '#20D5EC' : '#999'}
          />
          <Text
            style={[
              styles.editorTabText,
              activeTab === 'trim' && styles.editorTabTextActive,
            ]}
          >
            Trim
          </Text>
        </Pressable>
        <Pressable
          style={[styles.editorTab, activeTab === 'text' && styles.editorTabActive]}
          onPress={() => setActiveTab('text')}
        >
          <Ionicons
            name="text"
            size={20}
            color={activeTab === 'text' ? '#20D5EC' : '#999'}
          />
          <Text
            style={[
              styles.editorTabText,
              activeTab === 'text' && styles.editorTabTextActive,
            ]}
          >
            Text
          </Text>
        </Pressable>
      </View>

      {/* Tab Content */}
      <View style={styles.editorContent}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 60 : 0}
        >
          <ScrollView
            style={styles.editorContent}
            contentContainerStyle={styles.editorContentContainer}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
        {activeTab === 'trim' && (
          <View style={styles.trimContainer}>
            <Text style={styles.sectionTitle}>Trim Video</Text>
            <View style={styles.trimInfo}>
              <Text style={styles.trimInfoText}>
                Start: {formatTime(trimStart)}
              </Text>
              <Text style={styles.trimInfoText}>
                End: {formatTime(trimEnd)}
              </Text>
              <Text style={styles.trimInfoText}>
                Duration: {formatTime(trimEnd - trimStart)}
              </Text>
            </View>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderLabel}>Start Time</Text>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={videoDuration || 100}
                value={trimStart}
                onValueChange={handleTrimStartChange}
                minimumTrackTintColor="#20D5EC"
                maximumTrackTintColor="#333"
                thumbTintColor="#20D5EC"
              />
              <Text style={styles.sliderValue}>{formatTime(trimStart)}</Text>
            </View>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderLabel}>End Time</Text>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={videoDuration || 100}
                value={trimEnd}
                onValueChange={handleTrimEndChange}
                minimumTrackTintColor="#20D5EC"
                maximumTrackTintColor="#333"
                thumbTintColor="#20D5EC"
              />
              <Text style={styles.sliderValue}>{formatTime(trimEnd)}</Text>
            </View>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderLabel}>Seek</Text>
              <Slider
                style={styles.slider}
                minimumValue={trimStart}
                maximumValue={trimEnd}
                value={currentTime}
                onValueChange={handleSeek}
                minimumTrackTintColor="#fff"
                maximumTrackTintColor="#333"
                thumbTintColor="#fff"
              />
              <Text style={styles.sliderValue}>{formatTime(currentTime)}</Text>
            </View>
          </View>
        )}

        {activeTab === 'text' && (
          <View style={styles.textContainer}>
            <Text style={styles.sectionTitle}>Add Text</Text>
            <TextInput
              ref={textInputRef}
              style={styles.textInput}
              placeholder="Enter text to overlay on video"
              placeholderTextColor="#999"
              value={videoText}
              onChangeText={setVideoText}
              multiline
              returnKeyType="done"
              blurOnSubmit={false}
            />
            <Text style={styles.textHint}>
              Drag the text on the video to reposition it
            </Text>
            {videoText && (
              <View style={styles.textPreview}>
                <Text style={styles.textPreviewLabel}>Preview:</Text>
                <View
                  style={[
                    styles.textPreviewBox,
                    {
                      left: textPosition.x - 50,
                      top: textPosition.y - 15,
                    },
                  ]}
                >
                  <Text style={styles.textPreviewText}>{videoText}</Text>
                </View>
              </View>
            )}
          </View>
        )}
          </ScrollView>
        </KeyboardAvoidingView>
        
        {/* Dismiss Keyboard Button - positioned above keyboard */}
        {activeTab === 'text' && isKeyboardVisible && (
          <Pressable
            style={[
              styles.dismissKeyboardButton,
              { bottom: keyboardHeight + 10 },
            ]}
            onPress={dismissKeyboard}
          >
            <Ionicons name="chevron-down" size={24} color="#20D5EC" />
          </Pressable>
        )}
      </View>
    </View>
  );
};

export default function CreateScreen() {
  const router = useRouter();
  const [showCamera, setShowCamera] = useState(true);
  const [facing, setFacing] = useState<CameraType>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraMode, setCameraMode] = useState<'picture' | 'video'>('picture');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [capturedVideo, setCapturedVideo] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [showFileSizeError, setShowFileSizeError] = useState(false);
  const [isDownloadingVideo, setIsDownloadingVideo] = useState(false);
  // Video editing states
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<'trim' | 'text'>('trim');
  const [videoText, setVideoText] = useState('');
  const [textPosition, setTextPosition] = useState({ x: width / 2, y: height / 2 });
  const videoPlayerRef = useRef<any>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [hasMicrophonePermission, setHasMicrophonePermssion] = useState(false);
  const [audioPermission, requestAudioPermission] = Audio.usePermissions();
  const cameraRef = useRef<CameraView>(null);
  const recordingPromiseRef = useRef<Promise<any> | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cameraReadyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRecordingStartedRef = useRef<boolean>(false);
  const insets = useSafeAreaInsets();

  const MINIMUM_RECORDING_DURATION = 1000;
  const MAX_RECORDING_DURATION = 240; // 4 minutes in seconds
  const MAX_FILE_SIZE_MB = 100;

  // Check for access token on mount - navigate to login if missing
  useEffect(() => {
    const checkAccessToken = async () => {
      try {
        const accessToken = await AsyncStorage.getItem('accessToken');
        if (!accessToken) {
          // No access token - navigate to login with a small delay to avoid navigation conflicts
          setTimeout(() => {
            try {
              router.replace('/auth/sign_in');
            } catch (navError) {
              console.error('[CREATE] Navigation error:', navError);
              // Fallback: try push instead
              try {
                router.push('/auth/sign_in');
              } catch (pushError) {
                console.error('[CREATE] Push navigation also failed:', pushError);
              }
            }
          }, 100);
          return;
        }
      } catch (error) {
        console.error('[CREATE] Error checking access token:', error);
      }
    };
    
    checkAccessToken();
  }, [router]);

  // Reset all video editing states
  const resetVideoEditingState = useCallback(() => {
    setVideoDuration(0);
    setTrimStart(0);
    setTrimEnd(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setActiveTab('trim');
    setVideoText('');
    setTextPosition({ x: width / 2, y: height / 2 });
    if (videoPlayerRef.current) {
      videoPlayerRef.current = null;
    }
  }, []);

  // Reset state when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const checkAndReset = async () => {
        try {
          // Check for access token first
          const accessToken = await AsyncStorage.getItem('accessToken');
          if (!accessToken) {
            // No access token - navigate to login with a small delay to avoid navigation conflicts
            setTimeout(() => {
              try {
                router.replace('/auth/sign_in');
              } catch (navError) {
                console.error('[CREATE] Navigation error:', navError);
                // Fallback: try push instead
                try {
                  router.push('/auth/sign_in');
                } catch (pushError) {
                  console.error('[CREATE] Push navigation also failed:', pushError);
                }
              }
            }, 100);
            return;
          }
        } catch (error) {
          console.error('[CREATE] Error checking access token:', error);
          return;
        }

        // Reset all states when screen is focused
        setShowCamera(true);
        setIsRecording(false);
        setIsCameraReady(false);
        setCameraMode('picture');
        setCapturedPhoto(null);
        setCapturedVideo(null);
        setRecordingDuration(0);
        setShowFileSizeError(false);
        recordingPromiseRef.current = null;
        recordingStartTimeRef.current = 0;
        isRecordingStartedRef.current = false;
        
        // Reset video editing state
        resetVideoEditingState();
        
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
      };

      checkAndReset();

      // Cleanup when screen loses focus
      return () => {
        // Reset video editing state when leaving the screen
        resetVideoEditingState();
        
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
        
        if (cameraReadyTimeoutRef.current) {
          clearTimeout(cameraReadyTimeoutRef.current);
          cameraReadyTimeoutRef.current = null;
        }
      };
    }, [router, resetVideoEditingState, isRecording])
  );

  const handleClose = () => {
    router.push('/(tabs)');
  };

  const handleCameraReady = () => {
    console.log('Camera is ready');
    // Clear any pending timeout
    if (cameraReadyTimeoutRef.current) {
      clearTimeout(cameraReadyTimeoutRef.current);
      cameraReadyTimeoutRef.current = null;
    }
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
    
    // Set a timeout fallback in case onCameraReady doesn't fire
    if (cameraReadyTimeoutRef.current) {
      clearTimeout(cameraReadyTimeoutRef.current);
    }
    
    cameraReadyTimeoutRef.current = setTimeout(() => {
      console.log('Camera ready timeout - forcing ready state');
      setIsCameraReady(true);
      cameraReadyTimeoutRef.current = null;
    }, 2000); // 2 second fallback
    
    // Cleanup timeout on unmount
    return () => {
      if (cameraReadyTimeoutRef.current) {
        clearTimeout(cameraReadyTimeoutRef.current);
        cameraReadyTimeoutRef.current = null;
      }
    };
  }, [facing, cameraMode]);

  const handleUploadChoice = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Please grant permission to access your photo library.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Open video picker directly
      handleVideoSelection();
    } catch (error: any) {
      console.error('Error in handleUploadChoice:', error);
      Alert.alert(
        'Error',
        'An error occurred while selecting the video. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };


  const handleVideoSelection = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: Platform.OS === 'ios',
        quality: 1,
        videoMaxDuration: MAX_RECORDING_DURATION,
        allowsMultipleSelection: false,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        console.log('Selected video:', asset);
        
        // Check file size if it's a video
        if (asset.type === 'video' && asset.fileSize) {
          const fileSizeMB = asset.fileSize / (1024 * 1024);
          if (fileSizeMB > MAX_FILE_SIZE_MB) {
            setShowFileSizeError(true);
            setTimeout(() => {
              setShowFileSizeError(false);
            }, 3000);
            return;
          }
        }
        
        // Reset editing state before setting new video
        resetVideoEditingState();
        
        setIsDownloadingVideo(true);
        
        try {
          // On iOS, verify the video file is accessible
          // If it's from iCloud, ImagePicker should have downloaded it during selection
          if (Platform.OS === 'ios') {
            // Check if the file exists and is accessible
            const fileInfo = await FileSystem.getInfoAsync(asset.uri);
            
            if (!fileInfo.exists && asset.uri.startsWith('ph://')) {
              // If it's still a Photos library URI, try to get the file URI
              // This might happen if the video wasn't fully downloaded
              throw new Error('Video is still in iCloud and not fully downloaded');
            }
          }
          
          // Verify the URI is accessible by checking if it's a file:// URI
          if (asset.uri.startsWith('file://') || asset.uri.startsWith('ph://')) {
            setCapturedVideo(asset.uri);
          } else {
            // If we have a different URI format, use it directly
            setCapturedVideo(asset.uri);
          }
        } catch (videoError: any) {
          console.error('Error accessing video:', videoError);
          if (videoError?.message?.includes('iCloud') || videoError?.message?.includes('not fully downloaded')) {
            Alert.alert(
              'Video Download Required',
              'This video is stored in iCloud and needs to be downloaded to your device first.\n\nPlease:\n• Wait for the video to finish downloading in Photos\n• Or select a video that\'s already downloaded to your device',
              [{ text: 'OK' }]
            );
          } else {
            throw videoError;
          }
        } finally {
          setIsDownloadingVideo(false);
        }
      }
    } catch (error: any) {
      console.error('Error in handleVideoSelection:', error);
      // Handle Photos library errors gracefully
      if (error?.message?.includes('PHPhotosErrorDomain') || error?.code === 3164 || error?.message?.includes('3164')) {
        console.log('Photos library access error - this may be a temporary issue');
        // Show user-friendly error message
        Alert.alert(
          'Video Selection Error',
          'Unable to access the selected video. This may happen if:\n\n• The video is stored in iCloud and not fully downloaded\n• The video is locked or in use by another app\n• There\'s a temporary permission issue\n\nPlease try:\n• Selecting a video that\'s fully downloaded to your device\n• Closing other apps that might be using the video\n• Trying again in a moment',
          [{ text: 'OK' }]
        );
      } else {
        // Show generic error for other issues
        Alert.alert(
          'Error',
          'An error occurred while selecting the video. Please try again.',
          [{ text: 'OK' }]
        );
      }
    }
  };

  const toggleCameraFacing = () => {
    // Clear any existing timeout
    if (cameraReadyTimeoutRef.current) {
      clearTimeout(cameraReadyTimeoutRef.current);
      cameraReadyTimeoutRef.current = null;
    }
    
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
      isRecordingStartedRef.current = false;
      
      await new Promise(resolve => setTimeout(resolve, 300));
      
      recordingStartTimeRef.current = Date.now();
      console.log('Starting recording...');
      
      // Start duration timer
      recordingTimerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
        setRecordingDuration(elapsed);
        
        // Auto-stop at max duration
        if (elapsed >= MAX_RECORDING_DURATION) {
          stopRecording();
        }
      }, 1000);
      
      recordingPromiseRef.current = cameraRef.current.recordAsync({
        maxDuration: MAX_RECORDING_DURATION,
      });
      
      // Mark that recording has started after a short delay
      // This ensures the recording actually begins before we allow stopping
      setTimeout(() => {
        isRecordingStartedRef.current = true;
      }, 500);
      
    } catch (error: any) {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      
      console.error('Error starting recording:', error);
      setIsRecording(false);
      setCameraMode('picture'); 
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
      setRecordingDuration(0);
      isRecordingStartedRef.current = false;
    }
  };

  const stopRecording = async () => {
    if (!cameraRef.current || !isRecording) return;
    
    // Don't allow stopping if recording hasn't actually started yet
    if (!isRecordingStartedRef.current || !recordingPromiseRef.current) {
      console.log('Recording not started yet, waiting...');
      // Wait a bit and try again
      await new Promise(resolve => setTimeout(resolve, 500));
      if (!isRecordingStartedRef.current || !recordingPromiseRef.current) {
        console.log('Recording still not started, canceling stop');
        setIsRecording(false);
        setCameraMode('picture');
        return;
      }
    }
    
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
        try {
          const video = await recordingPromiseRef.current;
          console.log('Video recorded:', video);
          recordingPromiseRef.current = null;
          recordingStartTimeRef.current = 0;
          setRecordingDuration(0);
          
          if (video?.uri) {
            // Reset editing state before setting new video
            resetVideoEditingState();
            
            // Check file size
            try {
              const fileInfo = await FileSystem.getInfoAsync(video.uri);
              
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
          } else {
            // No video URI - recording might have been too short
            throw new Error('No video data produced - recording was too short');
          }
        } catch (promiseError: any) {
          // Handle errors from the recording promise
          const errorMessage = promiseError?.message || '';
          if (errorMessage.includes('no data could be produced') || 
              errorMessage.includes('Recording was stopped before any data could be produced') ||
              errorMessage.includes('No video data produced') ||
              errorMessage.includes('too short')) {
            console.log('Recording too short - no data produced:', errorMessage);
            Alert.alert(
              'Recording Too Short',
              'Please record for at least 1 second.',
              [{ text: 'OK' }]
            );
            recordingPromiseRef.current = null;
            recordingStartTimeRef.current = 0;
            setRecordingDuration(0);
            isRecordingStartedRef.current = false;
            setIsRecording(false);
            setCameraMode('picture');
            return;
          }
          // Re-throw other errors to be caught by outer catch
          throw promiseError;
        }
      }
      
      setIsRecording(false);
      setCameraMode('picture'); 
    } catch (error: any) {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      
      if (error?.message?.includes('no data could be produced') || 
          error?.message?.includes('Recording was stopped before any data could be produced')) {
        console.log('Recording too short - no data produced');
        // Show a user-friendly message
        Alert.alert(
          'Recording Too Short',
          'Please record for at least 1 second.',
          [{ text: 'OK' }]
        );
      } else {
        console.error('Error stopping recording:', error);
      }
      setIsRecording(false);
      setCameraMode('picture'); 
      recordingPromiseRef.current = null;
      recordingStartTimeRef.current = 0;
      setRecordingDuration(0);
      isRecordingStartedRef.current = false;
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
        // If using front camera, flip the image horizontally to prevent mirroring
        if (facing === 'front') {
          try {
            // Manipulate the image directly
            const manipulatedImage = await ImageManipulator.manipulateAsync(
              photo.uri,
              [{ flip: ImageManipulator.FlipType.Horizontal }],
              { 
                compress: 1, 
                format: ImageManipulator.SaveFormat.JPEG
              }
            );
            setCapturedPhoto(manipulatedImage.uri);
          } catch (manipulateError: any) {
            console.error('Error manipulating image:', manipulateError);
            // If manipulation fails (e.g., Photos library access error on iOS),
            // gracefully fall back to using the original image
            // The image will still be usable, just not flipped
            setCapturedPhoto(photo.uri);
          }
        } else {
          setCapturedPhoto(photo.uri);
        }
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
    resetVideoEditingState();
  };

  const [isTrimming, setIsTrimming] = useState(false);

  const handleUseVideo = async () => {
    if (capturedVideo) {
      // Check if video needs to be trimmed
      const needsTrimming = trimStart > 0 || (trimEnd > 0 && trimEnd < videoDuration);
      
      if (needsTrimming && trimEnd > trimStart) {
        try {
          setIsTrimming(true);
          
          // Trim the video using FFmpeg
          const trimmedVideoUri = await trimVideo(capturedVideo, trimStart, trimEnd);
          
          setIsTrimming(false);
          
          // Navigate to upload screen with trimmed video URI (no trim parameters needed)
          router.push({
            pathname: '/upload',
            params: { 
              videoUri: trimmedVideoUri,
            },
          });
        } catch (error: any) {
          console.error('Error trimming video:', error);
          setIsTrimming(false);
          
          const errorMessage = error?.message || 'Failed to trim video';
          const isFFmpegError = errorMessage.includes('FFmpeg') || 
                                errorMessage.includes('development build') ||
                                errorMessage.includes('native module');
          
          Alert.alert(
            isFFmpegError ? 'Trimming Not Available' : 'Error',
            isFFmpegError
              ? 'Video trimming requires a development build with FFmpeg support. FFmpeg is not available in Expo Go. The full video will be uploaded instead.'
              : 'Failed to trim video. The full video will be uploaded instead.',
            [
              {
                text: 'Upload Full Video',
                onPress: () => {
                  router.push({
                    pathname: '/upload',
                    params: { videoUri: capturedVideo },
                  });
                  setCapturedVideo(null);
                  resetVideoEditingState();
                },
              },
              { text: 'Cancel', style: 'cancel' },
            ]
          );
          return;
        }
      } else {
        // No trimming needed, use original video
        router.push({
          pathname: '/upload',
          params: { videoUri: capturedVideo },
        });
      }
      
      setCapturedVideo(null);
      resetVideoEditingState();
    }
  };

  // Function to trim video using FFmpeg
  // Note: FFmpeg requires a development build (not available in Expo Go)
  const trimVideo = async (videoUri: string, startTime: number, endTime: number): Promise<string> => {
    // Check if FFmpeg is available before trying to use it
    let RNFFmpeg: any = null;
    
    try {
      // Try to require FFmpeg module - this will fail in Expo Go with native module error
      RNFFmpeg = require('react-native-ffmpeg');
    } catch (e: any) {
      // Module doesn't exist or native module error - this is expected in Expo Go
      const errorMsg = e?.message || String(e) || 'Unknown error';
      console.log('FFmpeg require error:', errorMsg);
      
      if (errorMsg.includes('native module') || 
          errorMsg.includes('doesn\'t exist') || 
          errorMsg.includes('Invariant Violation')) {
        throw new Error(
          'FFmpeg not available. Video trimming requires a development build with react-native-ffmpeg installed. ' +
          'FFmpeg is not available in Expo Go. The full video will be uploaded instead.'
        );
      }
      throw new Error(
        'FFmpeg module not found. Video trimming requires a development build. ' +
        'The full video will be uploaded instead.'
      );
    }
    
    // Check if FFmpeg methods are available (might fail in Expo Go even if module exists)
    if (!RNFFmpeg || typeof RNFFmpeg.executeAsync !== 'function') {
      throw new Error(
        'FFmpeg is not properly configured. Video trimming requires a development build. ' +
        'The full video will be uploaded instead.'
      );
    }
    
    try {
      // Calculate duration
      const duration = endTime - startTime;
      
      // Create output path for trimmed video
      const trimmedVideoPath = `${FileSystem.cacheDirectory}trimmed_${Date.now()}.mp4`;
      
      // Build FFmpeg command to trim video
      // -ss: start time, -t: duration, -i: input, -c copy: copy codecs (fast), -avoid_negative_ts make_zero: fix timestamps
      const command = `-ss ${startTime} -i "${videoUri}" -t ${duration} -c copy -avoid_negative_ts make_zero "${trimmedVideoPath}"`;
      
      console.log('Trimming video with command:', command);
      
      // Execute FFmpeg command
      const returnCode = await RNFFmpeg.executeAsync(command);
      
      if (returnCode === 0) {
        console.log('Video trimmed successfully:', trimmedVideoPath);
        return trimmedVideoPath;
      } else {
        throw new Error(`FFmpeg returned code ${returnCode}`);
      }
    } catch (error: any) {
      console.error('Video trimming error:', error);
      // Re-throw the error with context
      if (error.message && (error.message.includes('development build') || 
                            error.message.includes('not available') || 
                            error.message.includes('FFmpeg') ||
                            error.message.includes('native module'))) {
        throw error;
      }
      throw new Error(
        'Failed to trim video. ' + (error.message || 'Unknown error') + 
        ' The full video will be uploaded instead.'
      );
    }
  };

  const handleRecordPress = () => {
    if (!isCameraReady) {
      console.log('Please wait for camera to be ready');
      return;
    }
    
    // Start recording video on tap
    if (!isRecording) {
      startRecording();
    }
  };

  const handleStopRecording = () => {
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

            {isDownloadingVideo && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={styles.loadingText}>Preparing video...</Text>
              </View>
            )}
            
            <View style={[styles.bottomControls, { paddingBottom: insets.bottom + 20 }]}>
              <View style={styles.instructionsContainer}>
                <Text style={styles.instructionText}>
                  {isRecording 
                    ? `🔴 ${Math.floor(recordingDuration / 60)}:${String(recordingDuration % 60).padStart(2, '0')} / 4:00` 
                    : 'Tap to start recording video'}
                </Text>
                {!isRecording && (
                  <Text style={styles.videoLimitText}>
                    📹 Video: Max 4 mins • Max 100 MB
                  </Text>
                )}
              </View>
              
              <View style={styles.recordControls}>
                <Pressable
                  style={styles.uploadButton}
                  onPress={handleUploadChoice}
                  disabled={!isCameraReady || isRecording || isDownloadingVideo}
                >
                  <Ionicons 
                    name="cloud-upload-outline" 
                    size={24} 
                    color={isCameraReady && !isRecording && !isDownloadingVideo ? "#fff" : "#666"} 
                  />
                </Pressable>
                
                {!isRecording ? (
                  <Pressable
                    style={[
                      styles.recordButton, 
                      !isCameraReady && styles.recordButtonDisabled
                    ]}
                    onPress={handleRecordPress}
                    disabled={!isCameraReady}
                  >
                    <View style={styles.recordIcon} />
                  </Pressable>
                ) : (
                  <Pressable
                    style={[styles.recordButton, styles.recordButtonActive]}
                    onPress={handleStopRecording}
                  >
                    <View style={styles.stopIcon} />
                  </Pressable>
                )}
              </View>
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

      {/* Trimming Loading Modal */}
      <Modal
        visible={isTrimming}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.trimmingModalContainer}>
          <View style={styles.trimmingModalContent}>
            <ActivityIndicator size="large" color="#20D5EC" />
            <Text style={styles.trimmingModalText}>Trimming video...</Text>
            <Text style={styles.trimmingModalSubtext}>This may take a moment</Text>
          </View>
        </View>
      </Modal>

      {/* Video Editor Modal */}
      <Modal
        visible={capturedVideo !== null && !isTrimming}
        transparent={false}
        animationType="slide"
        onRequestClose={handleRetakeVideo}
      >
        {capturedVideo && <VideoEditor 
          videoUri={capturedVideo}
          onRetake={handleRetakeVideo}
          onUse={handleUseVideo}
          videoDuration={videoDuration}
          setVideoDuration={setVideoDuration}
          trimStart={trimStart}
          setTrimStart={setTrimStart}
          trimEnd={trimEnd}
          setTrimEnd={setTrimEnd}
          currentTime={currentTime}
          setCurrentTime={setCurrentTime}
          isPlaying={isPlaying}
          setIsPlaying={setIsPlaying}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          videoText={videoText}
          setVideoText={setVideoText}
          textPosition={textPosition}
          setTextPosition={setTextPosition}
          videoPlayerRef={videoPlayerRef}
          formatTime={formatTime}
          insets={insets}
        />}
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
    paddingTop: 20,
  },
  recordControls: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  uploadButton: {
    position: 'absolute',
    left: width / 2 - 99, // Center - half blue button (35) - gap (8) - upload button width (56)
    width: 48,
    height: 48,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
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
  // Video Editor Styles
  videoEditorContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoEditorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#000',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  editorCloseButton: {
    padding: 8,
  },
  editorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  editorDoneButton: {
    padding: 8,
  },
  editorDoneText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#20D5EC',
  },
  videoPlayerContainer: {
    width: '100%',
    height: height * 0.5,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  videoPlayerWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  textOverlay: {
    position: 'absolute',
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 8,
    zIndex: 10,
  },
  textOverlayText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  playbackControls: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1a1a1a',
    gap: 16,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#20D5EC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  editorTabs: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  editorTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  editorTabActive: {
    borderBottomColor: '#20D5EC',
  },
  editorTabText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '500',
  },
  editorTabTextActive: {
    color: '#20D5EC',
  },
  editorContent: {
    flex: 1,
    backgroundColor: '#000',
  },
  editorContentContainer: {
    padding: 16,
    paddingBottom: 100, // Extra padding for keyboard
  },
  dismissKeyboardButton: {
    position: 'absolute',
    right: 16,
    zIndex: 1000,
    backgroundColor: 'rgba(32, 213, 236, 0.9)',
    borderRadius: 20,
    padding: 10,
    borderWidth: 1,
    borderColor: '#20D5EC',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  trimContainer: {
    gap: 20,
  },
  trimInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#1a1a1a',
    padding: 12,
    borderRadius: 8,
  },
  trimInfoText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  sliderContainer: {
    gap: 8,
  },
  sliderLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderValue: {
    color: '#999',
    fontSize: 12,
    textAlign: 'right',
  },
  textContainer: {
    gap: 16,
  },
  textInput: {
    backgroundColor: '#1a1a1a',
    color: '#fff',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  textHint: {
    color: '#999',
    fontSize: 12,
    fontStyle: 'italic',
  },
  textPreview: {
    marginTop: 16,
    height: 200,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  textPreviewLabel: {
    color: '#999',
    fontSize: 12,
    padding: 8,
  },
  textPreviewBox: {
    position: 'absolute',
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 8,
  },
  textPreviewText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  trimmingModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trimmingModalContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '80%',
  },
  trimmingModalText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 20,
  },
  trimmingModalSubtext: {
    color: '#999',
    fontSize: 14,
    marginTop: 8,
  },
});

