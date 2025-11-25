import { useLocalSearchParams, Stack } from 'expo-router';
import { StyleSheet, ScrollView, View, Modal, Button, Image, TouchableOpacity, Text, Alert } from 'react-native';
import { useState, useEffect } from 'react';
import { Audio } from 'expo-av';
import Slider from '@react-native-community/slider';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AnalysisResult } from '@/types/analyzeTypes';
import { API_URL } from '@/api/analyzeClient';

export default function ResultScreen() {
    const { result, audioUri, filename } = useLocalSearchParams<{ result: string, audioUri: string, filename: string }>();
    const [modalVisible, setModalVisible] = useState(false);
    const [sound, setSound] = useState<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);

    let data: AnalysisResult | null = null;
    try {
        if (result) {
            data = JSON.parse(result);
        }
    } catch (e) {
        console.error("Failed to parse result", e);
    }

    useEffect(() => {
        async function loadSound() {
            if (audioUri) {
                try {
                    const { sound } = await Audio.Sound.createAsync(
                        { uri: audioUri },
                        { shouldPlay: false },
                        onPlaybackStatusUpdate
                    );
                    setSound(sound);
                } catch (error) {
                    console.error("Failed to load sound", error);
                }
            }
        }
        loadSound();

        return () => {
            if (sound) {
                sound.unloadAsync();
            }
        };
    }, [audioUri]);

    const onPlaybackStatusUpdate = (status: any) => {
        if (status.isLoaded) {
            setPosition(status.positionMillis / 1000);
            setDuration(status.durationMillis / 1000);
            setIsPlaying(status.isPlaying);
            if (status.didJustFinish) {
                setIsPlaying(false);
                sound?.setPositionAsync(0);
            }
        }
    };

    const togglePlayback = async () => {
        if (!sound) return;
        if (isPlaying) {
            await sound.pauseAsync();
        } else {
            await sound.playAsync();
        }
    };

    const seekTo = async (seconds: number) => {
        if (!sound) return;
        try {
            await sound.setPositionAsync(seconds * 1000);
            if (!isPlaying) {
                await sound.playAsync();
            }
        } catch (error) {
            Alert.alert("Error", "Failed to seek audio");
        }
    };

    const onSliderValueChange = async (value: number) => {
        if (sound) {
            await sound.setPositionAsync(value * 1000);
        }
    };

    const getFriendlyMessage = (score: number) => {
        if (score >= 80) return "잘불렀어요! 🎤";
        if (score >= 60) return "괜찮은것같아요 🎵";
        return "아쉬워요 😅";
    };

    const renderFeedback = (text: string) => {
        // 1. Split by timestamps first
        const timeRegex = /(\d+(?:~\d+)?초(?:부터\s*\d+초)?)/g;
        const parts = [];
        let lastIndex = 0;
        let match;

        // Helper to process text for bold formatting
        const processText = (content: string, keyPrefix: string) => {
            const boldRegex = /\*\*(.*?)\*\*/g;
            const subParts = [];
            let lastSubIndex = 0;
            let subMatch;

            while ((subMatch = boldRegex.exec(content)) !== null) {
                if (subMatch.index > lastSubIndex) {
                    subParts.push(
                        <Text key={`${keyPrefix}-${lastSubIndex}`} style={styles.feedbackText}>
                            {content.substring(lastSubIndex, subMatch.index)}
                        </Text>
                    );
                }
                subParts.push(
                    <Text key={`${keyPrefix}-${subMatch.index}-bold`} style={[styles.feedbackText, styles.boldText]}>
                        {subMatch[1]}
                    </Text>
                );
                lastSubIndex = boldRegex.lastIndex;
            }

            if (lastSubIndex < content.length) {
                subParts.push(
                    <Text key={`${keyPrefix}-last`} style={styles.feedbackText}>
                        {content.substring(lastSubIndex)}
                    </Text>
                );
            }
            return subParts;
        };

        while ((match = timeRegex.exec(text)) !== null) {
            // Process text before the timestamp
            if (match.index > lastIndex) {
                const textPart = text.substring(lastIndex, match.index);
                parts.push(...processText(textPart, `text-${lastIndex}`));
            }

            // Process the timestamp link
            const fullMatch = match[0];
            // Extract numbers for seeking (using the first number found)
            const numberMatch = /(\d+)/.exec(fullMatch);
            const startTime = numberMatch ? parseInt(numberMatch[1], 10) : 0;

            parts.push(
                <Text
                    key={`link-${match.index}`}
                    style={styles.linkText}
                    onPress={() => seekTo(startTime)}
                >
                    {fullMatch}
                </Text>
            );

            lastIndex = timeRegex.lastIndex;
        }

        // Process remaining text
        if (lastIndex < text.length) {
            const textPart = text.substring(lastIndex);
            parts.push(...processText(textPart, `text-${lastIndex}`));
        }

        return (
            <Text style={styles.feedbackParagraph}>
                {parts}
            </Text>
        );
    };

    if (!data) {
        return (
            <ThemedView style={styles.container}>
                <ThemedText>No result data found.</ThemedText>
            </ThemedView>
        );
    }

    const dashboardUrl = data.dashboard_url ? `${API_URL}${data.dashboard_url}` : null;

    return (
        <ThemedView style={styles.container}>
            <Stack.Screen options={{ title: 'Analysis Result' }} />
            <ScrollView contentContainerStyle={styles.scrollContent}>

                <View style={styles.header}>
                    <ThemedText type="subtitle" style={styles.filename}>{filename || "Unknown File"}</ThemedText>
                    <ThemedText type="title" style={styles.score}>{data.score}</ThemedText>
                    <ThemedText type="subtitle" style={styles.friendlyMessage}>{getFriendlyMessage(data.score)}</ThemedText>
                </View>

                {sound && (
                    <View style={styles.playerContainer}>
                        <Slider
                            style={styles.slider}
                            minimumValue={0}
                            maximumValue={duration}
                            value={position}
                            onSlidingComplete={onSliderValueChange}
                            minimumTrackTintColor="#4CAF50"
                            maximumTrackTintColor="#000000"
                            thumbTintColor="#4CAF50"
                        />
                        <View style={styles.timeContainer}>
                            <Text style={styles.timeText}>{formatTime(position)}</Text>
                            <Text style={styles.timeText}>{formatTime(duration)}</Text>
                        </View>
                        <Button
                            title={isPlaying ? "Pause" : "Play"}
                            onPress={togglePlayback}
                            color="#2196F3"
                        />
                    </View>
                )}

                <View style={styles.section}>
                    <ThemedText type="defaultSemiBold">Feedback</ThemedText>
                    {renderFeedback(data.feedback)}
                </View>

                {dashboardUrl && (
                    <View style={styles.section}>
                        <Button title="Feedback Details" onPress={() => setModalVisible(true)} color="#9C27B0" />
                    </View>
                )}

                <View style={styles.section}>
                    <ThemedText type="defaultSemiBold">Details</ThemedText>
                    <ThemedText>Vocal Probability: {(data.prob * 100).toFixed(1)}%</ThemedText>
                    <ThemedText>Chunks Analyzed: {data.chunk_summary.length}</ThemedText>
                </View>

                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={modalVisible}
                    onRequestClose={() => setModalVisible(false)}
                >
                    <View style={styles.modalContainer}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <ThemedText type="defaultSemiBold">Analysis Dashboard</ThemedText>
                                <Button title="Close" onPress={() => setModalVisible(false)} />
                            </View>
                            {dashboardUrl && (
                                <Image
                                    source={{ uri: dashboardUrl }}
                                    style={styles.dashboardImage}
                                    resizeMode="contain"
                                />
                            )}
                        </View>
                    </View>
                </Modal>

            </ScrollView>
        </ThemedView>
    );
}

