import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faTrophy, faBug } from '@fortawesome/free-solid-svg-icons';
import { colors, fonts } from '@/theme/tokens';

// Las operaciones se desbloquean con estos logros de experiencia (ver constants/achievements).
const UNLOCKS = [
    { xp: 100, name: 'Resta' },
    { xp: 1000, name: 'Multiplicación' },
    { xp: 3000, name: 'División' },
];

export function groupDigits(n: number) {
    return String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

interface Props {
    experience: number;
    unlockedCount: number;
    totalAchievements: number;
    onOpenAchievements: () => void;
    onOpenDebug: () => void;
}

export default function TopBar({ experience, unlockedCount, totalAchievements, onOpenAchievements, onOpenDebug }: Props) {
    const nextIdx = UNLOCKS.findIndex((u) => experience < u.xp);
    const next = nextIdx >= 0 ? UNLOCKS[nextIdx] : null;
    const from = nextIdx > 0 ? UNLOCKS[nextIdx - 1].xp : 0;
    const progress = next ? Math.max(0, Math.min(1, (experience - from) / (next.xp - from))) : 1;

    return (
        <View style={styles.bar}>
            <View style={styles.xp} accessible accessibilityLabel={`${experience} puntos de experiencia`}>
                <Text style={styles.xpLine}>
                    <Text style={styles.xpNumber}>{groupDigits(experience)}</Text>
                    <Text style={styles.xpUnit}> XP</Text>
                </Text>
                <View style={styles.track}>
                    <View style={[styles.fill, { width: `${progress * 100}%` }]} />
                </View>
                <Text style={styles.caption}>
                    {next ? `${next.name} a ${groupDigits(next.xp)} XP` : 'Todas las operaciones desbloqueadas'}
                </Text>
            </View>
            <Pressable
                onPress={onOpenAchievements}
                style={({ pressed }) => [styles.trophy, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`Logros, ${unlockedCount} de ${totalAchievements}`}
            >
                <FontAwesomeIcon icon={faTrophy} color={colors.gold} size={16} />
                <Text style={styles.trophyText}>{unlockedCount}/{totalAchievements}</Text>
            </Pressable>
            <Pressable
                onPress={onOpenDebug}
                style={({ pressed }) => [styles.debug, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Modo de prueba"
                hitSlop={6}
            >
                <FontAwesomeIcon icon={faBug} color={colors.faint} size={14} />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 4 },
    xp: { flex: 1, gap: 6 },
    xpLine: { color: colors.parchment },
    xpNumber: { fontFamily: fonts.display, fontSize: 20, color: colors.parchment, letterSpacing: 0.3 },
    xpUnit: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.muted },
    track: { height: 6, width: '82%', maxWidth: 200, borderRadius: 3, backgroundColor: colors.glassStrong, overflow: 'hidden' },
    fill: { height: '100%', borderRadius: 3, backgroundColor: colors.gold },
    caption: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
    trophy: {
        flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 16, borderRadius: 22,
        backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.edge,
    },
    trophyText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.parchment },
    debug: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
});
