// Calculator.tsx: la mesa de juego.
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { View, StyleSheet, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedValue, withTiming, withSequence, withDelay, withSpring, Easing, useReducedMotion } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Backdrop from '@/components/scene/Backdrop';
import type { DieSignals } from '@/components/scene/types';
import TopBar from '@/components/game/TopBar';
import Operands from '@/components/game/Operands';
import AnswerSlot from '@/components/game/AnswerSlot';
import Keypad from '@/components/game/Keypad';
import AchievementsSheet, { visibleAchievements } from '@/components/game/AchievementsSheet';
import AchievementBanner from '@/components/game/AchievementBanner';
import { checkOpGen, handlePressGen } from '@/logic/checkOperation';
import debugOptions_ from '@/logic/debugOptions';
import { Debug, openPrompt } from '@/scripts/debug';
import useOperationManagement from '@/hooks/useOperationManagement';
import type { Achievement } from '@/constants/achievements';
import { colors, operatorSymbol } from '@/theme/tokens';

const COLUMN_MAX = 480;

const Calculator = () => {
    const om = useOperationManagement();
    const {
        experience, capInfinity, currentOperation, setCurrentOperation, inputValue, setInputValue,
        generateNewOperation, unlockedAchievements,
    } = om;

    const insets = useSafeAreaInsets();
    const reduce = useReducedMotion();
    const [screen, setScreen] = useState({ w: 0, h: 0 });
    const [hero, setHero] = useState({ x: 0, y: 0, w: 0, h: 0 });
    const [xpPop, setXpPop] = useState<{ id: number; amount: number } | null>(null);
    const [banner, setBanner] = useState<{ id: number; achievement: Achievement } | null>(null);
    const [wrongTick, setWrongTick] = useState(0);
    const [correctTick, setCorrectTick] = useState(0);
    const [sheetOpen, setSheetOpen] = useState(false);

    const signals: DieSignals = {
        roll: useSharedValue(1),
        fromFace: useSharedValue(0),
        toFace: useSharedValue(0),
        spinAxis: useSharedValue(0),
        flash: useSharedValue(0),
        flashKind: useSharedValue(1),
        burst: useSharedValue(0),
    };
    const emerge = useSharedValue(0);

    // Cada operación nueva es una tirada: el dado gira, cae y de él salen los números.
    useEffect(() => {
        const current = signals.toFace.value;
        let next = Math.floor(Math.random() * 20);
        if (next === current) next = (next + 7) % 20;
        signals.fromFace.value = current;
        signals.toFace.value = next;
        signals.spinAxis.value = Math.floor(Math.random() * 6);
        signals.roll.value = 0;
        signals.roll.value = withTiming(1, { duration: reduce ? 0 : 1150, easing: Easing.out(Easing.cubic) });
        emerge.value = 0;
        emerge.value = reduce ? withTiming(1, { duration: 200 }) : withDelay(820, withSpring(1, { damping: 15, stiffness: 170 }));
    }, [currentOperation]);

    const pulse = (kind: 1 | -1) => {
        signals.flashKind.value = kind;
        signals.flash.value = withSequence(withTiming(1, { duration: 110 }), withTiming(0, { duration: 750 }));
    };

    const effects = {
        onCorrect: (xp: number) => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            pulse(1);
            signals.burst.value = 0;
            signals.burst.value = withTiming(1, { duration: 950, easing: Easing.linear });
            setCorrectTick((t) => t + 1);
            setXpPop({ id: Date.now(), amount: xp });
        },
        onWrong: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
            pulse(-1);
            setWrongTick((t) => t + 1);
        },
        onAchievement: (achievement: Achievement) => {
            setBanner({ id: Date.now(), achievement });
        },
    };

    useEffect(() => {
        if (!banner) return;
        const timer = setTimeout(() => setBanner(null), 2800);
        return () => clearTimeout(timer);
    }, [banner]);

    const debugOptions = debugOptions_(om);
    const checkOperation = checkOpGen(om, effects);
    const handlePress = handlePressGen(checkOperation, om);

    const onRoot = useCallback((e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        setScreen({ w: width, h: height });
    }, []);
    const onHero = useCallback((e: LayoutChangeEvent) => {
        const { x, y, width, height } = e.nativeEvent.layout;
        setHero({ x, y, w: width, h: height });
    }, []);

    // El dado vive en el fondo, pero se centra en el área de la operación.
    const columnW = Math.min(screen.w, COLUMN_MAX);
    const columnX = (screen.w - columnW) / 2;
    const r = Math.max(0, Math.min(hero.w * 0.34, hero.h * 0.42));
    const die = useMemo(() => ({
        cx: columnX + hero.x + hero.w / 2,
        cy: insets.top + hero.y + hero.h / 2,
        r,
    }), [columnX, hero, insets.top, r]);

    // Teclas más bajas en pantallas pequeñas, para que el dado siempre tenga espacio.
    const free = screen.h - insets.top - insets.bottom - 70 - 72 - 220;
    const keyHeight = Math.max(46, Math.min(64, (free - 4 * 10 - 30) / 5));

    const symbol = operatorSymbol[currentOperation.operationIcon.iconName] ?? '';

    return (
        <View style={styles.root} onLayout={onRoot}>
            {screen.w > 0 && (
                <Backdrop width={screen.w} height={screen.h} die={die} symbol={symbol} signals={signals} reduceMotion={reduce} />
            )}
            <View style={[styles.column, { width: columnW || '100%', paddingTop: insets.top, paddingBottom: insets.bottom + 14 }]}>
                <TopBar
                    experience={experience}
                    unlockedCount={unlockedAchievements.filter((id) => id >= 0).length}
                    totalAchievements={visibleAchievements.length}
                    onOpenAchievements={() => setSheetOpen(true)}
                    onOpenDebug={() => openPrompt(debugOptions)}
                />
                <View style={styles.hero} onLayout={onHero}
                      accessible accessibilityLabel={`Operación: ${currentOperation.aValue} ${symbol} ${currentOperation.bValue}`}>
                    {hero.w > 0 && (
                        <Operands a={currentOperation.aValue} b={currentOperation.bValue} width={hero.w} height={hero.h} r={r} emerge={emerge} />
                    )}
                </View>
                <AnswerSlot
                    value={inputValue}
                    wrongTick={wrongTick}
                    correctTick={correctTick}
                    xpPop={xpPop}
                    onBackspace={() => setInputValue(inputValue.slice(0, -1))}
                />
                <View style={{ height: 16 }} />
                <Keypad
                    keyHeight={keyHeight}
                    capInfinity={capInfinity}
                    onKey={handlePress}
                    onReroll={() => setCurrentOperation(generateNewOperation())}
                    onCheck={() => checkOperation()?.then()}
                />
            </View>
            {banner && <AchievementBanner key={banner.id} achievement={banner.achievement} top={insets.top + 8} />}
            <AchievementsSheet visible={sheetOpen} unlocked={unlockedAchievements} onClose={() => setSheetOpen(false)} bottomInset={insets.bottom} />
            <Debug />
        </View>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.abyss, alignItems: 'center' },
    column: { flex: 1 },
    hero: { flex: 1, minHeight: 200 },
});

export default Calculator;
