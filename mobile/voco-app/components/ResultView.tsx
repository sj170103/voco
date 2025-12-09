import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, ScrollView, View, Modal, Button, Image, Text, Alert } from 'react-native';
import { Audio } from 'expo-av';
import { useFocusEffect } from 'expo-router';
import Slider from '@react-native-community/slider';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AnalysisResult } from '@/types/analyzeTypes';
import { API_URL } from '@/api/analyzeClient';
import { PracticeRoutineCard } from '@/components/PracticeRoutineCard';
import { AnalysisCharts } from '@/components/AnalysisCharts';

interface ResultViewProps {
    data: AnalysisResult;
    filename: string;
    audioUri?: string | null;
}

export function ResultView({ data, filename, audioUri }: ResultViewProps) {
    const [sound, setSound] = useState<Audio.Sound | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);

    useFocusEffect(
        useCallback(() => {
            // Screen focused
            return () => {
                // Screen unfocused (blur)
                if (sound) {
                    sound.pauseAsync();
                    setIsPlaying(false);
                }
            };
        }, [sound])
    );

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
            const durationSecs = status.durationMillis ? status.durationMillis / 1000 : 0;
            setDuration(durationSecs);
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
        if (sound && !isNaN(value)) {
            await sound.setPositionAsync(value * 1000);
        }
    };

    const getFriendlyMessage = (score: number) => {
        if (score >= 80) return "잘불렀어요! 🎤";
        if (score >= 65) return "괜찮은것같아요 🎵";
        return "아쉬워요 😅";
    };

    const renderFeedback = (text: string) => {
        const timeRegex = /(\d+(?:[~-]\d+)?초(?:부터\s*\d+초)?)/g;
        const parts = [];
        let lastIndex = 0;
        let match;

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
            if (match.index > lastIndex) {
                const textPart = text.substring(lastIndex, match.index);
                parts.push(...processText(textPart, `text-${lastIndex}`));
            }

            const fullMatch = match[0];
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

    return (
        <ThemedView style={styles.container}>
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
                            maximumValue={duration > 0 ? duration : 1}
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

                {/* Hybrid Charts Visualization */}
                <AnalysisCharts chunks={data.chunk_summary} />

                {data.practice_routine && data.practice_routine.length > 0 && (
                    <PracticeRoutineCard routines={data.practice_routine} />
                )}

                <View style={styles.section}>
                    <ThemedText type="defaultSemiBold">Details</ThemedText>
                    <ThemedText>Vocal Probability: {(data.prob * 100).toFixed(1)}%</ThemedText>
                    <ThemedText>Chunks Analyzed: {data.chunk_summary.length}</ThemedText>
                    {data.tags && data.tags.length > 0 && (
                        <ThemedText>Tags: {data.tags.join(', ')}</ThemedText>
                    )}
                </View>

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
        paddingBottom: 40,
    },
    header: {
        alignItems: 'center',
        marginBottom: 20,
    },
    filename: {
        marginBottom: 5,
        color: '#888',
    },
    score: {
        padding: 10,
        fontSize: 48,
        fontWeight: 'bold',
        color: '#4CAF50',
    },
    friendlyMessage: {
        marginTop: 5,
        fontSize: 18,
    },
    playerContainer: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 15,
        borderRadius: 12,
        marginBottom: 20,
    },
    slider: {
        width: '100%',
        height: 40,
    },
    timeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    timeText: {
        color: '#888',
        fontSize: 12,
    },
    section: {
        marginBottom: 20,
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 15,
        borderRadius: 12,
    },
    feedbackParagraph: {
        marginTop: 5,
        lineHeight: 22,
        color: '#E0E0E0',
    },
    feedbackText: {
        color: '#E0E0E0',
        fontSize: 16,
    },
    boldText: {
        fontWeight: 'bold',
        color: '#FFD700', // Gold color for emphasis
    },
    linkText: {
        color: '#2196F3',
        textDecorationLine: 'underline',
        fontWeight: 'bold',
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.8)',
    },
    modalContent: {
        width: '90%',
        height: '80%',
        backgroundColor: '#1e1e1e',
        borderRadius: 12,
        padding: 10,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
        paddingHorizontal: 10,
    },
    dashboardImage: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
});
