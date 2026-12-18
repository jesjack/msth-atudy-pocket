// Paleta de mesa de rol: terciopelo índigo, dado de resina violeta y números dorados.
export const colors = {
    velvet: '#1B1640',
    abyss: '#0E0B26',
    resin: '#7C5CFF',
    resinDeep: '#3A2A8F',
    lilac: '#C9B8FF',
    gold: '#FFC857',
    parchment: '#F3EEFF',
    muted: 'rgba(243, 238, 255, 0.62)',
    faint: 'rgba(243, 238, 255, 0.38)',
    glass: 'rgba(201, 184, 255, 0.07)',
    glassStrong: 'rgba(201, 184, 255, 0.13)',
    edge: 'rgba(201, 184, 255, 0.20)',
    mint: '#5EE0A0',
    coral: '#FF6B81',
};

export const fonts = {
    display: 'Unbounded_700Bold',
    displayMedium: 'Unbounded_500Medium',
    body: 'AtkinsonHyperlegible_400Regular',
    bodyBold: 'AtkinsonHyperlegible_700Bold',
};

// Cómo se ve el signo de cada operación, sobre el dado y en el texto.
export const operatorSymbol: Record<string, string> = {
    plus: '+',
    minus: '−',
    xmark: '×',
    divide: '÷',
};

export function formatNumber(n: number): string {
    if (n === Infinity) return '∞';
    if (n === -Infinity) return '−∞';
    return String(n).replace('-', '−');
}
