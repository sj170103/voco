import { StyleSheet, View, ScrollView } from 'react-native';
import { Stack } from 'expo-router';
import { PitchTuner } from '@/components/training/PitchTuner';
import { VocalScales } from '@/components/training/VocalScales';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function PitchTunerScreen() {
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? 'light'];

    return (
        <>
            <Stack.Screen options={{ title: '보컬 연습 (Vocal Practice)' }} />
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <View style={styles.tunerSection}>
                    <PitchTuner />
                </View>

                <View style={styles.scalesSection}>
                    <View style={styles.sectionHeader}>
                        <ThemedText type="subtitle">보컬 스케일 (Vocal Scales)</ThemedText>
                        <ThemedText style={{ fontSize: 13, color: '#888', marginTop: 4 }}>
                            스케일을 선택하여 연습하세요
                        </ThemedText>
                    </View>
                    <VocalScales />
                </View>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    tunerSection: {
        flex: 1.2, // Give more space to Tuner
        justifyContent: 'center',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    scalesSection: {
        flex: 1,
        paddingTop: 20,
        paddingBottom: 20,
    },
    sectionHeader: {
        paddingHorizontal: 20,
        marginBottom: 10,
    }
});
