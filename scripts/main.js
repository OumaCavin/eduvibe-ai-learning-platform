// EduVibe - AI-Powered Learning Platform
// Main JavaScript functionality with Gemini 3 Pro Integration

// Global variables
let uploadedFiles = [];
let currentProcessingStep = 0;
let geminiAPI = null;
let currentAnalysis = null;
let processingSteps = [
    "Analyzing content structure...",
    "Understanding context and themes...",
    "Detecting learning patterns...",
    "Generating interactive elements...",
    "Creating personalized experience..."
];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    setupAnimations();
});

function initializeApp() {
    console.log('🎓 EduVibe AI Learning Platform Initialized');
    
    // Initialize Gemini 3 Pro API (in demo mode if no API key)
    initializeGeminiAPI();
    
    // Set up file upload area
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    
    // Drag and drop functionality
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    uploadArea.addEventListener('click', () => fileInput.click());
    
    // File input change
    fileInput.addEventListener('change', handleFileSelect);
    
    // Demo tab functionality
    setupDemoTabs();
    
    // Load demo if URL has demo parameter
    if (window.location.search.includes('demo=true')) {
        setTimeout(() => {
            window.location.href = 'demo.html';
        }, 2000);
    }
}

function initializeGeminiAPI() {
    // Check for API key in environment or use demo mode
    const apiKey = localStorage.getItem('gemini_api_key') || 'demo_key';
    
    if (typeof Gemini3ProIntegration !== 'undefined') {
        geminiAPI = new Gemini3ProIntegration(apiKey);
        console.log('✅ Gemini 3 Pro API Initialized');
    } else {
        console.warn('⚠️ Gemini 3 Pro API not loaded, using demo mode');
        geminiAPI = null;
    }
}

function setupEventListeners() {
    // Navigation smooth scrolling
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

function setupAnimations() {
    // Intersection Observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    document.querySelectorAll('.feature-card, .demo-content, .stat').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

function setupDemoTabs() {
    const tabs = document.querySelectorAll('.demo-tab');
    const contents = {
        0: '.original-content',
        1: '.transformed-content'
    };
    
    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            // Remove active class from all tabs
            tabs.forEach(t => t.classList.remove('active'));
            
            // Add active class to clicked tab
            tab.classList.add('active');
            
            // Show corresponding content
            Object.values(contents).forEach(content => {
                const element = document.querySelector(content);
                if (element) element.style.display = 'none';
            });
            
            if (contents[index]) {
                const targetContent = document.querySelector(contents[index]);
                if (targetContent) targetContent.style.display = 'block';
            }
        });
    });
}

// File handling functions
function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dragover');
    
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    processFiles(files);
}

function processFiles(files) {
    uploadedFiles = files;
    
    // Validate files
    const validFiles = files.filter(file => {
        const validTypes = ['pdf', 'jpg', 'jpeg', 'png', 'mp4', 'mp3', 'txt', 'docx'];
        const extension = file.name.split('.').pop().toLowerCase();
        const maxSize = 50 * 1024 * 1024; // 50MB
        
        if (!validTypes.includes(extension)) {
            showNotification(`Unsupported file type: ${extension}`, 'error');
            return false;
        }
        
        if (file.size > maxSize) {
            showNotification(`File too large: ${file.name}`, 'error');
            return false;
        }
        
        return true;
    });
    
    if (validFiles.length > 0) {
        showNotification(`${validFiles.length} file(s) ready for processing`, 'success');
        startProcessing();
    }
}

function startProcessing() {
    // Hide upload area
    document.getElementById('uploadArea').style.display = 'none';
    
    // Show processing status
    const processingStatus = document.getElementById('processingStatus');
    processingStatus.style.display = 'block';
    
    // Start the processing animation
    simulateProcessing();
}

function simulateProcessing() {
    const progressFill = document.getElementById('progressFill');
    let progress = 0;
    
    const progressInterval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 100) progress = 100;
        
        progressFill.style.width = `${progress}%`;
        
        if (progress >= 100) {
            clearInterval(progressInterval);
            setTimeout(() => {
                showLearningStyleDetection();
            }, 1000);
        }
    }, 200);
}

function showLearningStyleDetection() {
    // Hide processing status
    document.getElementById('processingStatus').style.display = 'none';
    
    // Show learning style detection
    const learningStyle = document.getElementById('learningStyle');
    learningStyle.style.display = 'block';
    
    // Animate the learning style bars
    setTimeout(() => {
        const styleFills = document.querySelectorAll('.style-fill');
        styleFills.forEach((fill, index) => {
            setTimeout(() => {
                fill.style.width = fill.style.width;
            }, index * 300);
        });
    }, 500);
    
    // After detection, show results
    setTimeout(() => {
        showProcessingResults();
    }, 3000);
}

