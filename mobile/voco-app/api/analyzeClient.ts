import { Platform } from 'react-native';
import { AnalysisResult } from '../types/analyzeTypes';

// Replace with your actual backend IP if testing on device
// For Android Emulator use 'http://10.0.2.2:8000'
// For iOS Simulator use 'http://localhost:8000'
// For Web use 'http://localhost:8000'
export const API_URL = Platform.OS === 'web' ? 'http://localhost:8000' : 'http://192.168.0.13:8000';

export const uploadAudio = async (uri: string): Promise<AnalysisResult> => {
    const formData = new FormData();

    if (Platform.OS === 'web') {
        // On Web, we need to fetch the blob from the URI to append to FormData
        const response = await fetch(uri);
        const blob = await response.blob();
        formData.append('file', blob, 'audio.wav');
    } else {
        // React Native's FormData expects an object with uri, name, type
        // @ts-ignore
        formData.append('file', {
            uri,
            name: 'audio.wav',
            type: 'audio/wav',
        });
    }

    const response = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        body: formData,
        headers: {
            // Content-Type header is set automatically by fetch with FormData
            // On React Native, we might need to set it to multipart/form-data, 
            // but usually it's better to let the browser/engine handle it.
            // However, the previous code had it. Let's keep it for RN but remove for Web if needed.
            // Actually, for FormData, we should NOT set Content-Type manually on Web.
            ...(Platform.OS !== 'web' && { 'Content-Type': 'multipart/form-data' }),
        },
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed: ${response.status} ${errorText}`);
    }

    return response.json();
};
