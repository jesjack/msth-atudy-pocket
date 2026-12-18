import React, { useState } from 'react';
import { Modal, View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { colors, fonts } from '@/theme/tokens';

interface PromptModalProps {
    visible: boolean;
    onClose: (value: string) => void;
}

// Comandos de prueba: "wipe" borra el progreso, "divide" fuerza una división entre cero.
const PromptModal: React.FC<PromptModalProps> = ({ visible, onClose }) => {
    const [inputValue, setInputValue] = useState('');

    const handleCancel = () => {
        setInputValue('');
        onClose('');
    };

    const handleSubmit = () => {
        const v = inputValue.trim();
        setInputValue('');
        onClose(v);
    };

    return (
        <Modal transparent visible={visible} animationType="fade" onRequestClose={handleCancel}>
            <View style={styles.overlay}>
                <View style={styles.card}>
                    <Text style={styles.title}>Modo de prueba</Text>
                    <Text style={styles.hint}>Escribe wipe para borrar el progreso o divide para probar la división entre cero.</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Comando"
                        placeholderTextColor={colors.faint}
                        value={inputValue}
                        onChangeText={setInputValue}
                        onSubmitEditing={handleSubmit}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoFocus
                    />
                    <View style={styles.buttons}>
                        <Pressable onPress={handleCancel} accessibilityRole="button" accessibilityLabel="Cancelar" style={({ pressed }) => [styles.btn, pressed && { opacity: 0.7 }]}>
                            <Text style={styles.btnText}>Cancelar</Text>
                        </Pressable>
                        <Pressable onPress={handleSubmit} accessibilityRole="button" accessibilityLabel="Aplicar" style={({ pressed }) => [styles.btn, styles.primary, pressed && { opacity: 0.85 }]}>
                            <Text style={[styles.btnText, { color: colors.velvet }]}>Aplicar</Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(8, 6, 24, 0.7)', padding: 24 },
    card: { width: '100%', maxWidth: 380, backgroundColor: '#211A4E', borderRadius: 24, borderWidth: 1, borderColor: colors.edge, padding: 22, gap: 12 },
    title: { fontFamily: fonts.display, fontSize: 18, color: colors.parchment },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
    input: {
        height: 50, borderRadius: 14, paddingHorizontal: 16, fontFamily: fonts.body, fontSize: 16, color: colors.parchment,
        backgroundColor: 'rgba(14, 11, 38, 0.6)', borderWidth: 1, borderColor: colors.edge,
    },
    buttons: { flexDirection: 'row', gap: 10, marginTop: 4 },
    btn: { flex: 1, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glassStrong },
    primary: { backgroundColor: colors.gold },
    btnText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.parchment },
});

export default PromptModal;
