import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Button, Dimensions } from 'react-native';
import { Audio } from 'expo-av';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const ITALIAN_NOTES = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];

// Piano Keys Configuration (C3 to B4 - 2 Octaves)
const PIANO_KEYS = [
    { note: 'C', octave: 3, type: 'white' },
    { note: 'C#', octave: 3, type: 'black' },
    { note: 'D', octave: 3, type: 'white' },
    { note: 'D#', octave: 3, type: 'black' },
    { note: 'E', octave: 3, type: 'white' },
    { note: 'F', octave: 3, type: 'white' },
    { note: 'F#', octave: 3, type: 'black' },
    { note: 'G', octave: 3, type: 'white' },
    { note: 'G#', octave: 3, type: 'black' },
    { note: 'A', octave: 3, type: 'white' },
    { note: 'A#', octave: 3, type: 'black' },
    { note: 'B', octave: 3, type: 'white' },
    { note: 'C', octave: 4, type: 'white' },
    { note: 'C#', octave: 4, type: 'black' },
    { note: 'D', octave: 4, type: 'white' },
    { note: 'D#', octave: 4, type: 'black' },
    { note: 'E', octave: 4, type: 'white' },
    { note: 'F', octave: 4, type: 'white' },
    { note: 'F#', octave: 4, type: 'black' },
    { note: 'G', octave: 4, type: 'white' },
    { note: 'G#', octave: 4, type: 'black' },
    { note: 'A', octave: 4, type: 'white' },
    { note: 'A#', octave: 4, type: 'black' },
    { note: 'B', octave: 4, type: 'white' },
];

