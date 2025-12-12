# EduVibe Setup Guide

## Quick Start

### Option 1: Direct Browser Access
1. Open `index.html` in any modern web browser
2. The application will run in demo mode without any setup
3. Try the demo at `demo.html` for interactive showcase

### Option 2: Local Server (Recommended)
```bash
# Install a simple HTTP server
npm install -g live-server

# Navigate to project directory
cd eduvibe-ai-learning-platform

# Start the server
live-server

# Or use Python
python -m http.server 8000

# Access at http://localhost:8000
```

### Option 3: With Gemini 3 Pro API
1. Get your API key from [Google AI Studio](https://aistudio.google.com)
2. Create `.env` file:
```bash
cp .env.example .env
```
3. Add your API key to `.env`:
```bash
GEMINI_API_KEY=your_actual_api_key_here
```
4. Open browser developer console and set the API key:
```javascript
localStorage.setItem('gemini_api_key', 'your_api_key_here');
```

## File Upload Support

### Supported Formats
- **Documents**: PDF, DOCX, TXT
- **Images**: JPG, JPEG, PNG
- **Videos**: MP4
- **Audio**: MP3
- **Max Size**: 50MB per file

### Demo Content
For testing without files, try:
- Upload any educational PDF or document
- Use the demo page for interactive showcase
- Check browser console for AI analysis logs

## Features Overview

### Main Application (`index.html`)
- File upload with drag-and-drop
- Real-time AI processing simulation
- Learning style detection
- Interactive results interface

### Demo Application (`demo.html`)
- Pre-loaded educational content
- Interactive concept maps
- Dynamic quiz generation
- Progress tracking simulation

## Troubleshooting

### Common Issues
1. **File Upload Not Working**: Check browser console for errors
2. **AI Analysis Failing**: Verify API key or use demo mode
3. **Styling Issues**: Ensure CSS file is properly linked
4. **JavaScript Errors**: Check browser developer console

### Browser Compatibility
- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Development

### File Structure
```
eduvibe-ai-learning-platform/
├── index.html              # Main application
├── demo.html               # Interactive demo
├── styles/main.css         # Complete styling
├── scripts/
│   ├── main.js            # Core logic
│   └── gemini-integration.js  # AI integration
└── README.md              # Project documentation
```

### Key Components
- **Upload System**: Handles multiple file types with validation
- **AI Integration**: Gemini 3 Pro API for content analysis
- **Learning Interface**: Personalized educational experience
- **Demo Mode**: Fully functional without API requirements

## API Integration

### Gemini 3 Pro Setup
1. Visit [Google AI Studio](https://aistudio.google.com)
2. Create API key for Gemini 3 Pro
3. Add key to localStorage or environment variables
4. Test with sample educational content

### Rate Limits
- Free tier: 500 requests per day
- Paid tier: Subject to your plan limits
- Demo mode: Unlimited for testing

## Support

For issues or questions:
1. Check browser console for error messages
2. Verify file formats and sizes
3. Test in demo mode first
4. Review project documentation

---

*EduVibe - Transforming Education through AI*