async function showProcessingResults() {
    try {
        let results;
        
        if (geminiAPI && uploadedFiles.length > 0) {
            // Use actual Gemini 3 Pro API
            showNotification('Using Gemini 3 Pro for analysis...', 'info');
            const analyses = await geminiAPI.analyzeContent(uploadedFiles);
            
            // Combine analyses into a single result
            results = combineAnalyses(analyses);
            currentAnalysis = results;
            
        } else {
            // Demo mode with mock results
            results = {
                contentType: 'Educational Document',
                learningStyle: 'Visual Learner',
                keyTopics: ['Machine Learning', 'Neural Networks', 'Data Science'],
                suggestedActivities: [
                    'Interactive Concept Maps',
                    'Visual Explanations', 
                    'Practice Quizzes',
                    'Audio Summaries'
                ],
                progressTracking: true,
                adaptiveDifficulty: true,
                contentSummary: 'Comprehensive overview of machine learning fundamentals and applications',
                difficultyLevel: 'intermediate',
                estimatedReadingTime: 25,
                assessmentQuestions: [
                    {
                        question: 'What is the main difference between supervised and unsupervised learning?',
                        options: [
                            'Supervised learning uses labeled data, unsupervised does not',
                            'Supervised learning is faster than unsupervised',
                            'Supervised learning is more accurate',
                            'There is no difference'
                        ],
                        correctAnswer: 'Supervised learning uses labeled data, unsupervised does not'
                    }
                ]
            };
        }
        
        console.log('📊 Processing Results:', results);
        showNotification('AI analysis complete! Your personalized learning experience is ready.', 'success');
        
        // Show the learning interface
        setTimeout(() => {
            showLearningInterface(results);
        }, 2000);
        
    } catch (error) {
        console.error('Error in processing:', error);
        showNotification('Analysis failed. Using demo mode.', 'error');
        
        // Fallback to demo results
        const demoResults = {
            contentType: 'Educational Document',
            learningStyle: 'Visual Learner',
            keyTopics: ['Demo Topic 1', 'Demo Topic 2', 'Demo Topic 3'],
            suggestedActivities: ['Demo Activity 1', 'Demo Activity 2'],
            progressTracking: true,
            adaptiveDifficulty: true
        };
        
        setTimeout(() => {
            showLearningInterface(demoResults);
        }, 2000);
    }
}

function combineAnalyses(analyses) {
    // Combine multiple file analyses into a unified result
    const combined = {
        contentType: 'Mixed Educational Content',
        learningStyle: 'Mixed',
        keyTopics: [],
        suggestedActivities: [],
        progressTracking: true,
        adaptiveDifficulty: true,
        contentSummary: '',
        difficultyLevel: 'intermediate',
        estimatedReadingTime: 0,
        assessmentQuestions: []
    };
    
    analyses.forEach((analysis, index) => {
        if (analysis.success && analysis.analysis) {
            const data = analysis.analysis;
            
            // Combine key topics
            if (data.keyTopics && data.keyTopics.length > 0) {
                combined.keyTopics.push(...data.keyTopics);
            }
            
            // Combine suggested activities
            if (data.interactiveElements && data.interactiveElements.length > 0) {
                combined.suggestedActivities.push(...data.interactiveElements);
            }
            
            // Combine assessment questions
            if (data.assessmentQuestions && data.assessmentQuestions.length > 0) {
                combined.assessmentQuestions.push(...data.assessmentQuestions);
            }
            
            // Update reading time
            combined.estimatedReadingTime += data.estimatedReadingTime || 0;
            
            // Use the first non-empty content summary
            if (!combined.contentSummary && data.contentSummary) {
                combined.contentSummary = data.contentSummary;
            }
        }
    });
    
    // Remove duplicates and clean up
    combined.keyTopics = [...new Set(combined.keyTopics)];
    combined.suggestedActivities = [...new Set(combined.suggestedActivities)];
    
    // Default learning style if not determined
    if (!combined.learningStyle || combined.learningStyle === 'Mixed') {
        combined.learningStyle = 'Visual-Kinesthetic';
    }
    
    return combined;
}

