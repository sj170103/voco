import React, { useState, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { Audio } from 'expo-av';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { generatePianoTone, NOTE_FREQUENCIES } from '@/utils/audioGenerator';

const SCALES = [
    { id: '3rd', name: '3도 스케일', desc: '도-레-미-레-도 (5음)' },
    { id: '5th', name: '5도 스케일', desc: '도-레-미-파-솔-파-미-레-도 (9음)' },
];

const ROOT_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function VocalScales() {
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? 'light'];
    const [selectedRoot, setSelectedRoot] = useState('C');
    const [isPlaying, setIsPlaying] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [audioCache, setAudioCache] = useState<{ [key: string]: string }>({});

    const getNoteUri = async (note: string): Promise<string | null> => {
        if (audioCache[note]) return audioCache[note];

        const freq = NOTE_FREQUENCIES[note];
        if (!freq) return null;

        try {
            const uri = await generatePianoTone(freq, 0.6); // 0.6s duration
            setAudioCache(prev => ({ ...prev, [note]: uri }));
            return uri;
        } catch (e) {
            console.error("Generation failed", e);
            return null;
        }
    };

    const playSequence = async (noteKeys: string[]) => {
        if (isPlaying || isGenerating) return;
        setIsPlaying(true);

        try {
            // Check if we need to generate any notes first
            const missingNotes = noteKeys.filter(n => !audioCache[n]);
            if (missingNotes.length > 0) {
                setIsGenerating(true);
                // Generate missing notes in parallel
                await Promise.all(missingNotes.map(n => getNoteUri(n)));
                setIsGenerating(false);
            }

            for (const noteKey of noteKeys) {
                const uri = await getNoteUri(noteKey);

                if (uri) {
                    try {
                        const { sound } = await Audio.Sound.createAsync({ uri });
                        await sound.playAsync();
                        // Wait for a bit before next note (arpeggio speed)
                        await new Promise(resolve => setTimeout(resolve, 400));
                        await sound.unloadAsync();
                    } catch (assetError) {
                        console.warn(`Failed to play note ${noteKey}:`, assetError);
                    }
                }
            }
        } catch (error) {
            console.error("Playback error", error);
            Alert.alert("오디오 오류", "오디오 생성 중 문제가 발생했습니다.");
        } finally {
            setIsPlaying(false);
            setIsGenerating(false);
        }
    };

    const playScale = async (scaleId: string) => {
        // Calculate notes based on Root
        const rootIndex = ROOT_NOTES.indexOf(selectedRoot);
        const getNote = (offset: number, octaveOffset: number = 0) => {
            const totalIndex = rootIndex + offset;
            const noteName = ROOT_NOTES[totalIndex % 12];
            // Default to Octave 3 to match Tuner range (C3-B4)
            const baseOctave = 3;
            const finalOctave = baseOctave + Math.floor(totalIndex / 12) + octaveOffset;
            return `${noteName}${finalOctave}`;
        };

        let sequence: string[] = [];

        // 3rd Scale: Do-Re-Mi-Re-Do (0, 2, 4, 2, 0)
        if (scaleId === '3rd') {
            sequence = [getNote(0), getNote(2), getNote(4), getNote(2), getNote(0)];
        }
        // 5th Scale: Do-Re-Mi-Fa-Sol-Fa-Mi-Re-Do (0, 2, 4, 5, 7, 5, 4, 2, 0)
        else if (scaleId === '5th') {
            sequence = [
                getNote(0), getNote(2), getNote(4), getNote(5), getNote(7),
                getNote(5), getNote(4), getNote(2), getNote(0)
            ];
        }

        await playSequence(sequence);

        // Auto-increment Key (Semitone up)
        const nextIndex = (rootIndex + 1) % 12;
        setSelectedRoot(ROOT_NOTES[nextIndex]);
    };

    return (
        <View style={styles.container}>
            {/* Root Note Selector */}
            <View style={styles.rootSelector}>
                <ThemedText style={{ marginRight: 10, fontWeight: '600' }}>Key:</ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {ROOT_NOTES.map((note) => (
                        <TouchableOpacity
                            key={note}
                            style={[
                                styles.rootBtn,
                                selectedRoot === note && { backgroundColor: '#007AFF' } // Blue
                            ]}
                            onPress={() => setSelectedRoot(note)}
                        >
                            <ThemedText style={[
                                { fontSize: 14 },
                                selectedRoot === note && { color: '#fff', fontWeight: 'bold' }
                            ]}>
                                {note}
                            </ThemedText>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 4 }}>
                {SCALES.map((scale) => (
                    <TouchableOpacity
                        key={scale.id}
                        style={[styles.card, { backgroundColor: theme.background, borderColor: 'transparent' }]}
                        onPress={() => playScale(scale.id)}
                        disabled={isPlaying || isGenerating}
                    >
                        <View style={styles.cardHeader}>
                            <View style={[styles.iconBadge, { backgroundColor: theme.tint + '20' }]}>
                                <ThemedText style={{ fontSize: 16, color: (isPlaying || isGenerating) ? '#fff' : '#555' }}>🎵</ThemedText>
                            </View>
                            <ThemedText type="defaultSemiBold" style={{ fontSize: 15, marginBottom: 4 }}>{scale.name}</ThemedText>
                            <ThemedText style={{ fontSize: 11, color: '#666', lineHeight: 14 }} numberOfLines={2}>{scale.desc}</ThemedText>
                        </View>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingVertical: 12,
    },
    rootSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 15,
        height: 40,
    },
    rootBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(0,0,0,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    card: {
        width: 150,
        height: 160,
        padding: 16,
        marginRight: 12,
        borderRadius: 20,
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    cardHeader: {
        alignItems: 'flex-start',
    },
    iconBadge: {
        width: 36,
        height: 36,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardContent: {
        flex: 1,
        justifyContent: 'center',
        marginTop: 8,
    },
    playOverlay: {
        marginTop: 8,
        alignItems: 'flex-end',
    }
});
