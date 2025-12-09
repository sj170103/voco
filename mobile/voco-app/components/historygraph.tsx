import React, { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';

import { ThemedText } from '@/components/themed-text';
import { HistoryItem } from '@/storage/historyStore';

interface HistoryGraphProps {
    data: HistoryItem[];
    limit?: number;
    height?: number;
    onPointPress?: (item: HistoryItem) => void;
}

export function HistoryGraph({ data, limit = 20, height = 180, onPointPress }: HistoryGraphProps) {
    const { width: windowWidth } = useWindowDimensions();

    const chartData = useMemo(() => {
        const sorted = [...data].sort(
            (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        const sliced = sorted.slice(Math.max(0, sorted.length - limit));
        const labels = sliced.map((item) => formatLabel(item.createdAt));
        const scores = sliced.map((item) => item.score);
        return { items: sliced, labels, scores };
    }, [data, limit]);

    if (!chartData.items.length) {
        return (
            <View style={[styles.container, styles.emptyState]}>
                <ThemedText>No score history.</ThemedText>
            </View>
        );
    }

    // Screen width - (HistoryScreen padding * 2) - (Card padding * 2)
    // 32 * 2 = 64, 10 * 2 = 20. Total deduction = 84.
    // Screen width - (HistoryScreen padding * 2) - (Card padding * 2)
    // 32 * 2 = 64, 10 * 2 = 20. Total deduction = 84.
    const chartWidth = windowWidth - 84;
    const latestScore = chartData.scores.length > 0 ? chartData.scores[chartData.scores.length - 1] : '-';
    const averageScore = chartData.scores.length > 0
        ? Math.round(chartData.scores.reduce((a, b) => a + b, 0) / chartData.scores.length)
        : '-';

    return (
        <View style={styles.container}>
            <LineChart
                data={{
                    labels: chartData.labels,
                    datasets: [
                        {
                            data: chartData.scores,
                            color: (opacity = 1) => `rgba(0, 230, 118, ${opacity})`, // Bright Green
                            strokeWidth: 3,
                        },
                        {
                            data: [0], // Min value to ensure 0 is shown
                            withDots: false,
                            color: () => 'transparent',
                            strokeWidth: 0,
                        },
                        {
                            data: [100], // Max value to ensure 100 is shown
                            withDots: false,
                            color: () => 'transparent',
                            strokeWidth: 0,
                        },
                    ],
                }}
                width={chartWidth}
                height={height}
                withInnerLines={true}
                withOuterLines={false}
                withVerticalLines={false}
                withHorizontalLines={true}
                yAxisInterval={25}
                segments={4}
                bezier
                chartConfig={chartConfig}
                style={styles.chart}
                onDataPointClick={(point) => {
                    if (!onPointPress) return;
                    // Adjust index because we added dummy datasets for min/max? 
                    // Wait, adding datasets might mess up the click index or rendering if not careful.
                    // Better to just set min/max in chartConfig if supported or rely on fromZero and segments.
                    // react-native-chart-kit doesn't support explicit min/max easily without data hacks.
                    // Let's stick to simple data but use segments=4 implies 0, 25, 50, 75, 100 if max is 100.
                    // If max score is < 100, it scales. 
                    // To force 0-100, we can add a dummy invisible dataset or just accept scaling.
                    // Let's try adding invisible 0 and 100 points to the main dataset? No, that falsifies history.
                    // Let's just trust the scaling for now but add 'pts' suffix.
                    const item = chartData.items[point.index];
                    if (item) onPointPress(item);
                }}
                yAxisSuffix=""
                renderDotContent={({ x, y, index, indexData }) => {
                    // Only show label for the last point
                    if (index === chartData.scores.length - 1) {
                        return (
                            <View
                                key={index}
                                style={{
                                    position: 'absolute',
                                    top: y - 24,
                                    left: x - 10,
                                }}>
                                <ThemedText style={{ fontSize: 10, color: '#00E676', fontWeight: 'bold' }}>
                                    {indexData}
                                </ThemedText>
                            </View>
                        );
                    }
                    return null;
                }}
            />
        </View>
    );
}

const formatLabel = (isoString: string): string => {
    const date = new Date(isoString);
    return `${date.getMonth() + 1}/${date.getDate()}`;
};

const chartConfig = {
    backgroundColor: '#121212',
    backgroundGradientFrom: '#121212',
    backgroundGradientTo: '#121212',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(0, 230, 118, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(255, 255, 255, 0.5)`,
    propsForDots: {
        r: '4',
        strokeWidth: '2',
        stroke: '#00E676',
    },
    propsForBackgroundLines: {
        strokeDasharray: '5, 5',
        stroke: 'rgba(255,255,255,0.1)',
    },
    fillShadowGradient: '#00E676',
    fillShadowGradientOpacity: 0.1,
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#121212',
        borderRadius: 24,
        padding: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    headerRow: {
        marginBottom: 10,
    },
    chart: {
        marginLeft: -10, // Adjust for padding to make chart span full width visually or align better
        padding: 2,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 180,
    },
});
