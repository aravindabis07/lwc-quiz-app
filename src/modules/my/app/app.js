import { LightningElement, api, track } from 'lwc';
import {
    LEVELS,
    calculateTotalScore,
    buildSectionBreakdown
} from 'my/quizUtils';

const EXPERIENCE_LEVEL_OPTIONS = [
    { value: '0-3', label: '0-3 Years' },
    { value: '3-6', label: '3-6 Years' },
    { value: '6-9', label: '6-9 Years' }
];

export default class App extends LightningElement {
    @api title = 'Salesforce Self-Evaluation Quiz';

    @track currentIndex = 0;
    @track answers = {};
    @track experienceRange = '0-3';
    @track questions = [];
    @track scoreMatrix = [];
    @track loading = true;
    @track errorMessage = '';

    levels = LEVELS;
    experienceOptions = EXPERIENCE_LEVEL_OPTIONS;

    connectedCallback() {
        this.loadAssessmentData();
    }

    async loadAssessmentData() {
        try {
            const [questionsResponse, scoreMatrixResponse] = await Promise.all([
                fetch('/resources/data/questions.json'),
                fetch('/resources/data/score-matrix.json')
            ]);

            const [questions, scoreMatrix] = await Promise.all([
                questionsResponse.json(),
                scoreMatrixResponse.json()
            ]);

            this.questions = questions;
            this.scoreMatrix = scoreMatrix;
        } catch (error) {
            this.errorMessage = 'Unable to load assessment data.';
            this.questions = [];
            this.scoreMatrix = [];
        } finally {
            this.loading = false;
        }
    }

    get totalQuestions() {
        return this.questions.length;
    }

    get currentQuestion() {
        return this.questions[this.currentIndex];
    }

    get isComplete() {
        return this.currentIndex >= this.totalQuestions;
    }

    get isReady() {
        return !this.loading && this.totalQuestions > 0;
    }

    get progressLabel() {
        const displayIndex = this.isComplete
            ? this.totalQuestions
            : this.currentIndex + 1;
        return `${displayIndex} / ${this.totalQuestions}`;
    }

    get maxScore() {
        return this.totalQuestions * 3;
    }

    get totalScore() {
        return calculateTotalScore(this.answers);
    }

    get selectedLevel() {
        if (!this.currentQuestion) {
            return null;
        }

        return this.answers[this.currentQuestion.id] || null;
    }

    get ratingOptions() {
        return this.levels.map((level) => ({
            level,
            className:
                level === this.selectedLevel
                    ? 'rating-button selected'
                    : 'rating-button'
        }));
    }

    get sectionBreakdown() {
        return buildSectionBreakdown({
            questions: this.questions,
            scoreMatrix: this.scoreMatrix,
            answers: this.answers,
            experienceRange: this.experienceRange
        }).map((item) => ({
            ...item,
            statusClass:
                item.comparisonState === 'on_track'
                    ? 'status on-track'
                    : 'status below',
            statusLabel:
                item.comparisonState === 'on_track' ? 'On track' : 'Needs focus'
        }));
    }

    handleExperienceChange(event) {
        this.experienceRange = event.target.value;
    }

    handleRatingClick(event) {
        if (this.isComplete) {
            return;
        }

        const level = event.currentTarget.dataset.level;
        const question = this.currentQuestion;

        if (!question || !level) {
            return;
        }

        this.answers = {
            ...this.answers,
            [question.id]: level
        };

        this.currentIndex = Math.min(
            this.currentIndex + 1,
            this.totalQuestions
        );
    }

    handleBack() {
        this.currentIndex = Math.max(this.currentIndex - 1, 0);
    }

    handleRestart() {
        this.answers = {};
        this.currentIndex = 0;
    }
}
