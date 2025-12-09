import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { ChunkSummary } from '@/types/analyzeTypes';
import { ThemedText } from '@/components/themed-text';

interface AnalysisHeatmapProps {
    chunks: ChunkSummary[];
}

export function AnalysisHeatmap({ chunks }: AnalysisHeatmapProps) {
    if (!chunks || chunks.length === 0) {
        return (
            <View style={styles.container}>
                <ThemedText>No analysis data available.</ThemedText>
            </View>
        );
    }

    const totalDuration = chunks[chunks.length - 1].end_time;

    const getLevelColor = (level?: string | null) => {
        switch (level) {
            case 'VERY_LOW': return '#E0E0E0'; // Very Light Gray
            case 'LOW': return '#BDBDBD'; // Light Gray
            case 'MID': return '#7a7a7aff'; // Medium Gray
            case 'HIGH': return '#5a5a5aff'; // Dark Gray
            case 'VERY_HIGH': return '#363636ff'; // Very Dark Gray
            default: return '#000000'; // Black (No Vocal)
        }
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const renderTimeLabels = () => {
        return (
            <View style={styles.timeLabelsContainer}>
                <Text style={styles.timeLabel}>{formatTime(0)}</Text>
                <Text style={styles.timeLabel}>{formatTime(totalDuration * 0.25)}</Text>
                <Text style={styles.timeLabel}>{formatTime(totalDuration * 0.5)}</Text>
                <Text style={styles.timeLabel}>{formatTime(totalDuration * 0.75)}</Text>
                <Text style={styles.timeLabel}>{formatTime(totalDuration)}</Text>
            </View>
        );
    };

    const renderRow = (label: string, levelKey: keyof ChunkSummary, lowDesc: string, highDesc: string) => (
        <View style={styles.rowContainer}>
            <View style={styles.headerRow}>
                <Text style={styles.rowLabel}>{label}</Text>
                <View style={styles.gaugeWrapper}>
                    <View style={styles.gaugeBar}>
                        <View style={[styles.gaugeSegment, { backgroundColor: '#E0E0E0', borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }]} />
                        <View style={[styles.gaugeSegment, { backgroundColor: '#BDBDBD' }]} />
                        <View style={[styles.gaugeSegment, { backgroundColor: '#7a7a7aff' }]} />
                        <View style={[styles.gaugeSegment, { backgroundColor: '#5a5a5aff' }]} />
                        <View style={[styles.gaugeSegment, { backgroundColor: '#363636ff', borderTopRightRadius: 4, borderBottomRightRadius: 4 }]} />
                    </View>
                    <View style={styles.gaugeLabels}>
                        <Text style={styles.gaugeLabelText}>{lowDesc}</Text>
                        <Text style={styles.gaugeLabelText}>보통</Text>
                        <Text style={styles.gaugeLabelText}>{highDesc}</Text>
                    </View>
                </View>
            </View>
            <View style={styles.barContainer}>
                {chunks.map((chunk) => {
                    const duration = chunk.end_time - chunk.start_time;
                    const widthPercent = (duration / totalDuration) * 100;

                    let color = '#000000'; // Default Black (for NO_VOCAL or unknown)
                    if (chunk.label !== 'NO_VOCAL') {
                        color = getLevelColor(chunk[levelKey] as string);
                    }

                    return (
                        <View
                            key={chunk.chunk_id}
                            style={{
                                width: `${widthPercent}%`,
                                height: '100%',
                                backgroundColor: color,
                                borderRightWidth: 1,
                                borderColor: 'rgba(255,255,255,0.05)',
                            }}
                        />
                    );
                })}
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <ThemedText type="subtitle" style={styles.title}>Detailed Analysis</ThemedText>

            {/* Heatmap Rows with Specific Descriptions */}
            {renderRow("Pitch (음정)", "pitch_level", "낮음", "높음")}
            {renderRow("Volume (성량)", "volume_level", "작음", "큼")}
            {renderRow("Rhythm (박자)", "tempo_level", "느림", "빠름")}

            {/* Time Markers */}
            {renderTimeLabels()}

            <View style={styles.footerLegend}>
                <View style={[styles.dot, { backgroundColor: '#000000', borderWidth: 1, borderColor: '#333' }]} />
                <Text style={styles.footerText}>보컬 없음</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginVertical: 20,
        padding: 15,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
    },
    title: {
        marginBottom: 20,
        textAlign: 'center',
    },
    rowContainer: {
        marginBottom: 20,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start', // Align top to handle multi-line right side
        marginBottom: 8,
    },
    rowLabel: {
        color: '#E0E0E0',
        fontSize: 14,
        fontWeight: 'bold',
        marginTop: 4, // Align with the bar
    },
    gaugeWrapper: {
        width: 120, // Fixed width for the gauge
    },
    gaugeBar: {
        flexDirection: 'row',
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
        marginBottom: 4,
    },
    gaugeSegment: {
        flex: 1,
    },
    gaugeLabels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    gaugeLabelText: {
        color: '#888',
        fontSize: 10,
    },
    barContainer: {
        flexDirection: 'row',
        height: 24,
        borderRadius: 6,
        overflow: 'hidden',
        backgroundColor: '#333',
    },
    timeLabelsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: -10, // Pull up closer to the last bar
        marginBottom: 10,
        paddingHorizontal: 0,
    },
    timeLabel: {
        color: '#888',
        fontSize: 10,
        width: 40, // Fixed width to center align
        textAlign: 'center',
    },
    footerLegend: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginTop: 5,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    footerText: {
        color: '#666',
        fontSize: 11,
        marginLeft: 4,
    }
});
