// Gemini 3 Pro API Integration for EduVibe
// This module handles all interactions with Google Gemini 3 Pro

class Gemini3ProIntegration {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
        this.model = 'gemini-3-pro-preview';
        this.maxRetries = 3;
        this.retryDelay = 1000;
    }

    async analyzeContent(files) {
        const results = [];
        
        for (const file of files) {
            try {
                const analysis = await this.analyzeSingleFile(file);
                results.push({
                    fileName: file.name,
                    fileType: file.type,
                    analysis: analysis,
                    success: true
                });
            } catch (error) {
                console.error(`Error analyzing ${file.name}:`, error);
                results.push({
                    fileName: file.name,
                    fileType: file.type,
                    error: error.message,
                    success: false
                });
            }
        }
        
        return results;
    }

    async analyzeSingleFile(file) {
        let content = null;
        let mimeType = file.type;

        try {
            // Handle different file types
            if (mimeType.startsWith('image/')) {
                content = await this.processImageFile(file);
            } else if (mimeType === 'application/pdf') {
                content = await this.processPDFFile(file);
            } else if (mimeType.startsWith('video/')) {
                content = await this.processVideoFile(file);
            } else if (mimeType.startsWith('audio/')) {
                content = await this.processAudioFile(file);
            } else if (mimeType === 'text/plain' || mimeType === 'application/msword' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
                content = await this.processTextFile(file);
            } else {
                throw new Error(`Unsupported file type: ${mimeType}`);
            }

            // Create the prompt for analysis
            const prompt = this.createAnalysisPrompt(file.name, content);

            // Call Gemini 3 Pro API
            const response = await this.callGeminiAPI(prompt, content, mimeType);

            // Parse and structure the response
            return this.parseAIResponse(response);

        } catch (error) {
            console.error('Error in analyzeSingleFile:', error);
            throw error;
        }
    }

    async processImageFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = reader.result.split(',')[1];
                resolve({
                    type: 'image',
                    base64: base64,
                    mimeType: file.type
                });
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    async processPDFFile(file) {
        // For PDF files, we would typically use a PDF parsing library
        // For now, return file info for demo purposes
        return {
            type: 'pdf',
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type
        };
    }

    async processVideoFile(file) {
        // For video files, we would extract frames or use video analysis
        // For now, return file info for demo purposes
        return {
            type: 'video',
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type,
            duration: 'Unknown' // Would extract from video metadata
        };
    }

    async processAudioFile(file) {
        // For audio files, we would transcribe or analyze audio content
        // For now, return file info for demo purposes
        return {
            type: 'audio',
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type,
            duration: 'Unknown' // Would extract from audio metadata
        };
    }

    async processTextFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                resolve({
                    type: 'text',
                    content: reader.result,
                    mimeType: file.type
                });
            };
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    createAnalysisPrompt(fileName, content) {
        const basePrompt = `Analyze this educational content and provide a comprehensive learning analysis in JSON format. Include:

1. contentSummary: Brief overview of the material
2. keyTopics: Array of main concepts covered
3. learningObjectives: What students should learn
4. difficultyLevel: beginner/intermediate/advanced
5. estimatedReadingTime: time in minutes
6. suggestedLearningStyle: visual/auditory/kinesthetic/mixed
7. interactiveElements: Array of suggested interactive components
8. assessmentQuestions: Array of quiz questions
9. realWorldApplications: How this knowledge applies in practice
10. prerequisiteKnowledge: What students should know first

Format your response as a valid JSON object.`;

        if (content.type === 'image') {
            return `${basePrompt}

This is an image file (${fileName}) containing educational content. Analyze the visual elements, text, diagrams, and any learning materials present in the image.`;
        } else if (content.type === 'video') {
            return `${basePrompt}

This is a video file (${fileName}) containing educational content. Analyze the video content, identify key learning moments, and suggest how to make it more interactive.`;
        } else if (content.type === 'audio') {
            return `${basePrompt}

This is an audio file (${fileName}) containing educational content. Analyze the spoken content and suggest ways to enhance the learning experience.`;
        } else {
            return `${basePrompt}

This is a text document (${fileName}). Content: ${content.content?.substring(0, 2000)}...`;
        }
    }

    async callGeminiAPI(prompt, content, mimeType) {
        const url = `${this.baseUrl}/${this.model}:generateContent?key=${this.apiKey}`;
        
        const requestBody = {
            contents: [{
                parts: []
            }],
            generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 2048,
            }
        };

        // Add content based on type
        if (content.type === 'image' && content.base64) {
            requestBody.contents[0].parts.push({
                inline_data: {
                    mime_type: mimeType,
                    data: content.base64
                }
            });
            requestBody.contents[0].parts.push({
                text: prompt
            });
        } else {
            requestBody.contents[0].parts.push({
                text: `${prompt}\n\nContent: ${content.content || JSON.stringify(content)}`
            });
        }

        const response = await this.retryRequest(url, requestBody);
        return response;
    }

    async retryRequest(url, requestBody) {
        let lastError;
        
        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(requestBody)
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(`API Error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
                }

                const data = await response.json();
                return data;

            } catch (error) {
                lastError = error;
                console.warn(`Attempt ${attempt} failed:`, error.message);
                
                if (attempt < this.maxRetries) {
                    await this.delay(this.retryDelay * attempt);
                }
            }
        }
        
        throw lastError;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    parseAIResponse(response) {
        try {
            const text = response.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) {
                throw new Error('No response text from AI');
            }

            // Extract JSON from the response (in case AI includes additional text)
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            const jsonString = jsonMatch ? jsonMatch[0] : text;
            
            const parsed = JSON.parse(jsonString);
            
            // Validate and normalize the response
            return {
                contentSummary: parsed.contentSummary || 'No summary available',
                keyTopics: Array.isArray(parsed.keyTopics) ? parsed.keyTopics : [],
                learningObjectives: Array.isArray(parsed.learningObjectives) ? parsed.learningObjectives : [],
                difficultyLevel: parsed.difficultyLevel || 'intermediate',
                estimatedReadingTime: parsed.estimatedReadingTime || 10,
                suggestedLearningStyle: parsed.suggestedLearningStyle || 'mixed',
                interactiveElements: Array.isArray(parsed.interactiveElements) ? parsed.interactiveElements : [],
                assessmentQuestions: this.parseAssessmentQuestions(parsed.assessmentQuestions || []),
                realWorldApplications: Array.isArray(parsed.realWorldApplications) ? parsed.realWorldApplications : [],
                prerequisiteKnowledge: Array.isArray(parsed.prerequisiteKnowledge) ? parsed.prerequisiteKnowledge : [],
                rawResponse: text
            };

        } catch (error) {
            console.error('Error parsing AI response:', error);
            console.log('Raw response:', response);
            
            // Return fallback analysis
            return {
                contentSummary: 'Unable to parse content summary',
                keyTopics: ['Analysis failed'],
                learningObjectives: ['Review content manually'],
                difficultyLevel: 'unknown',
                estimatedReadingTime: 0,
                suggestedLearningStyle: 'mixed',
                interactiveElements: ['Manual review required'],
                assessmentQuestions: [],
                realWorldApplications: [],
                prerequisiteKnowledge: [],
                rawResponse: JSON.stringify(response)
            };
        }
    }

    parseAssessmentQuestions(questions) {
        if (!Array.isArray(questions)) return [];

        return questions.map((q, index) => {
            if (typeof q === 'string') {
                return {
                    id: index + 1,
                    question: q,
                    type: 'multiple-choice',
                    options: ['Option A', 'Option B', 'Option C', 'Option D'],
                    correctAnswer: 'Option A',
                    explanation: 'Explanation would be provided here'
                };
            }
            
            return {
                id: index + 1,
                question: q.question || 'Question not available',
                type: q.type || 'multiple-choice',
                options: Array.isArray(q.options) ? q.options : [],
                correctAnswer: q.correctAnswer || '',
                explanation: q.explanation || ''
            };
        });
    }

    // Generate learning content based on analysis
    async generateLearningContent(analysis, userPreferences = {}) {
        const prompt = `Based on this educational content analysis, create an engaging, personalized learning experience:

Analysis: ${JSON.stringify(analysis)}
User Preferences: ${JSON.stringify(userPreferences)}

Generate:
1. A personalized learning path with steps
2. Interactive elements (quizzes, activities, visualizations)
3. Progress tracking suggestions
4. Adaptive difficulty adjustments
5. Multi-modal content recommendations

Focus on making the content engaging and effective for ${analysis.suggestedLearningStyle} learners.`;

        try {
            const response = await this.callGeminiAPI(prompt, { type: 'text', content: analysis.contentSummary }, 'text/plain');
            return this.parseAIResponse(response);
        } catch (error) {
            console.error('Error generating learning content:', error);
            throw error;
        }
    }

    // Create interactive quiz from content
    async generateQuiz(analysis, questionCount = 5) {
        const prompt = `Create ${questionCount} engaging quiz questions based on this educational content:

Content Analysis: ${JSON.stringify(analysis)}

Generate questions that:
- Test understanding of key concepts
- Include varied question types
- Provide educational explanations
- Match the difficulty level: ${analysis.difficultyLevel}

Format as JSON array with: question, options (4 choices), correctAnswer, explanation`;

        try {
            const response = await this.callGeminiAPI(prompt, { type: 'text', content: analysis.contentSummary }, 'text/plain');
            return this.parseAssessmentQuestions(response.candidates?.[0]?.content?.parts?.[0]?.text);
        } catch (error) {
            console.error('Error generating quiz:', error);
            throw error;
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Gemini3ProIntegration;
} else {
    window.Gemini3ProIntegration = Gemini3ProIntegration;
}