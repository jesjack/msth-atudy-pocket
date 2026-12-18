// Los dos números de la operación, que salen de los costados del dado cuando cae.
import React from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { colors, fonts, formatNumber } from '@/theme/tokens';

interface Props {
    a: number;
    b: number;
    width: number;   // ancho del área del dado
    height: number;
    r: number;       // radio del dado
    emerge: SharedValue<number>;
}

export default function Operands({ a, b, width, height, r, emerge }: Props) {
    const gap = r * 0.5;
    const avail = Math.max(40, width / 2 - gap - 14);
    const ta = formatNumber(a);
    const tb = formatNumber(b);
    const longest = Math.max(ta.length, tb.length);
    const size = Math.max(20, Math.min(56, avail / (longest * 0.86)));
    const lineH = size * 1.3;
    const top = height / 2 - lineH / 2;
    const travel = Math.min(avail * 0.6, r * 0.8);

    const left = useAnimatedStyle(() => ({
        opacity: emerge.value,
        transform: [{ translateX: (1 - emerge.value) * travel }, { scale: 0.35 + 0.65 * emerge.value }],
    }));
    const right = useAnimatedStyle(() => ({
        opacity: emerge.value,
        transform: [{ translateX: -(1 - emerge.value) * travel }, { scale: 0.35 + 0.65 * emerge.value }],
    }));

    const text = { fontSize: size, lineHeight: lineH };
    return (
        <>
            <Animated.View style={[styles.slot, { top, right: width / 2 + gap, width: avail, alignItems: 'flex-end' }, left]}>
                <Text style={[styles.number, text]} numberOfLines={1}>{ta}</Text>
            </Animated.View>
            <Animated.View style={[styles.slot, { top, left: width / 2 + gap, width: avail, alignItems: 'flex-start' }, right]}>
                <Text style={[styles.number, text]} numberOfLines={1}>{tb}</Text>
            </Animated.View>
        </>
    );
}

const styles = StyleSheet.create({
    slot: { position: 'absolute' },
    number: {
        fontFamily: fonts.display,
        color: colors.parchment,
        textShadowColor: 'rgba(14, 11, 38, 0.9)',
        textShadowRadius: 14,
        textShadowOffset: { width: 0, height: 2 },
    },
});
