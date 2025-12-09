import React, { useCallback, useState } from 'react';
import { StyleSheet, FlatList, TouchableOpacity, View, Image, useColorScheme } from 'react-native';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import Animated, {
    interpolate,
    useAnimatedRef,
    useAnimatedStyle,
    useScrollOffset,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { getRecentHistory, HistoryItem } from '@/storage/historyStore';
import { HistoryGraph } from '@/components/historygraph';
import { Fonts, Colors } from '@/constants/theme';

const HEADER_HEIGHT = 250;

export default function HistoryScreen() {
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const router = useRouter();
    const colorScheme = useColorScheme() ?? 'light';
    const scrollRef = useAnimatedRef<Animated.FlatList<HistoryItem>>();
    const scrollOffset = useScrollOffset(scrollRef);

    useFocusEffect(
        useCallback(() => {
            loadHistory();
        }, [])
    );

    const loadHistory = async () => {
        const items = await getRecentHistory();
        setHistory(items);
    };

    const formatDate = (isoString: string) => {
        const date = new Date(isoString);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const headerAnimatedStyle = useAnimatedStyle(() => {
        return {
            transform: [
                {
                    translateY: interpolate(
                        scrollOffset.value,
                        [-HEADER_HEIGHT, 0, HEADER_HEIGHT],
                        [-HEADER_HEIGHT / 2, 0, HEADER_HEIGHT * 0.75]
                    ),
                },
                {
                    scale: interpolate(scrollOffset.value, [-HEADER_HEIGHT, 0, HEADER_HEIGHT], [2, 1, 1]),
                },
            ],
        };
    });

    return (
        <ThemedView style={styles.container}>
            <Animated.FlatList
                ref={scrollRef}
                data={history}
                keyExtractor={(item) => item.id}
                scrollEventThrottle={16}
                ListHeaderComponent={
                    <>
                        <Animated.View
                            style={[
                                styles.header,
                                { backgroundColor: colorScheme === 'dark' ? '#1D3D47' : '#A1CEDC' },
                                headerAnimatedStyle,
                            ]}>
                            <Image
                                source={require('@/assets/images/history.webp')}
                                style={styles.headerImage}
                            />
                        </Animated.View>
                        <View style={styles.contentContainer}>
                            <ThemedText type="title" style={{ fontFamily: Fonts.rounded }}>History</ThemedText>
                            <HistoryGraph
                                data={history}
                                onPointPress={(item) => router.push(`/song/${item.id}`)}
                            />
                        </View>
                    </>
                }
                renderItem={({ item }) => (
                    <View style={styles.itemWrapper}>
                        <Link href={`/song/${item.id}`} asChild>
                            <TouchableOpacity style={styles.item}>
                                <View style={styles.itemInfo}>
                                    <ThemedText type="defaultSemiBold">{item.songTitle}</ThemedText>
                                    <ThemedText style={styles.date}>{formatDate(item.createdAt)}</ThemedText>
                                </View>
                                <View style={styles.scoreContainer}>
                                    <ThemedText type="title" style={styles.score}>{item.score}</ThemedText>
                                    <ThemedText style={styles.grade}>{item.grade}</ThemedText>
                                </View>
                                <IconSymbol name="chevron.right" size={20} color="#888" />
                            </TouchableOpacity>
                        </Link>
                    </View>
                )}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <ThemedText>No history</ThemedText>
                    </View>
                }
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        height: HEADER_HEIGHT,
        overflow: 'hidden',
    },
    headerImage: {
        height: '90%',
        width: '100%',
        bottom: 0,
        left: 0,
        position: 'absolute',
        resizeMode: 'cover',
    },
    contentContainer: {
        padding: 32,
        gap: 16,
    },
    itemWrapper: {
        paddingHorizontal: 32,
    },
    listContent: {
        gap: 12,
        paddingBottom: 10,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        padding: 16,
        borderRadius: 12,
        gap: 12,
    },
    itemInfo: {
        flex: 1,
    },
    date: {
        fontSize: 12,
        color: '#888',
        marginTop: 4,
    },
    scoreContainer: {
        alignItems: 'center',
        marginRight: 8,
    },
    score: {
        fontSize: 24,
        color: '#4CAF50',
    },
    grade: {
        fontSize: 10,
        color: '#888',
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 50,
    },
});
