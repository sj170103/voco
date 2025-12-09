import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { VocalScales } from '@/components/training/VocalScales';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function VocalScalesScreen() {
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? 'light'];

    return (
        <>
            <Stack.Screen options={{ title: '보컬 스케일 (Vocal Scales)' }} />
            <ThemedView style={styles.container}>
                <VocalScales />
            </ThemedView>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
    },
});
