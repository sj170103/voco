import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withSequence,
    withTiming,
    Easing,
} from 'react-native-reanimated';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const CIRCLE_SIZE = 200;

// 시간 상수 (초 단위)
const INHALE_SECONDS = 4;
const HOLD_SECONDS = 4;
const EXHALE_SECONDS = 8;
const CYCLE_SECONDS = INHALE_SECONDS + HOLD_SECONDS + EXHALE_SECONDS;

// ms 단위 duration
const INHALE_DURATION = INHALE_SECONDS * 1000;
const HOLD_DURATION = HOLD_SECONDS * 1000;
const EXHALE_DURATION = EXHALE_SECONDS * 1000;

export function BreathingGuide() {
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? 'light'];

    const scale = useSharedValue(1);
    const rippleScale = useSharedValue(1);
    const opacity = useSharedValue(0.6);
    const rippleOpacity = useSharedValue(0);

    const [seconds, setSeconds] = useState(0);

    // 애니메이션: UI 스레드에서 무한 반복
    useEffect(() => {
        scale.value = withRepeat(
            withSequence(
                withTiming(1.5, {
                    duration: INHALE_DURATION,
                    easing: Easing.inOut(Easing.ease),
                }),
                withTiming(1.5, {
                    duration: HOLD_DURATION,
                }),
                withTiming(1, {
                    duration: EXHALE_DURATION,
                    easing: Easing.inOut(Easing.ease),
                })
            ),
            -1,
            false
        );

        opacity.value = withRepeat(
            withSequence(
                withTiming(1, { duration: INHALE_DURATION }),
                withTiming(1, { duration: HOLD_DURATION }),
                withTiming(0.6, { duration: EXHALE_DURATION })
            ),
            -1,
            false
        );

        rippleScale.value = withRepeat(
            withSequence(
                withTiming(1.8, {
                    duration: INHALE_DURATION,
                    easing: Easing.out(Easing.ease),
                }),
                withTiming(1.8, { duration: HOLD_DURATION }),
                withTiming(1, { duration: EXHALE_DURATION })
            ),
            -1,
            false
        );

        rippleOpacity.value = withRepeat(
            withSequence(
                withTiming(0.4, { duration: INHALE_DURATION }),
                withTiming(0, { duration: HOLD_DURATION }),
                withTiming(0, { duration: EXHALE_DURATION })
            ),
            -1,
            false
        );
    }, []);

    // 텍스트/카운트용 타이머 (1초마다)
    useEffect(() => {
        const interval = setInterval(() => {
            setSeconds(prev => (prev + 1) % CYCLE_SECONDS);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: opacity.value,
    }));

    const rippleStyle = useAnimatedStyle(() => ({
        transform: [{ scale: rippleScale.value }],
        opacity: rippleOpacity.value,
    }));

    const getPhaseInfo = (sec: number) => {
        if (sec < INHALE_SECONDS) {
            return { text: '호흡 들이마시기', count: sec + 1 };
        }
        if (sec < INHALE_SECONDS + HOLD_SECONDS) {
            return {
                text: '호흡 멈추기',
                count: sec - INHALE_SECONDS + 1,
            };
        }
        return {
            text: '호흡 내뱉기',
            count: sec - (INHALE_SECONDS + HOLD_SECONDS) + 1,
        };
    };

    const { text, count } = getPhaseInfo(seconds);

    return (
        <View style={styles.container}>
            <ThemedText
                type="subtitle"
                style={{ marginBottom: 40, fontSize: 24 }}
            >
                {text}
            </ThemedText>
            <View style={styles.circleContainer}>
                {/* Ripple Circle */}
                <Animated.View
                    style={[
                        styles.circle,
                        { backgroundColor: theme.tint, position: 'absolute' },
                        rippleStyle,
                    ]}
                />
                {/* Main Circle */}
                <Animated.View
                    style={[
                        styles.circle,
                        {
                            backgroundColor: theme.tint,
                            alignItems: 'center',
                            justifyContent: 'center',
                        },
                        animatedStyle,
                    ]}
                >
                    <ThemedText
                        style={{
                            color: '#000000ff',
                            fontSize: 48,
                            fontWeight: 'bold',
                            lineHeight: 56,
                        }}
                    >
                        {count}
                    </ThemedText>
                </Animated.View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        height: 320,
    },
    circleContainer: {
        width: CIRCLE_SIZE,
        height: CIRCLE_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
    },
    circle: {
        width: 150,
        height: 150,
        borderRadius: 75,
        position: 'absolute',
    },
});
