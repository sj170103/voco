import { useLocalSearchParams, Stack } from 'expo-router';
import { useState, useEffect } from 'react';
import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system';
// @ts-ignore
import { copyAsync } from 'expo-file-system/legacy';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AnalysisResult } from '@/types/analyzeTypes';
import { addHistoryItem, HistoryItem } from '@/storage/historyStore';
import { ResultView } from '@/components/ResultView';

export default function ResultScreen() {
    const { result, audioUri, filename } = useLocalSearchParams<{ result: string, audioUri: string, filename: string }>();
    const [data, setData] = useState<AnalysisResult | null>(null);

    useEffect(() => {
        if (result) {
            try {
                const parsedData: AnalysisResult = JSON.parse(result);
                setData(parsedData);

                // Save to history with audio persistence
                const saveHistory = async () => {
                    let savedAudioUri = undefined;

                    if (audioUri) {
                        try {
                            const fileName = filename || `recording-${Date.now()}.m4a`;

                            // Handle FileSystem API changes (SDK 54+)
                            // @ts-ignore
                            let docDirUri = FileSystem.documentDirectory;
                            if (!docDirUri && FileSystem.Paths?.document) {
                                docDirUri = FileSystem.Paths.document.uri;
                            }
                            // Fallback to cache if document directory is unavailable
                            if (!docDirUri) {
                                // @ts-ignore
                                docDirUri = FileSystem.cacheDirectory;
                            }

                            if (docDirUri) {
                                // Ensure directory ends with slash
                                if (!docDirUri.endsWith('/')) {
                                    docDirUri += '/';
                                }
                                const newPath = docDirUri + fileName;

                                await copyAsync({
                                    from: audioUri,
                                    to: newPath
                                });
                                savedAudioUri = newPath;
                                console.log("Saved audio to:", newPath);
                            } else {
                                console.error("No valid directory found for saving audio");
                            }
                        } catch (err) {
                            console.error("Failed to save audio file for history:", err);
                        }
                    }

                    const historyItem: HistoryItem = {
                        id: Crypto.randomUUID(),
                        createdAt: new Date().toISOString(),
                        songTitle: filename || "Unknown Song",
                        takeIndex: 1,
                        score: parsedData.score,
                        grade: parsedData.grade,
                        prob: parsedData.prob,
                        feedback: parsedData.feedback,
                        dashboard_url: parsedData.dashboard_url,
                        chunk_summary: parsedData.chunk_summary,
                        tags: parsedData.tags || [],
                        practiceRoutine: parsedData.practice_routine || [],
                        audioUri: savedAudioUri
                    };
                    await addHistoryItem(historyItem);
                };
                saveHistory();

            } catch (e) {
                console.error("Failed to parse result", e);
            }
        }
    }, [result, filename, audioUri]);

    if (!data) {
        return (
            <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ThemedText>Loading result...</ThemedText>
            </ThemedView>
        );
    }

    return (
        <ThemedView style={{ flex: 1 }}>
            <Stack.Screen options={{ title: 'Analysis Result' }} />
            <ResultView data={data} filename={filename || "Unknown File"} audioUri={audioUri} />
        </ThemedView>
    );
}
