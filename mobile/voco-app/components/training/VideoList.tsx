import React from 'react';
import { StyleSheet, TouchableOpacity, View, Linking, Platform, FlatList, Image } from 'react-native'; // Image 추가
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { TRAINING_CATEGORIES, TRAINING_VIDEOS, VideoItem } from '@/data/trainingData';

export function VideoList() {
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? 'light'];

    const openYouTubeVideo = async (videoId: string) => {
        const appUrl = Platform.OS === 'ios' ? `youtube://${videoId}` : `vnd.youtube:${videoId}`;
        const webUrl = `https://www.youtube.com/watch?v=${videoId}`;

        try {
            const supported = await Linking.canOpenURL(appUrl);
            if (supported) {
                await Linking.openURL(appUrl);
            } else {
                await Linking.openURL(webUrl);
            }
        } catch (error) {
            console.error("An error occurred", error);
            await Linking.openURL(webUrl);
        }
    };

    const renderVideoItem = ({ item }: { item: VideoItem }) => {
        // 썸네일 URL 생성 (mqdefault: 모바일 리스트에 적합한 화질)
        const thumbnailUrl = `https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`;

        return (
            <TouchableOpacity
                style={[styles.videoItem, { backgroundColor: theme.background }]}
                onPress={() => openYouTubeVideo(item.videoId)}
            >
                {/* 썸네일 영역 */}
                <View style={styles.thumbnailContainer}>
                    <Image
                        source={{ uri: thumbnailUrl }}
                        style={styles.thumbnail}
                        resizeMode="cover"
                    />
                    {/* 썸네일 위 플레이 버튼 오버레이 */}
                    <View style={styles.playIconOverlay}>
                        <IconSymbol name="play.fill" size={20} color="#FFFFFF" />
                    </View>
                </View>

                {/* 정보 영역 */}
                <View style={styles.videoInfo}>
                    <ThemedText type="defaultSemiBold" numberOfLines={2} style={{ lineHeight: 20, marginBottom: 4 }}>
                        {item.title}
                    </ThemedText>
                    <View style={styles.metaContainer}>
                        <ThemedText style={{ fontSize: 12, color: theme.tint, fontWeight: '600' }}>{item.channel}</ThemedText>
                        <ThemedText style={{ fontSize: 12, color: '#888' }}> • </ThemedText>
                        <ThemedText style={{ fontSize: 12, color: '#888', flex: 1 }} numberOfLines={1}>{item.desc}</ThemedText>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const renderCategory = ({ item }: { item: typeof TRAINING_CATEGORIES[0] }) => {
        const categoryVideos = TRAINING_VIDEOS.filter(v => v.category === item.id);
        if (categoryVideos.length === 0) return null;

        return (
            <View style={styles.categoryContainer}>
                <View style={styles.categoryHeader}>
                    <ThemedText type="subtitle" style={styles.categoryTitle}>{item.name}</ThemedText>
                    <View style={{ height: 1, flex: 1, backgroundColor: theme.icon + '20', marginLeft: 12 }} />
                </View>
                <FlatList
                    data={categoryVideos}
                    renderItem={renderVideoItem}
                    keyExtractor={video => video.id.toString()}
                    horizontal={false}
                    scrollEnabled={false}
                />
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <FlatList
                data={TRAINING_CATEGORIES}
                renderItem={renderCategory}
                keyExtractor={cat => cat.id}
                scrollEnabled={false}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        paddingTop: 8,
    },
    categoryContainer: {
        marginBottom: 32,
    },
    categoryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    categoryTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    videoItem: {
        flexDirection: 'row',
        marginBottom: 16,
        borderRadius: 12,
        alignItems: 'center', // 세로 중앙 정렬 추가
    },
    thumbnailContainer: {
        marginRight: 12,
        position: 'relative', // 오버레이를 위해 필요
    },
    thumbnail: {
        width: 110,  // 16:9 비율에 가깝게 조정
        height: 62,
        borderRadius: 8,
        backgroundColor: '#2a2a2a', // 로딩 전 배경색
    },
    playIconOverlay: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)', // 약간 어둡게 해서 아이콘 부각
        borderRadius: 8,
    },
    videoInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    metaContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    }
});