const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        gap: 30,
    },
    header: {
        alignItems: 'center',
        marginTop: 20,
    },
    filename: {
        fontSize: 16,
        marginBottom: 10,
        opacity: 0.7,
    },
    score: {
        fontSize: 80,
        fontWeight: 'bold',
        color: '#4CAF50',
    },
    friendlyMessage: {
        fontSize: 24,
        marginTop: 10,
        fontWeight: '600',
    },
    section: {
        gap: 10,
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: 15,
        borderRadius: 10,
    },
    feedbackParagraph: {
        lineHeight: 24,
        color: '#FFFFFF',
    },
    feedbackText: {
        fontSize: 16,
        color: '#FFFFFF',
    },
    boldText: {
        fontWeight: 'bold',
        color: '#FFD700', // Gold color for emphasis
    },
    linkText: {
        fontSize: 16,
        color: '#2196F3',
        fontWeight: 'bold',
        textDecorationLine: 'underline',
    },
    playerContainer: {
        alignItems: 'center',
        marginVertical: 10,
        backgroundColor: 'rgba(0,0,0,0.05)',
        padding: 15,
        borderRadius: 10,
    },
    slider: {
        width: '100%',
        height: 40,
    },
    timeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 10,
    },
    timeText: {
        fontSize: 12,
        color: '#888',
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.8)',
    },
    modalContent: {
        width: '95%',
        height: '90%',
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 10,
        alignItems: 'center',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        marginBottom: 10,
        paddingHorizontal: 10,
    },
    dashboardImage: {
        width: '100%',
        height: '90%',
    },
});
