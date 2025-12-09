import { StyleSheet, TouchableOpacity, View, Image } from 'react-native';
import { useRouter } from 'expo-router';

import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Fonts, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';


export default function TrainingScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? 'light'];

  const TRAINING_MENU = [
    {
      id: 'practice',
      title: '실시간 음정 & 스케일',
      description: '음정 스케일 연습',
      icon: 'mic.fill',
      route: '/training/pitch-tuner',
    },
    {
      id: 'breathing',
      title: '복식호흡 타이머',
      description: '안정적인 호흡을 위한 가이드',
      icon: 'wind',
      route: '/training/breathing-guide',
    },
    {
      id: 'videos',
      title: '보컬 트레이닝 영상',
      description: '전문가의 보컬 레슨 영상 모음',
      icon: 'play.rectangle.fill',
      route: '/training/videos',
    },
  ] as const;

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
      headerImage={
        <Image
          source={require('@/assets/images/training.webp')}
          style={styles.headerImage}
        />
      }>
      <ThemedView style={styles.titleContainer}>
        <ThemedText
          type="title"
          style={{
            fontFamily: Fonts.rounded,
          }}>
          Training
        </ThemedText>
      </ThemedView>

      <View style={styles.menuContainer}>
        {TRAINING_MENU.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.menuItem, { backgroundColor: theme.background, borderColor: theme.icon }]}
            onPress={() => router.push(item.route)}
          >
            <View style={[styles.iconContainer, { backgroundColor: theme.tint + '15' }]}>
              <IconSymbol name={item.icon as any} size={28} color={theme.tint} />
            </View>
            <View style={styles.textContainer}>
              <ThemedText type="defaultSemiBold">{item.title}</ThemedText>
              <ThemedText style={{ fontSize: 12, color: '#888' }}>{item.description}</ThemedText>
            </View>
            <IconSymbol name="chevron.right" size={20} color={theme.icon} />
          </TouchableOpacity>
        ))}
      </View>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  headerImage: {
    height: '100%',
    width: '100%',
    bottom: 0,
    left: 0,
    position: 'absolute',
    resizeMode: 'cover',
  },
  titleContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 2,
  },
  menuContainer: {
    marginTop: 16,
    gap: 16,
    paddingBottom: 32,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  iconContainer: {
    marginRight: 20,
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(10, 126, 164, 0.1)', // theme.tint with opacity
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    gap: 4,
  },
});
