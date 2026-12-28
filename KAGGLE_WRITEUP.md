# EduVibe: AI-Powered Multimodal Learning Platform

## Project summary

EduVibe turns any educational material into a personalised, interactive lesson. A learner
drops in a PDF, an image, a video or an audio file and the platform analyses it with
Google's Gemini API, works out how they learn best, and assembles the source into a
learning path, a concept map, a quiz with explanations and an exportable study sheet.
The whole application is static, so it runs from GitHub Pages, installs as an app and
keeps working offline.

## Technical implementation

EduVibe is built with HTML5, CSS3 and vanilla JavaScript, with no framework, no server
and no database. Uploads are validated in the browser, converted into inline multimodal
parts and sent to the Gemini `generateContent` endpoint. The request asks for
`application/json` output against a JSON schema, which guarantees that topics,
learning objectives, a learning path and assessment questions arrive in a predictable
shape. The client authenticates with the `x-goog-api-key` header so the key never
appears in a URL, retries rate limited requests with exponential backoff, and falls back
to a bundled sample lesson when no key is configured.

## Key innovations

1. **Multimodal analysis** - documents, images, video and audio are all read by a
   multimodal model, so a photograph of a whiteboard works as well as a lecture handout.
2. **Structured lesson generation** - a schema constrained response means the platform
   always receives an objective, a path, a presentation profile and assessable questions
   instead of free form prose.
3. **Adaptive presentation** - the analysis returns visual, auditory and kinesthetic
   scores that describe how the material itself should be presented.
4. **Explanations, not just scores** - every generated question carries an explanation,
   so a wrong answer teaches.
5. **Accessible and offline** - the interface is built against WCAG 2.2 AA, and a
   service worker keeps the application usable without a connection.

## Impact and utility

EduVibe is designed for self directed learners, educators preparing material, and
corporate training teams who need a fast first draft of a lesson from source documents.
Because it runs entirely in the browser, a school can deploy it on static hosting at no
infrastructure cost, and a learner can install it and study without a connection.
Exported study notes make the output usable outside the platform.

## Gemini integration

The platform uses the Gemini API for multimodal understanding and structured generation.
Content analysis, learning path construction and question writing are all performed by
the model, with the client handling authentication, retries, size limits and validation
of the returned JSON.

## Future scalability

The architecture is deliberately split so that the analysis pipeline can move behind a
server side proxy without touching the interface: the key would then stay on the
server, progress could synchronise across devices, and a classroom view could be added
for educators. The static core means none of these steps require a rewrite.

---

*Built by Cavin Otieno for the Google DeepMind Gemini hackathon.*
