import React from 'react';
import { View, StyleSheet, Text, Dimensions, ScrollView } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { ChunkSummary } from '@/types/analyzeTypes';
import { ThemedText } from '@/components/themed-text';

interface AnalysisChartsProps {
    chunks: ChunkSummary[];
}

export function AnalysisCharts({ chunks }: AnalysisChartsProps) {
    if (!chunks || chunks.length === 0) {
        return (
            <View style={styles.container}>
                <ThemedText>No analysis data available.</ThemedText>
            </View>
        );
    }

    const screenWidth = Dimensions.get('window').width;
    const chartWidth = Math.max(screenWidth - 40, chunks.length * 5); // Dynamic width for scrolling
    const totalDuration = chunks[chunks.length - 1].end_time;

    // Data preparation
    // Pitch Accuracy (0.0 - 1.0)
    // Dataset 1: Vocal Accuracy (Blue) - Use null for NO_VOCAL to create gaps
    const pitchData = chunks.map(c =>
        (c.label === 'NO_VOCAL' || c.pitch_accuracy === undefined) ? null : c.pitch_accuracy * 100
    );

    // Dataset 2: No Vocal Line (Gray) - Use 0 (or a small value) for NO_VOCAL, null for Vocal
    const noVocalData = chunks.map(c =>
        (c.label === 'NO_VOCAL' || c.pitch_accuracy === undefined) ? 0 : null
    );

    const volumeData = chunks.map(c => (c.label === 'NO_VOCAL' ? 0 : (c.stats?.rms_mean || 0) * 100));
    const labels = chunks.map((c, i) => (i % 10 === 0 ? Math.floor(c.start_time).toString() : ''));

    const chartConfig = {
        backgroundColor: 'transparent',
        backgroundGradientFrom: 'transparent',
        backgroundGradientTo: 'transparent',
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
        style: {
            borderRadius: 16
        },
        propsForDots: {
            r: "1",
            strokeWidth: "0",
            stroke: "#ffa726"
        },
        // Ensure 0 line is visible
        propsForBackgroundLines: {
            strokeDasharray: "", // solid lines
            stroke: "rgba(255, 255, 255, 0.1)"
        }
    };

    const getAccuracyColor = (accuracy?: number) => {
        if (accuracy === undefined || accuracy === null) return '#000000';
        if (accuracy >= 0.8) return '#363636ff'; // VERY_HIGH
        if (accuracy >= 0.6) return '#5a5a5aff'; // HIGH
        if (accuracy >= 0.4) return '#7a7a7aff'; // MID
        if (accuracy >= 0.2) return '#BDBDBD'; // LOW
        return '#E0E0E0'; // VERY_LOW
    };

    const renderRhythmHeatmap = () => (
        <View style={[styles.heatmapContainer, { width: chartWidth }]}>
            {chunks.map((chunk) => {
                const duration = chunk.end_time - chunk.start_time;
                // chartWidth represents totalDuration.
                const width = (duration / totalDuration) * chartWidth;

                let color = '#000000';
                if (chunk.label !== 'NO_VOCAL') {
                    // Use rhythm_accuracy if available, fallback to tempo_level logic (or mid gray)
                    if (chunk.rhythm_accuracy !== undefined) {
                        color = getAccuracyColor(chunk.rhythm_accuracy);
                    } else {
                        color = '#7a7a7aff';
                    }
                }

                return (
                    <View
                        key={chunk.chunk_id}
                        style={{
                            width: width,
                            height: 24,
                            backgroundColor: color,
                            borderRightWidth: 1,
                            borderColor: 'rgba(255,255,255,0.05)',
                        }}
                    />
                );
            })}
        </View>
    );

    // Create a zero line dataset for the center reference
    const zeroLineData = new Array(pitchData.length).fill(0);

    return (
        <View style={styles.container}>
            <ThemedText type="subtitle" style={styles.title}>Detailed Analysis</ThemedText>

            <ScrollView horizontal showsHorizontalScrollIndicator={true} contentContainerStyle={{ flexDirection: 'column' }}>
                <View>
                    {/* Pitch Chart */}
                    <Text style={styles.chartLabel}>Pitch Accuracy (음정 정확도 %)</Text>
                    <LineChart
                        data={{
                            labels: labels,
                            datasets: [
                                {
                                    data: pitchData as number[], // Cast for TS
                                    color: (opacity = 1) => `rgba(100, 200, 255, ${opacity})`, // Blue for Vocal
                                    strokeWidth: 2
                                },
                                {
                                    data: noVocalData as number[], // Cast for TS
                                    color: (opacity = 1) => `rgba(200, 200, 200, 0.5)`, // Light Gray for No Vocal
                                    withDots: false,
                                    strokeWidth: 2
                                },
                                {
                                    data: new Array(pitchData.length).fill(100), // Max line
                                    color: (opacity = 1) => `rgba(255, 255, 255, 0.1)`,
                                    withDots: false,
                                    strokeWidth: 1
                                }
                            ]
                        }}
                        width={chartWidth}
                        height={120}
                        chartConfig={{
                            ...chartConfig,
                            // Default color is overridden by dataset color
                        }}
                        bezier
                        style={styles.chart}
                        withInnerLines={false}
                        withOuterLines={false}
                        withVerticalLines={false}
                        withHorizontalLines={true}
                        withVerticalLabels={false}
                        fromZero={true}
                        yAxisInterval={25}
                        yAxisSuffix="%"
                    />

                    {/* Volume Chart */}
                    <Text style={styles.chartLabel}>Volume (성량)</Text>
                    <LineChart
                        data={{
                            labels: labels,
                            datasets: [{ data: volumeData }]
                        }}
                        width={chartWidth}
                        height={120}
                        chartConfig={{
                            ...chartConfig,
                            color: (opacity = 1) => `rgba(255, 100, 100, ${opacity})`, // Reddish for volume
                        }}
                        bezier
                        style={styles.chart}
                        withInnerLines={false}
                        withOuterLines={false}
                        withVerticalLines={false}
                        withHorizontalLines={true}
                        withVerticalLabels={false}
                    />

                    {/* Rhythm Heatmap */}
                    <Text style={styles.chartLabel}>Rhythm Accuracy (박자 정확도)</Text>
                    {renderRhythmHeatmap()}

                    {/* Time Axis (Simple) */}
                    <View style={[styles.timeAxis, { width: chartWidth }]}>
                        <Text style={styles.timeText}>0s</Text>
                        <Text style={styles.timeText}>{Math.floor(totalDuration / 2)}s</Text>
                        <Text style={styles.timeText}>{Math.floor(totalDuration)}s</Text>
                    </View>
                </View>
            </ScrollView>

            <View style={styles.footerLegend}>
                <Text style={styles.footerText}>Scroll to view full song →</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginVertical: 20,
        padding: 10,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
    },
    title: {
        marginBottom: 10,
        textAlign: 'center',
    },
    chartLabel: {
        color: '#E0E0E0',
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 10,
        marginTop: 10,
        marginBottom: 5,
    },
    chart: {
        marginVertical: 0,
        borderRadius: 16,
    },
    heatmapContainer: {
        flexDirection: 'row',
        height: 24,
        borderRadius: 6,
        overflow: 'hidden',
        backgroundColor: '#333',
        marginTop: 5,
        marginBottom: 10,
    },
    timeAxis: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 5,
    },
    timeText: {
        color: '#888',
        fontSize: 10,
    },
    footerLegend: {
        marginTop: 10,
        alignItems: 'center',
    },
    footerText: {
        color: '#666',
        fontSize: 11,
    }
});