function showLearningInterface(results) {
    // Create learning interface modal or page
    const modal = document.createElement('div');
    modal.className = 'learning-modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h2>🎯 Your Personalized Learning Experience</h2>
                <button class="close-modal" onclick="closeModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="learning-style-result">
                    <h3>Your Learning Style: ${results.learningStyle}</h3>
                    <p>Based on AI analysis, we've customized your content for optimal learning.</p>
                </div>
                <div class="content-preview">
                    <h4>Interactive Elements Generated:</h4>
                    <ul>
                        ${results.suggestedActivities.map(activity => `<li>✅ ${activity}</li>`).join('')}
                    </ul>
                </div>
                <div class="action-buttons">
                    <button class="primary-button" onclick="startLearningSession()">
                        <i class="fas fa-play"></i>
                        Start Learning Session
                    </button>
                    <button class="secondary-button" onclick="downloadMaterials()">
                        <i class="fas fa-download"></i>
                        Download Materials
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Add modal styles
    const modalStyles = `
        .learning-modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 2000;
            opacity: 0;
            animation: fadeIn 0.3s ease forwards;
        }
        
        .modal-content {
            background: white;
            border-radius: 20px;
            max-width: 600px;
            width: 90%;
            max-height: 80vh;
            overflow-y: auto;
            transform: scale(0.9);
            animation: scaleIn 0.3s ease forwards;
        }
        
        .modal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 2rem;
            border-bottom: 1px solid #e5e7eb;
        }
        
        .modal-header h2 {
            color: #1f2937;
            margin: 0;
        }
        
        .close-modal {
            background: none;
            border: none;
            font-size: 2rem;
            color: #6b7280;
            cursor: pointer;
            padding: 0;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .modal-body {
            padding: 2rem;
        }
        
        .learning-style-result {
            background: linear-gradient(135deg, #4f46e5, #7c3aed);
            color: white;
            padding: 1.5rem;
            border-radius: 12px;
            margin-bottom: 2rem;
            text-align: center;
        }
        
        .content-preview {
            margin-bottom: 2rem;
        }
        
        .content-preview ul {
            list-style: none;
            padding: 0;
        }
        
        .content-preview li {
            padding: 0.5rem 0;
            border-bottom: 1px solid #f3f4f6;
        }
        
        .action-buttons {
            display: flex;
            gap: 1rem;
            justify-content: center;
        }
        
        @keyframes fadeIn {
            to { opacity: 1; }
        }
        
        @keyframes scaleIn {
            to { transform: scale(1); }
        }
        
        @media (max-width: 480px) {
            .action-buttons {
                flex-direction: column;
            }
        }
    `;
    
    if (!document.getElementById('modalStyles')) {
        const styleSheet = document.createElement('style');
        styleSheet.id = 'modalStyles';
        styleSheet.textContent = modalStyles;
        document.head.appendChild(styleSheet);
    }
}

// Utility functions
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add notification styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        z-index: 3000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Auto remove
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 4000);
}

function closeModal() {
    const modal = document.querySelector('.learning-modal');
    if (modal) {
        modal.style.opacity = '0';
        modal.style.transform = 'scale(0.9)';
        setTimeout(() => {
            if (modal.parentNode) {
                modal.parentNode.removeChild(modal);
            }
        }, 300);
    }
}

function startLearningSession() {
    closeModal();
    showNotification('Starting your personalized learning session...', 'success');
    // In a real implementation, this would navigate to the learning interface
}

function downloadMaterials() {
    showNotification('Preparing your materials for download...', 'info');
    // In a real implementation, this would generate and download materials
}

// Navigation functions
function startLearning() {
    document.getElementById('upload').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

function showDemo() {
    document.getElementById('demo').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

function showFeatures() {
    document.getElementById('features').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

// Gemini 3 Pro Integration (Mock implementation)
// In a real implementation, this would use the actual Gemini 3 Pro API

async function analyzeContentWithGemini(files) {
    // This is a placeholder for actual Gemini 3 Pro integration
    // In the real implementation, you would:
    
    /*
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-3-pro-preview" });
    
    for (const file of files) {
        // Process file based on type
        let content;
        if (file.type.startsWith('image/')) {
            content = await file.arrayBuffer();
        } else if (file.type === 'application/pdf') {
            content = await extractPDFContent(file);
        } else {
            content = await file.text();
        }
        
        const result = await model.generateContent([
            {
                inlineData: {
                    mimeType: file.type,
                    data: content
                }
            },
            "Analyze this educational content and provide: 1) Content summary, 2) Key concepts, 3) Learning objectives, 4) Suggested interactive elements, 5) Learning style recommendations"
        ]);
        
        const response = await result.response;
        const text = response.text();
        
        // Process the AI response
        const analysis = parseAIResponse(text);
        console.log('AI Analysis:', analysis);
    }
    */
    
    // Mock response for demo
    return new Promise(resolve => {
        setTimeout(() => {
            resolve({
                summary: "Educational content about machine learning and AI applications",
                keyConcepts: ["Neural Networks", "Deep Learning", "Data Processing"],
                learningObjectives: ["Understand ML fundamentals", "Apply AI concepts"],
                interactiveElements: ["Interactive diagrams", "Code examples", "Quiz questions"],
                learningStyle: "Visual-Kinesthetic"
            });
        }, 2000);
    });
}

// Export functions for use in other modules
window.EduVibe = {
    startLearning,
    showDemo,
    showFeatures,
    analyzeContentWithGemini
};

// Initialize scroll effects
window.addEventListener('scroll', function() {
    const header = document.querySelector('.header');
    if (window.scrollY > 100) {
        header.style.background = 'rgba(255, 255, 255, 0.98)';
    } else {
        header.style.background = 'rgba(255, 255, 255, 0.95)';
    }
});