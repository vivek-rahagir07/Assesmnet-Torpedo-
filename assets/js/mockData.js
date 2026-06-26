import { storageService } from '../../services/storageService.js';
import { STORAGE_KEYS } from '../../constants/index.js';

export function seedMockData() {
    const assessments = storageService.getAssessments();
    if (assessments.length === 0) {
        const mockAssessment = {
            id: 'a_mock_1',
            title: 'Frontend Basics Assessment',
            description: 'Test your knowledge of HTML, CSS, and JavaScript.',
            type: 'mcq',
            duration: 5, // minutes
            createdAt: new Date().toISOString(),
            status: 'active',
            settings: {
                autoSubmit: true,
                randomizeQuestions: true,
                maxViolations: 3
            },
            questions: [
                {
                    id: 'q1',
                    text: 'What does HTML stand for?',
                    type: 'mcq_single',
                    options: [
                        { id: 'o1', text: 'Hyper Text Markup Language', isCorrect: true },
                        { id: 'o2', text: 'High Text Markup Language', isCorrect: false },
                        { id: 'o3', text: 'Hyper Tabular Markup Language', isCorrect: false },
                        { id: 'o4', text: 'None of these', isCorrect: false }
                    ],
                    marks: 1
                },
                {
                    id: 'q2',
                    text: 'Which property is used to change the background color?',
                    type: 'mcq_single',
                    options: [
                        { id: 'o1', text: 'color', isCorrect: false },
                        { id: 'o2', text: 'bgcolor', isCorrect: false },
                        { id: 'o3', text: 'background-color', isCorrect: true },
                        { id: 'o4', text: 'bg', isCorrect: false }
                    ],
                    marks: 1
                },
                {
                    id: 'q3',
                    text: 'Inside which HTML element do we put the JavaScript?',
                    type: 'mcq_single',
                    options: [
                        { id: 'o1', text: '<scripting>', isCorrect: false },
                        { id: 'o2', text: '<javascript>', isCorrect: false },
                        { id: 'o3', text: '<script>', isCorrect: true },
                        { id: 'o4', text: '<js>', isCorrect: false }
                    ],
                    marks: 1
                }
            ]
        };
        storageService.saveAssessment(mockAssessment);
    }
}
