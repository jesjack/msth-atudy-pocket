import React from 'react';
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faLock } from '@fortawesome/free-solid-svg-icons';
import { achievements } from '@/constants/achievements';
import { colors, fonts } from '@/theme/tokens';

interface Props {
    visible: boolean;
    unlocked: number[];
    onClose: () => void;
    bottomInset: number;
}

// El logro -1 es lógica interna, no se muestra.
export const visibleAchievements = achievements.filter((a) => a.id >= 0);

export default function AchievementsSheet({ visible, unlocked, onClose, bottomInset }: Props) {
    const got = visibleAchievements.filter((a) => unlocked.includes(a.id));
    const pending = visibleAchievements.filter((a) => !unlocked.includes(a.id));
    // Los recientes primero
    got.sort((a, b) => unlocked.indexOf(b.id) - unlocked.indexOf(a.id));

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
            <View style={styles.overlay}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar logros" />
                <View style={[styles.sheet, { paddingBottom: 20 + bottomInset }]}>
                    <View style={styles.handle} />
                    <View style={styles.head}>
                        <Text style={styles.title}>Logros</Text>
                        <Text style={styles.count}>{got.length} de {visibleAchievements.length}</Text>
                    </View>
                    <ScrollView contentContainerStyle={styles.list}>
                        {[...got, ...pending].map((a) => {
                            const has = unlocked.includes(a.id);
                            return (
                                <View key={a.id} style={styles.item}>
                                    <View style={[styles.badge, has ? styles.badgeOn : styles.badgeOff]}>
                                        <FontAwesomeIcon icon={has ? a.icon : faLock} size={has ? 18 : 14} color={has ? colors.velvet : colors.faint} />
                                    </View>
                                    <View style={styles.texts}>
                                        <Text style={[styles.name, !has && styles.dim]}>{a.name}</Text>
                                        <Text style={styles.desc}>{a.description}</Text>
                                    </View>
                                </View>
                            );
                        })}
                    </ScrollView>
                    <Pressable onPress={onClose} style={({ pressed }) => [styles.close, pressed && { opacity: 0.7 }]} accessibilityRole="button">
                        <Text style={styles.closeText}>Seguir jugando</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(8, 6, 24, 0.66)' },
    sheet: {
        width: '100%', maxWidth: 520, maxHeight: '82%', backgroundColor: '#211A4E',
        borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.edge,
        paddingTop: 10, paddingHorizontal: 20,
    },
    handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.edge, marginBottom: 14 },
    head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
    title: { fontFamily: fonts.display, fontSize: 22, color: colors.parchment },
    count: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.gold },
    list: { gap: 6, paddingBottom: 12 },
    item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
    badge: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    badgeOn: { backgroundColor: colors.gold },
    badgeOff: { borderWidth: 1, borderColor: colors.edge, borderStyle: 'dashed' },
    texts: { flex: 1, gap: 2 },
    name: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.parchment },
    dim: { color: colors.muted },
    desc: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.muted },
    close: { height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glassStrong, marginTop: 4 },
    closeText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.parchment },
});