export function PitchTuner() {
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [permissionResponse, requestPermission] = Audio.usePermissions();
    const [isListening, setIsListening] = useState(false);
    const [currentNote, setCurrentNote] = useState({ english: '--', italian: '--', octave: 0 });
    const [activeKeyIndex, setActiveKeyIndex] = useState<number | null>(null);

    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? 'light'];

    async function startListening() {
        try {
            if (permissionResponse?.status !== 'granted') {
                await requestPermission();
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.LOW_QUALITY
            );
            setRecording(recording);
            setIsListening(true);

            recording.setOnRecordingStatusUpdate((status) => {
                if (status.metering) {
                    const db = status.metering;
                    const normalized = Math.max(-60, db) + 60; // 0 to 60

                    if (db > -50) {
                        // Map volume to notes (Simulation)
                        // Range 0-60 maps to approx 2 octaves (24 semitones) starting from C3
                        // We map 0-60 to 0-23 index of PIANO_KEYS
                        const keyIndex = Math.floor((normalized / 60) * 23);
                        const safeIndex = Math.max(0, Math.min(keyIndex, 23));

                        const key = PIANO_KEYS[safeIndex];
                        const noteIndex = NOTES.indexOf(key.note);

                        setActiveKeyIndex(safeIndex);
                        setCurrentNote({
                            english: key.note,
                            italian: ITALIAN_NOTES[noteIndex] || key.note,
                            octave: key.octave
                        });
                    } else {
                        setActiveKeyIndex(null);
                        setCurrentNote({ english: '--', italian: '--', octave: 0 });
                    }
                }
            });

        } catch (err) {
            console.error('Failed to start recording', err);
        }
    }

    async function stopListening() {
        setRecording(null);
        setIsListening(false);
        setActiveKeyIndex(null);
        setCurrentNote({ english: '--', italian: '--', octave: 0 });
        await recording?.stopAndUnloadAsync();
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    }

    useEffect(() => {
        return () => {
            if (recording) {
                stopListening();
            }
        };
    }, []);

    const renderPiano = () => {
        // We need to render white keys as a flex row, and black keys absolutely positioned
        const whiteKeys = PIANO_KEYS.filter(k => k.type === 'white');

        return (
            <View style={styles.pianoContainer}>
                {whiteKeys.map((key, index) => {
                    // Find original index to check if active
                    const originalIndex = PIANO_KEYS.findIndex(k => k === key);
                    const isActive = activeKeyIndex === originalIndex;

                    return (
                        <View key={`white-${index}`} style={styles.whiteKeyContainer}>
                            <View style={[
                                styles.whiteKey,
                                isActive && { backgroundColor: theme.tint, opacity: 0.8 }
                            ]}>
                                {isActive && (
                                    <ThemedText style={{ fontSize: 10, color: '#fff', position: 'absolute', bottom: 4 }}>
                                        {key.note}{key.octave}
                                    </ThemedText>
                                )}
                            </View>
                        </View>
                    );
                })}

                {/* Black Keys Overlay */}
                <View style={styles.blackKeysContainer}>
                    {/* 
                      C3-B4: 14 White Keys. 
                      Black keys are at: C#, D#, F#, G#, A#
                      Positions relative to white keys (approx):
                      C# between 1-2
                      D# between 2-3
                      F# between 4-5
                      G# between 5-6
                      A# between 6-7
                      ... repeat for next octave
                    */}
                    {[
                        { left: '10%' }, // C#3
                        { left: '18%' }, // D#3
                        { left: '32%' }, // F#3
                        { left: '39%' }, // G#3
                        { left: '46%' }, // A#3
                        { left: '61%' }, // C#4
                        { left: '68%' }, // D#4
                        { left: '82%' }, // F#4
                        { left: '89%' }, // G#4
                        { left: '96%' }, // A#4
                    ].map((pos, i) => {
                        // We need to map these visual black keys to the actual PIANO_KEYS array to check active state
                        // Black keys in PIANO_KEYS are indices: 1, 3, 6, 8, 10, 13, 15, 18, 20, 22
                        const blackKeyIndices = [1, 3, 6, 8, 10, 13, 15, 18, 20, 22];
                        const keyIndex = blackKeyIndices[i];
                        const isActive = activeKeyIndex === keyIndex;

                        return (
                            <View
                                key={`black-${i}`}
                                style={[
                                    styles.blackKey,
                                    { left: pos.left as any },
                                    isActive && { backgroundColor: '#666' } // Gray when active
                                ]}
                            />
                        );
                    })}
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.displayContainer}>
                <View style={styles.noteDisplay}>
                    <ThemedText type="title" style={{ fontSize: 48, fontWeight: '800', lineHeight: 56 }}>
                        {currentNote.english}<ThemedText style={{ fontSize: 24, fontWeight: '600' }}>{currentNote.octave > 0 ? currentNote.octave : ''}</ThemedText>
                    </ThemedText>
                    <ThemedText style={{ fontSize: 18, color: theme.tint, fontWeight: '600', marginTop: -4 }}>
                        {currentNote.italian} {currentNote.octave > 0 ? currentNote.octave : ''}
                    </ThemedText>
                </View>
            </View>

            {renderPiano()}

            <ThemedText style={{ marginTop: 20, marginBottom: 20, textAlign: 'center' }}>
                {isListening ? "소리를 내어보세요" : "시작 버튼을 눌러주세요"}
            </ThemedText>

            <Button
                title={isListening ? '튜너 중지' : '튜너 시작'}
                onPress={isListening ? stopListening : startListening}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        padding: 24,
        backgroundColor: 'rgba(0,0,0,0.02)',
        borderRadius: 24,
        width: '100%',
    },
    displayContainer: {
        marginBottom: 24,
        alignItems: 'center',
    },
    noteDisplay: {
        alignItems: 'center',
    },
    pianoContainer: {
        width: '100%',
        height: 120,
        position: 'relative',
        flexDirection: 'row',
    },
    whiteKeyContainer: {
        flex: 1,
        paddingHorizontal: 1,
    },
    whiteKey: {
        flex: 1,
        backgroundColor: '#fff',
        borderBottomLeftRadius: 4,
        borderBottomRightRadius: 4,
        borderWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    blackKeysContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 70, // Black keys are shorter
        flexDirection: 'row',
        pointerEvents: 'none', // Let touches pass through to white keys if needed (though we don't have touch here)
    },
    blackKeySpacer: {
        flex: 1, // Matches white key width
    },
    blackKeyWrapper: {
        width: 0, // Wrapper has 0 width, key is absolute centered on it
        alignItems: 'center',
        justifyContent: 'flex-start',
        zIndex: 10,
    },
    blackKey: {
        width: 14, // Fixed width for black keys
        height: 70,
        backgroundColor: '#333',
        borderBottomLeftRadius: 3,
        borderBottomRightRadius: 3,
        marginLeft: -7, // Center on the line between white keys (wrapper is at the edge of previous spacer/white key logic? No, this logic is tricky)
        position: 'absolute', // Ensure absolute positioning works with 'left' style
    }
});
