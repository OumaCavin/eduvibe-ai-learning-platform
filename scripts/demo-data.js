// EduVibe - built-in demonstration content
// Author: Cavin Otieno (OumaCavin)
//
// Used when no API key is configured, and by the demo page. Keeping it in one
// place means the demo and the live path render identical components.

const EduVibeDemo = {
    analysis: {
        source: "demo",
        model: "built-in sample",
        contentSummary: "Machine learning is the study of systems that improve at a task through data rather than explicit programming. This material covers the supervised paradigm, the shape of a training set, and the evaluation metrics that decide whether a model is actually useful.",
        keyTopics: [
            "Supervised learning",
            "Training, validation and test sets",
            "Overfitting and generalisation",
            "Evaluation metrics"
        ],
        learningObjectives: [
            "Explain why labelled data is required for supervised learning",
            "Split a dataset into training, validation and test partitions",
            "Choose an evaluation metric that matches the decision being made",
            "Recognise the symptoms of overfitting"
        ],
        difficultyLevel: "intermediate",
        estimatedReadingTime: 18,
        suggestedLearningStyle: "visual",
        styleScores: { visual: 82, auditory: 54, kinesthetic: 61 },
        learningPath: [
            { title: "Foundation concepts", description: "Start with the core terminology: instances, features, labels and hypotheses." },
            { title: "Interactive experiments", description: "Work through visual walkthroughs that show how a decision boundary moves as data changes." },
            { title: "Real-world applications", description: "See how the same ideas appear in product recommendation, medical screening and language models." }
        ],
        interactiveElements: [
            "Concept map linking data, algorithm, model and prediction",
            "Multiple choice quiz with explanations",
            "Visual summary of the key algorithms",
            "Progress tracker for the learning session"
        ],
        assessmentQuestions: [
            {
                id: 1,
                question: "What is the main purpose of supervised learning?",
                options: [
                    "To find hidden patterns in data without labels",
                    "To learn from labelled examples and make predictions",
                    "To group similar data points together",
                    "To reduce the dimensionality of data"
                ],
                correctAnswer: "To learn from labelled examples and make predictions",
                explanation: "Supervised learning uses labelled training data to learn a mapping from inputs to outputs, which is what makes prediction possible on unseen data."
            },
            {
                id: 2,
                question: "Which metric is the most informative for a heavily imbalanced classification problem?",
                options: [
                    "Accuracy",
                    "F1 score",
                    "Mean absolute error",
                    "R squared"
                ],
                correctAnswer: "F1 score",
                explanation: "When one class dominates, accuracy can look high while the model performs poorly on the minority class. F1 balances precision and recall for that class."
            },
            {
                id: 3,
                question: "What does it indicate when training error falls while validation error rises?",
                options: [
                    "The learning rate is too low",
                    "The model is overfitting",
                    "The dataset is too small",
                    "The features are correctly scaled"
                ],
                correctAnswer: "The model is overfitting",
                explanation: "That divergence is the classic signature of overfitting: the model memorises the training set instead of learning the underlying pattern."
            }
        ],
        realWorldApplications: [
            "Recommendation systems that rank items from interaction history",
            "Medical screening models that flag risk from imaging data",
            "Spam and abuse detection in mail and messaging platforms"
        ],
        prerequisiteKnowledge: [
            "Basic statistics: mean, variance and correlation",
            "Linear algebra: vectors, matrices and matrix multiplication"
        ]
    },

    pathCards: [
        { id: "foundation", title: "Foundation concepts", description: "Core machine learning principles and terminology" },
        { id: "experiments", title: "Interactive experiments", description: "Hands-on activities and visual demonstrations" },
        { id: "applications", title: "Real-world applications", description: "See how the concepts apply in industry and research" }
    ],

    conceptNodes: [
        { title: "Data", description: "Raw, labelled examples" },
        { title: "Algorithm", description: "The learning method" },
        { title: "Model", description: "The fitted system" },
        { title: "Prediction", description: "The output" }
    ],

    summaryGroups: [
        { title: "Core concepts", items: ["Supervised vs unsupervised learning", "Training, validation and test sets", "Overfitting and generalisation"] },
        { title: "Important algorithms", items: ["Linear regression", "Decision trees", "Neural networks"] },
        { title: "Evaluation metrics", items: ["Accuracy and precision", "Recall and F1 score", "Cross-validation"] },
        { title: "Real applications", items: ["Image recognition", "Natural language processing", "Recommendation systems"] }
    ]
};

if (typeof window !== "undefined") {
    window.EduVibeDemo = EduVibeDemo;
}
