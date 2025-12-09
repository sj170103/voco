import { StyleSheet, ScrollView } from 'react-native';
import { Stack } from 'expo-router';
import { ThemedView } from '@/components/themed-view';
import { VideoList } from '@/components/training/VideoList';

export default function VideosScreen() {
    return (
        <>
            <Stack.Screen options={{ title: '보컬 트레이닝 영상' }} />
            <ThemedView style={styles.container}>
                <ScrollView>
                    <VideoList />
                </ScrollView>
            </ThemedView>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
