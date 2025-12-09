import { useState, useEffect, useCallback } from 'react';
import { StyleSheet, Button, ActivityIndicator, View, Text, Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Audio } from 'expo-av';
import { router, useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { uploadAudio } from '@/api/analyzeClient';

export default function HomeScreen() {
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [loading, setLoading] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      setFile(result.assets[0]);
      // Stop any previous sound if new file picked
      if (sound) {
        await sound.stopAsync();
        await sound.unloadAsync();
        setSound(null);
        setIsPlaying(false);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  async function toggleSound() {
    if (!file) return;

    try {
      if (sound) {
        if (isPlaying) {
          await sound.stopAsync();
          setIsPlaying(false);
        } else {
          await sound.playAsync();
          setIsPlaying(true);
        }
      } else {
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri: file.uri },
          { shouldPlay: true }
        );
        setSound(newSound);
        setIsPlaying(true);

        newSound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded) {
            if (status.didJustFinish) {
              setIsPlaying(false);
              newSound.setPositionAsync(0);
            }
          }
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to play audio');
      console.error(error);
    }
  }

  // Stop audio when screen loses focus
  useFocusEffect(
    useCallback(() => {
      return () => {
        if (sound) {
          sound.stopAsync();
          setIsPlaying(false);
        }
      };
    }, [sound])
  );

  // Cleanup on unmount
  useEffect(() => {
    return sound
      ? () => {
        sound.unloadAsync();
      }
      : undefined;
  }, [sound]);

  const handleAnalyze = async () => {
    if (!file) return;

    // Stop audio before analyzing/navigating
    if (sound) {
      await sound.stopAsync();
      setIsPlaying(false);
    }

    setLoading(true);
    try {
      const result = await uploadAudio(file.uri);
      // Navigate to result screen with data
      router.push({
        pathname: '/result',
        params: {
          result: JSON.stringify(result),
          audioUri: file.uri,
          filename: file.name
        }
      });
    } catch (err) {
      Alert.alert('Analysis Failed', String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>voco</ThemedText>
      <ThemedText style={styles.subtitle}>Your AI Vocal Coach</ThemedText>

      <View style={styles.content}>
        <Button title="Select Audio File" onPress={pickDocument} />

        {file && (
          <View style={styles.fileInfo}>
            <ThemedText>Selected: {file.name}</ThemedText>
            <View style={styles.spacer} />

            <Button
              title={isPlaying ? "Stop Audio" : "Play Audio"}
              onPress={toggleSound}
              color={isPlaying ? "#F44336" : "#4CAF50"}
            />

            <View style={styles.spacer} />
            {loading ? (
              <ActivityIndicator size="large" />
            ) : (
              <Button title="Analyze Vocal" onPress={handleAnalyze} color="#2196F3" />
            )}
          </View>
        )}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 40,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 50,
    opacity: 0.7,
  },
  content: {
    width: '100%',
    alignItems: 'center',
    gap: 20,
  },
  fileInfo: {
    marginTop: 20,
    alignItems: 'center',
    width: '100%',
  },
  spacer: {
    height: 20,
  },
});
