import AsyncStorage from '@react-native-async-storage/async-storage';
import { PracticeStep, ChunkSummary } from '@/types/analyzeTypes';

export interface HistoryItem {
    id: string;
    createdAt: string;
    songTitle: string;
    takeIndex: number;
    score: number;
    grade: string;
    prob: number;
    feedback: string;
    dashboard_url?: string;
    chunk_summary: ChunkSummary[];
    tags: string[];
    practiceRoutine: PracticeStep[];
    audioUri?: string;
}

const HISTORY_KEY = 'voco_history';

export async function addHistoryItem(item: HistoryItem): Promise<void> {
    try {
        const existing = await getRecentHistory(100);
        const updated = [item, ...existing];
        await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch (e) {
        console.error('Failed to save history item', e);
    }
}

export async function getRecentHistory(limit: number = 50): Promise<HistoryItem[]> {
    try {
        const json = await AsyncStorage.getItem(HISTORY_KEY);
        if (!json) return [];

        const items: HistoryItem[] = JSON.parse(json);
        return items.slice(0, limit);
    } catch (e) {
        console.error('Failed to load history', e);
        return [];
    }
}

export async function getHistoryItem(id: string): Promise<HistoryItem | null> {
    try {
        const items = await getRecentHistory(100);
        return items.find(item => item.id === id) || null;
    } catch (e) {
        console.error('Failed to get history item', e);
        return null;
    }
}

export async function clearHistory(): Promise<void> {
    try {
        await AsyncStorage.removeItem(HISTORY_KEY);
    } catch (e) {
        console.error('Failed to clear history', e);
    }
}
