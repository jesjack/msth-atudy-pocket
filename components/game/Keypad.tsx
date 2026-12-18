import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faDiceD20, faCheck } from '@fortawesome/free-solid-svg-icons';
import { colors, fonts } from '@/theme/tokens';

const ROWS = [
    ['7', '8', '9'],
    ['4', '5', '6'],
    ['1', '2', '3'],
    ['.', '0', '-'],
];

interface Props {
    keyHeight: number;
    capInfinity: boolean;
    onKey: (key: string) => void;
    onReroll: () => void;
    onCheck: () => void;
}

const tap = () => Haptics.selectionAsync().catch(() => {});

export default function Keypad({ keyHeight, capInfinity, onKey, onReroll, onCheck }: Props) {
    return (
        <View style={styles.pad}>
            {ROWS.map((row) => (
                <View key={row.join('')} style={styles.row}>
                    {row.map((k) => {
                        // Al dividir entre cero, el 5 se vuelve ±∞
                        const special = k === '5' && capInfinity;
                        const label = special ? '±∞' : k === '-' ? '−' : k === '.' ? '·' : k;
                        const quiet = k === '.' || k === '-';
                        return (
                            <Pressable
                                key={k}
                                onPress={() => { tap(); onKey(special ? 'capInfinity' : k); }}
                                style={({ pressed }) => [styles.key, { height: keyHeight }, special && styles.special, pressed && styles.keyPressed]}
                                accessibilityRole="button"
                                accessibilityLabel={special ? 'Más menos infinito' : k === '-' ? 'Menos' : k === '.' ? 'Punto decimal' : k}
                            >
                                <Text style={[styles.keyText, quiet && styles.keyQuiet, special && styles.specialText]}>{label}</Text>
                            </Pressable>
                        );
                    })}
                </View>
            ))}
            <View style={styles.row}>
                <Pressable
                    onPress={() => { tap(); onReroll(); }}
                    style={({ pressed }) => [styles.reroll, { height: keyHeight }, pressed && styles.keyPressed]}
                    accessibilityRole="button"
                    accessibilityLabel="Tirar otra operación"
                >
                    <FontAwesomeIcon icon={faDiceD20} color={colors.lilac} size={20} />
                    <Text style={styles.rerollText}>Otra</Text>
                </Pressable>
                <Pressable
                    onPress={onCheck}
                    style={({ pressed }) => [styles.check, { height: keyHeight }, pressed && styles.checkPressed]}
                    accessibilityRole="button"
                    accessibilityLabel="Comprobar respuesta"
                >
                    <FontAwesomeIcon icon={faCheck} color={colors.velvet} size={18} />
                    <Text style={styles.checkText}>Comprobar</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    pad: { paddingHorizontal: 20, gap: 10 },
    row: { flexDirection: 'row', gap: 10 },
    key: {
        flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(36, 28, 88, 0.82)', borderWidth: 1, borderColor: colors.edge,
        borderTopColor: 'rgba(201, 184, 255, 0.34)',
    },
    keyPressed: { backgroundColor: 'rgba(76, 58, 170, 0.9)', transform: [{ scale: 0.96 }] },
    keyText: { fontFamily: fonts.displayMedium, fontSize: 24, color: colors.parchment },
    keyQuiet: { color: colors.lilac },
    special: { borderColor: colors.gold, backgroundColor: 'rgba(255, 200, 87, 0.12)' },
    specialText: { color: colors.gold },
    reroll: {
        flex: 1, flexDirection: 'row', gap: 10, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: colors.edge, backgroundColor: 'rgba(14, 11, 38, 0.72)',
    },
    rerollText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.lilac },
    check: {
        flex: 2.1, flexDirection: 'row', gap: 10, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
        backgroundColor: colors.gold,
    },
    checkPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
    checkText: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.velvet },
});
