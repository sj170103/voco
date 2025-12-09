import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from './themed-text';
import { PracticeStep } from '@/types/analyzeTypes';

interface PracticeRoutineCardProps {
    routines: PracticeStep[];
}

export function PracticeRoutineCard({ routines }: PracticeRoutineCardProps) {
    if (!routines || routines.length === 0) {
        return null;
    }

    return (
        <View style={styles.container}>
            <ThemedText type="defaultSemiBold" style={styles.title}>
                오늘 추천 연습 루틴 (10분)
            </ThemedText>
            <View style={styles.list}>
                {routines.map((step, index) => (
                    <View key={index} style={styles.item}>
                        <View style={styles.headerRow}>
                            <ThemedText style={styles.stepTitle}>{step.title}</ThemedText>
                            {step.duration_minutes && (
                                <ThemedText style={styles.duration}>{step.duration_minutes}분</ThemedText>
                            )}
                        </View>
                        <ThemedText style={styles.description}>{step.description}</ThemedText>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 12,
        padding: 16,
        marginVertical: 10,
    },
    title: {
        marginBottom: 12,
        fontSize: 18,
    },
    list: {
        gap: 12,
    },
    item: {
        gap: 4,
        backgroundColor: 'rgba(0,0,0,0.2)',
        padding: 10,
        borderRadius: 8,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    stepTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFD700',
    },
    duration: {
        fontSize: 12,
        color: '#AAA',
    },
    description: {
        fontSize: 14,
        lineHeight: 20,
        color: '#EEE',
    },
});
