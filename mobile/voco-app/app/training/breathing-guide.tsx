import { StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { ThemedView } from '@/components/themed-view';
import { BreathingGuide } from '@/components/training/BreathingGuide';

export default function BreathingGuideScreen() {
    return (
        <>
            <Stack.Screen options={{ title: '복식호흡 타이머' }} />
            <ThemedView style={styles.container}>
                <BreathingGuide />
            </ThemedView>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        justifyContent: 'center',
    },
});
