import type { SharedValue } from 'react-native-reanimated';

// Señales que el juego manda al fondo animado.
export interface DieSignals {
    roll: SharedValue<number>;      // 0 → 1 durante la tirada
    fromFace: SharedValue<number>;  // cara que estaba al frente
    toFace: SharedValue<number>;    // cara en la que cae
    spinAxis: SharedValue<number>;  // eje de giro de la tirada
    flash: SharedValue<number>;     // 0 → 1 → 0 al acertar o fallar
    flashKind: SharedValue<number>; // 1 acierto, -1 error
    burst: SharedValue<number>;     // 0 → 1 chispas al acertar
}

export interface BackdropProps {
    width: number;
    height: number;
    die: { cx: number; cy: number; r: number };
    symbol: string;
    signals: DieSignals;
    reduceMotion: boolean;
}
