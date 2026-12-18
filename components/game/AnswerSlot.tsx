import React, { useEffect } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
    useSharedValue, useAnimatedStyle, withSequence, withTiming, withRepeat, interpolateColor, FadeOut,
    useReducedMotion, Easing, withDelay,
} from 'react-native-reanimated';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { faDeleteLeft } from '@fortawesome/free-solid-svg-icons';
import { colors, fonts } from '@/theme/tokens';

interface Props {
    value: string;
    wrongTick: number;
    correctTick: number;
    xpPop: { id: number; amount: number } | null;
    onBackspace: () => void;
}

export default function AnswerSlot({ value, wrongTick, correctTick, xpPop, onBackspace }: Props) {
    const reduce = useReducedMotion();
    const shake = useSharedValue(0);
    const state = useSharedValue(0); // -1 error, 1 acierto
    const caret = useSharedValue(1);

    useEffect(() => {
        if (!wrongTick) return;
        state.value = withSequence(withTiming(-1, { duration: 90 }), withTiming(0, { duration: 650 }));
        if (!reduce) {
            shake.value = withSequence(
                withTiming(-10, { duration: 50 }), withTiming(9, { duration: 60 }), withTiming(-6, { duration: 60 }),
                withTiming(4, { duration: 60 }), withTiming(0, { duration: 60 }));
        }
    }, [wrongTick]);

    useEffect(() => {
        if (!correctTick) return;
        state.value = withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 700 }));
    }, [correctTick]);

    useEffect(() => {
        if (reduce) return;
        // Parpadeo seco, como un cursor de texto
        caret.value = withRepeat(withSequence(withDelay(530, withTiming(0, { duration: 0 })), withDelay(530, withTiming(1, { duration: 0 }))), -1);
    }, [reduce]);

    const box = useAnimatedStyle(() => ({
        transform: [{ translateX: shake.value }],
        borderColor: interpolateColor(state.value, [-1, 0, 1], [colors.coral, colors.edge, colors.mint]),
        backgroundColor: interpolateColor(state.value, [-1, 0, 1],
            ['rgba(255, 107, 129, 0.16)', 'rgba(14, 11, 38, 0.55)', 'rgba(94, 224, 160, 0.16)']),
    }));
    const caretStyle = useAnimatedStyle(() => ({ opacity: caret.value }));

    const shown = value.replace(/-/g, '−');
    return (
        <View style={styles.wrap}>
            {xpPop && <XpPop key={xpPop.id} amount={xpPop.amount} reduce={reduce} />}
            <Animated.View style={[styles.box, box]} accessibilityLiveRegion="polite" accessibilityLabel={`Tu respuesta: ${value || 'vacía'}`}>
                <Text style={styles.equals}>=</Text>
                <View style={styles.valueRow}>
                    <Text style={[styles.value, !shown && styles.placeholder]} numberOfLines={1} adjustsFontSizeToFit>
                        {shown || '?'}
                    </Text>
                    {!!shown && <Animated.View style={[styles.caret, caretStyle]} />}
                </View>
                <Pressable
                    onPress={onBackspace}
                    disabled={!value}
                    style={({ pressed }) => [styles.back, pressed && { backgroundColor: colors.glassStrong }, !value && { opacity: 0.35 }]}
                    accessibilityRole="button"
                    accessibilityLabel="Borrar último dígito"
                    hitSlop={8}
                >
                    <FontAwesomeIcon icon={faDeleteLeft} color={colors.parchment} size={20} />
                </Pressable>
            </Animated.View>
        </View>
    );
}

function XpPop({ amount, reduce }: { amount: number; reduce: boolean }) {
    const y = useSharedValue(0);
    const o = useSharedValue(0);
    useEffect(() => {
        o.value = withSequence(withTiming(1, { duration: 120 }), withTiming(1, { duration: 700 }), withTiming(0, { duration: 400 }));
        if (!reduce) y.value = withTiming(-46, { duration: 1200, easing: Easing.out(Easing.cubic) });
    }, []);
    const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }] }));
    return (
        <Animated.View pointerEvents="none" style={[styles.pop, style]} exiting={FadeOut}>
            <Text style={styles.popText}>+{amount} XP</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrap: { paddingHorizontal: 20 },
    box: {
        height: 72, borderRadius: 22, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center',
        paddingLeft: 22, paddingRight: 8, gap: 14,
    },
    equals: { fontFamily: fonts.display, fontSize: 26, color: colors.faint },
    valueRow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
    value: { fontFamily: fonts.display, fontSize: 34, color: colors.parchment, flexShrink: 1 },
    placeholder: { color: colors.faint },
    caret: { width: 3, height: 34, marginLeft: 4, borderRadius: 2, backgroundColor: colors.gold },
    back: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    pop: { position: 'absolute', right: 28, top: -6, zIndex: 2 },
    popText: { fontFamily: fonts.display, fontSize: 18, color: colors.mint },
});
