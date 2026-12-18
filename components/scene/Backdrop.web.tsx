// En web, Skia necesita cargar CanvasKit (WebAssembly) y un contexto WebGL antes de dibujar.
// Si el navegador no tiene WebGL, se queda el fondo liso y el juego sigue funcionando.
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { colors } from '@/theme/tokens';
import type { BackdropProps } from './types';

const Plain = () => <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.velvet }]} />;

class Fallback extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch(error: unknown) {
        console.warn('Fondo animado desactivado:', error);
    }
    render() {
        return this.state.failed ? <Plain /> : this.props.children;
    }
}

export default function Backdrop(props: BackdropProps) {
    return (
        <Fallback>
            <WithSkiaWeb
                getComponent={() => import('./BackdropCanvas')}
                componentProps={props}
                opts={{ locateFile: (file: string) => `/${file}` }}
                fallback={<Plain />}
            />
        </Fallback>
    );
}
