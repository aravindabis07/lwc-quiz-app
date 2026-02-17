import QUESTIONS from '../../../../data/questions.json';
import SCORE_MATRIX from '../../../../data/score-matrix.json';
import {
    LEVEL_SCORES,
    calculateTotalScore,
    calculateSectionTotals,
    buildSectionBreakdown
} from 'my/quizUtils';

describe('my/quizUtils', () => {
    it('loads required assessment data shapes', () => {
        expect(QUESTIONS).toHaveLength(40);
        expect(SCORE_MATRIX).toHaveLength(11);
        expect(SCORE_MATRIX[0].expected).toMatchObject({
            '0-3': expect.any(Number),
            '3-6': expect.any(Number),
            '6-9': expect.any(Number)
        });
    });

    it('computes total score from answer map', () => {
        const answers = {
            q001: 'Beginner',
            q002: 'Intermediate',
            q003: 'Advanced'
        };

        expect(LEVEL_SCORES.Advanced).toBe(3);
        expect(calculateTotalScore(answers)).toBe(6);
    });

    it('computes section totals and max values', () => {
        const answers = {
            q001: 'Advanced',
            q002: 'Advanced',
            q005: 'Intermediate'
        };

        const totals = calculateSectionTotals(QUESTIONS, answers);

        expect(
            totals['Core Platform Knowledge::Salesforce Fundamentals']
        ).toMatchObject({
            total: 6,
            max: 12
        });
        expect(totals['Core Platform Knowledge::Data Model']).toMatchObject({
            total: 2,
            max: 12
        });
    });

    it('builds comparison breakdown with coaching feedback', () => {
        const answers = {
            q001: 'Beginner',
            q002: 'Beginner',
            q003: 'Beginner',
            q004: 'Beginner'
        };

        const breakdown = buildSectionBreakdown({
            questions: QUESTIONS,
            scoreMatrix: SCORE_MATRIX,
            answers,
            experienceRange: '3-6'
        });

        const fundamentals = breakdown.find(
            (item) =>
                item.id === 'core-platform-knowledge-salesforce-fundamentals'
        );

        expect(fundamentals).toMatchObject({
            total: 4,
            target: 8,
            comparisonState: 'below',
            feedbackCategory: expect.stringMatching(
                /foundational|refinement|advanced_growth/
            )
        });
        expect(typeof fundamentals.feedbackMessage).toBe('string');
        expect(fundamentals.feedbackMessage.length).toBeGreaterThan(0);
    });
});
