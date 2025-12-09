import { useLocalSearchParams, Stack } from 'expo-router';
import { useState, useEffect } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getHistoryItem, HistoryItem } from '@/storage/historyStore';
import { ResultView } from '@/components/ResultView';
import { AnalysisResult } from '@/types/analyzeTypes';

export default function SongDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const [historyItem, setHistoryItem] = useState<HistoryItem | null>(null);

    useEffect(() => {
        if (id) {
            loadData(id);
        }
    }, [id]);

    const loadData = async (itemId: string) => {
        const item = await getHistoryItem(itemId);
        console.log("Loaded history item:", item);
        console.log("Audio URI:", item?.audioUri);
        setHistoryItem(item);
    };

    if (!historyItem) {
        return (
            <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ThemedText>Loading...</ThemedText>
            </ThemedView>
        );
    }

    const analysisResult: AnalysisResult = {
        grade: historyItem.grade,
        score: historyItem.score,
        prob: historyItem.prob || 0,
        feedback: historyItem.feedback || "No feedback available",
        dashboard_url: historyItem.dashboard_url,
        chunk_summary: historyItem.chunk_summary || [],
        tags: historyItem.tags,
        practice_routine: historyItem.practiceRoutine
    };

    return (
        <ThemedView style={{ flex: 1 }}>
            <Stack.Screen options={{ title: historyItem.songTitle }} />
            <ResultView
                data={analysisResult}
                filename={historyItem.songTitle}
                audioUri={historyItem.audioUri}
            />
        </ThemedView>
    );
}
