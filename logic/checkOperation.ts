import {playSound} from "@/sound/soundManager";
import {Operation} from "@/interfaces/Operation";
import {calculateResult} from "@/logic/calculatorLogic";
import {Achievement, achievements} from "@/constants/achievements";

export function handlePressGen(
    checkOperation: () => Promise<void> | undefined,
    useOperationManagement: ReturnType<typeof import('@/hooks/useOperationManagement').default>
) {
    const {
        sound, setSound,
        experience, getExperience, setExperience,
        minValue, getMinValue, setMinValue,
        maxValue, getMaxValue, setMaxValue,
        unlockedOperationIcons, getUnlockedOperationIcons, setUnlockedOperationIcons,
        solvedOperations, getSolvedOperations, setSolvedOperations,
        capInfinity, getCapInfinity, setCapInfinity,
        currentOperation, getCurrentOperation, setCurrentOperation,
        inputValue, getInputValue, setInputValue,
        pass, getPass, setPass,
        generateNewOperation
    } = useOperationManagement;

    // key: '0'-'9', '.', '-' o 'capInfinity'
    return (key: string) => {
        playSound('click', setSound).then();

        if (key === 'capInfinity') {
            setInputValue('±∞');
            return;
        }

        const symbol = /^[0-9.-]$/.test(key) ? key : '';
        const newValue = getInputValue() + symbol;
        const result = calculateResult(getCurrentOperation());
        setInputValue(newValue.toString());

        if (getPass() || (result.value.toString().length !== newValue.toString().length)) return;
        if (parseFloat(newValue) === result.value) checkOperation()?.then();
        else setPass(true);
    };
}

// La interfaz decide cómo mostrar cada resultado.
export interface CheckEffects {
    onCorrect: (xp: number) => void;
    onWrong: () => void;
    onAchievement: (achievement: Achievement) => void;
}

export function checkOpGen(
    useOperationManagement: ReturnType<typeof import('@/hooks/useOperationManagement').default>,
    effects: CheckEffects
) {
    const {
        setSound,
        getExperience, setExperience,
        getMaxValue, setMaxValue,
        getMinValue, setMinValue,
        getUnlockedOperationIcons, setUnlockedOperationIcons,
        getSolvedOperations, setSolvedOperations,
        getCapInfinity, setCapInfinity,
        getCurrentOperation, setCurrentOperation,
        getInputValue, setInputValue,
        setPass,
        generateNewOperation,
        getUnlockedAchievements, setUnlockedAchievements
    } = useOperationManagement;

    return () => {
        // esto debería ser cuando es n/0, infinito gorrito como resultado
        if (getCapInfinity()) {
            if (getInputValue() === '±∞') {
                playSound('correct', setSound).then();
                setInputValue('');
                setExperience(getExperience() + 50);
                effects.onCorrect(50);
                setSolvedOperations([...getSolvedOperations(), getCurrentOperation()]);
                setMaxValue(getMaxValue() + 1);
                setCurrentOperation(generateNewOperation());
                setCapInfinity(getCurrentOperation().bValue === 0 && getCurrentOperation().operationIcon.iconName === 'divide');
                return;
            }
            effects.onWrong();
            playSound('incorrect', setSound).then(() => setExperience(getExperience() - 1));
            return;
        }

        const result = calculateResult(getCurrentOperation());
        const resultValue = Number(result.value.toFixed(1));
        const inputValueValue = Number(parseFloat(getInputValue()).toFixed(1));
        if (inputValueValue !== resultValue) {
            effects.onWrong();
            return playSound('incorrect', setSound).then(() => setExperience(getExperience() - 1));
        }
        playSound('correct', setSound).then();
        setInputValue('');
        setExperience(getExperience() + result.xp);
        setSolvedOperations([...getSolvedOperations(), getCurrentOperation()]);
        setMaxValue(getMaxValue() + 1);

        // check if the achievement 9 is unlocked
        if (getUnlockedAchievements().includes(9)) {
            if (getCurrentOperation().operationIcon.iconName === 'minus' || resultValue < 0) {
                setMinValue(getMinValue() - 1);
            }
        }

        setPass(false);
        effects.onCorrect(result.xp);

        const unlockedAchievements = getUnlockedAchievements();
        achievements.filter(achievement => !unlockedAchievements.includes(achievement.id)).forEach(achievement => {
            if (achievement.validationFunction(useOperationManagement)) {
                setUnlockedAchievements([...unlockedAchievements, achievement.id]);
                effects.onAchievement(achievement);
            }
        });

        setCurrentOperation(generateNewOperation());
        setCapInfinity(getCurrentOperation().bValue === 0 && getCurrentOperation().operationIcon.iconName === 'divide');
    };
}