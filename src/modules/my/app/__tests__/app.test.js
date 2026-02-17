import { createElement } from 'lwc';
import MyApp from 'my/app';
import QUESTIONS from '../../../../data/questions.json';
import SCORE_MATRIX from '../../../../data/score-matrix.json';

const flushPromises = () =>
    new Promise((resolve) => {
        setTimeout(resolve, 0);
    });

describe('my-app quiz flow', () => {
    beforeEach(() => {
        const fetchMock = jest.fn((url) => {
            if (url.includes('questions.json')) {
                return Promise.resolve({
                    json: () => Promise.resolve(QUESTIONS)
                });
            }

            return Promise.resolve({
                json: () => Promise.resolve(SCORE_MATRIX)
            });
        });

        global.fetch = fetchMock;
        window.fetch = fetchMock;
    });

    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
        jest.clearAllMocks();
    });

    const createAndLoad = async () => {
        const element = createElement('my-app', { is: MyApp });
        document.body.appendChild(element);
        await flushPromises();
        await flushPromises();
        await flushPromises();
        return element;
    };

    it('shows one question at a time with rating controls', async () => {
        const element = await createAndLoad();

        expect(
            element.shadowRoot.querySelector('[data-id="progress"]').textContent
        ).toContain('1 / 40');
        expect(
            element.shadowRoot.querySelector('[data-id="question-text"]')
                .textContent
        ).toContain('difference between standard and custom objects');
        expect(
            element.shadowRoot.querySelectorAll('[data-id="rating-button"]')
        ).toHaveLength(3);
    });

    it('captures a rating and advances to next question', async () => {
        const element = await createAndLoad();

        const advancedButton = element.shadowRoot.querySelector(
            '[data-id="rating-button"][data-level="Advanced"]'
        );
        advancedButton.click();
        await flushPromises();

        expect(
            element.shadowRoot.querySelector('[data-id="progress"]').textContent
        ).toContain('2 / 40');
        expect(
            element.shadowRoot.querySelector('[data-id="question-text"]')
                .textContent
        ).toContain('configure a custom app with tabs and objects');
    });

    it('shows completion summary and section feedback after final answer', async () => {
        const element = await createAndLoad();

        for (let index = 0; index < 40; index += 1) {
            const button = element.shadowRoot.querySelector(
                '[data-id="rating-button"][data-level="Advanced"]'
            );
            button.click();
            // eslint-disable-next-line no-await-in-loop
            await flushPromises();
        }

        expect(
            element.shadowRoot.querySelector('[data-id="results-summary"]')
        ).not.toBeNull();
        expect(
            element.shadowRoot.querySelector('[data-id="total-score"]')
                .textContent
        ).toContain('120 / 120');
        expect(
            element.shadowRoot.querySelectorAll('[data-id="section-card"]')
        ).toHaveLength(11);
        expect(
            element.shadowRoot.querySelector('[data-id="section-card"]')
                .textContent
        ).toContain('On track');
    });

    it('uses selected experience range in target comparison', async () => {
        const element = await createAndLoad();

        const selector = element.shadowRoot.querySelector(
            '[data-id="experience-range"]'
        );
        selector.value = '6-9';
        selector.dispatchEvent(
            new CustomEvent('change', { detail: { value: '6-9' } })
        );

        for (let index = 0; index < 40; index += 1) {
            const button = element.shadowRoot.querySelector(
                '[data-id="rating-button"][data-level="Beginner"]'
            );
            button.click();
            // eslint-disable-next-line no-await-in-loop
            await flushPromises();
        }

        expect(
            element.shadowRoot.querySelector('[data-id="section-card"]')
                .textContent
        ).toContain('Target (6-9)');
    });
});
