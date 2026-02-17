const BEGINNER = 'Beginner';
const INTERMEDIATE = 'Intermediate';
const ADVANCED = 'Advanced';

export const LEVELS = [BEGINNER, INTERMEDIATE, ADVANCED];

export const LEVEL_SCORES = {
    [BEGINNER]: 1,
    [INTERMEDIATE]: 2,
    [ADVANCED]: 3
};

export const EXPERIENCE_RANGES = ['0-3', '3-6', '6-9'];

const COACHING_PROMPTS = {
    foundational: [
        'Rebuild understanding from first principles.',
        'Focus on core concepts before expanding scope.',
        'Strengthen baseline knowledge in this area.'
    ],
    refinement: [
        'Increase coverage depth here.',
        'Refine this with deeper iteration.',
        'Drill further into edge cases.'
    ],
    advanced_growth: [
        'Polish this area for production-level confidence.',
        'Elevate this toward expert-level execution.',
        'Stress test your approach for edge conditions.'
    ],
    on_track: [
        'On track. Keep compounding consistent practice.',
        'On track. Continue building depth and speed.',
        'On track. Maintain this trajectory.'
    ]
};

const toSectionKey = (section, subSection) => `${section}::${subSection}`;

const hashSeed = (value) => {
    let hash = 0;

    for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }

    return hash;
};

const getPrompt = (prompts, seed) => {
    const index = hashSeed(seed) % prompts.length;
    return prompts[index];
};

const getBelowCategory = (ratio) => {
    if (ratio < 0.6) {
        return 'foundational';
    }

    if (ratio < 0.85) {
        return 'refinement';
    }

    return 'advanced_growth';
};

export const calculateTotalScore = (answers) =>
    Object.values(answers).reduce(
        (total, level) => total + (LEVEL_SCORES[level] || 0),
        0
    );

export const calculateSectionTotals = (questions, answers) => {
    const groupedTotals = {};

    questions.forEach((question) => {
        const key = toSectionKey(question.section, question.subSection);

        if (!groupedTotals[key]) {
            groupedTotals[key] = { total: 0, max: 0 };
        }

        groupedTotals[key].max += 3;

        const level = answers[question.id];
        if (level) {
            groupedTotals[key].total += LEVEL_SCORES[level] || 0;
        }
    });

    return groupedTotals;
};

export const buildSectionBreakdown = ({
    questions,
    scoreMatrix,
    answers,
    experienceRange
}) => {
    const sectionTotals = calculateSectionTotals(questions, answers);

    return scoreMatrix.map((entry) => {
        const key = toSectionKey(entry.section, entry.subSection);
        const sectionScore = sectionTotals[key] || { total: 0, max: 0 };
        const target = entry.expected[experienceRange];
        const isOnTrack = sectionScore.total >= target;

        let feedbackCategory;
        let feedbackMessage;

        if (isOnTrack) {
            feedbackCategory = 'on_track';
            feedbackMessage = getPrompt(
                COACHING_PROMPTS.on_track,
                `${entry.id}:on_track`
            );
        } else {
            const ratio = target === 0 ? 1 : sectionScore.total / target;
            feedbackCategory = getBelowCategory(ratio);
            feedbackMessage = getPrompt(
                COACHING_PROMPTS[feedbackCategory],
                `${entry.id}:${feedbackCategory}`
            );
        }

        return {
            id: entry.id,
            section: entry.section,
            subSection: entry.subSection,
            total: sectionScore.total,
            max: sectionScore.max,
            target,
            comparisonState: isOnTrack ? 'on_track' : 'below',
            feedbackCategory,
            feedbackMessage
        };
    });
};
