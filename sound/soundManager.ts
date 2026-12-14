// soundManager.ts
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

const sounds = {
    click: require('../assets/sounds/click.wav'),
    correct: require('../assets/sounds/correct.mp3'),
    incorrect: require('../assets/sounds/incorrect.wav'),
};

// El reproductor se libera en useOperationManagement cuando lo reemplaza el siguiente.
export const playSound = async (name: keyof typeof sounds = 'click', setSound: (sound: AudioPlayer | null) => void) => {
    const player = createAudioPlayer(sounds[name]);
    setSound(player);
    player.play();
};
