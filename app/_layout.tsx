import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useFonts, Unbounded_500Medium, Unbounded_700Bold } from '@expo-google-fonts/unbounded';
import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
    const [loaded, error] = useFonts({
        Unbounded_500Medium,
        Unbounded_700Bold,
        AtkinsonHyperlegible_400Regular,
        AtkinsonHyperlegible_700Bold,
    });

    useEffect(() => {
        if (loaded || error) SplashScreen.hideAsync().catch(() => {});
    }, [loaded, error]);

    if (!loaded && !error) return null;

    return (
        <>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.abyss } }}>
                <Stack.Screen name="index" options={{ title: 'MsthAtudy' }} />
            </Stack>
        </>
    );
}
