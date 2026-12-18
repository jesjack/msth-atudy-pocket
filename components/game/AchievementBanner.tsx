import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import type { Achievement } from '@/constants/achievements';
import { colors, fonts } from '@/theme/tokens';

export default function AchievementBanner({ achievement, top }: { achievement: Achievement; top: number }) {
    return (
        <Animated.View
            entering={FadeInDown.springify().damping(16)}
            exiting={FadeOutUp}
            style={[styles.wrap, { top }]}
            pointerEvents="none"
            accessibilityLiveRegion="assertive"
        >
            <View style={styles.banner}>
                <View style={styles.badge}>
                    <FontAwesomeIcon icon={achievement.icon} size={18} color={colors.velvet} />
                </View>
                <View style={{ flexShrink: 1 }}>
                    <Text style={styles.kicker}>Logro desbloqueado</Text>
                    <Text style={styles.name} numberOfLines={2}>{achievement.name}</Text>
                </View>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 10 },
    banner: {
        flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: 420, marginHorizontal: 20,
        paddingVertical: 12, paddingLeft: 12, paddingRight: 22, borderRadius: 26,
        backgroundColor: '#251D58', borderWidth: 1, borderColor: 'rgba(255, 200, 87, 0.55)',
        shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8,
    },
    badge: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
    kicker: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
    name: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.parchment },
});
