<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# CodeFlow Insight

An AI-powered code analysis and visualization tool that leverages Google's Gemini API to explain code logic, generate flowcharts, analyze complexity, identify vulnerabilities, and suggest code optimizations.

## Core Features

**Code Explanation & Analysis**
- Analyzes code snippets and provides detailed step-by-step explanations
- Generates pseudocode representations
- Creates interactive Mermaid.js flowcharts with node-to-line mapping
- Supports two analysis modes:
  - **Explainer Mode**: For understanding existing code
  - **Freestyle Mode**: For algorithm design and problem-solving

**Code Variations & Optimization**
- Generates multiple code approaches (original, brute force, optimized)
- Displays time and space complexity for each variation
- Interactive code editor with syntax highlighting

**Health Check Analysis** (when available)
- **Complexity Analysis**: Time and space complexity breakdown
- **Security Vulnerabilities**: Identifies potential security issues with severity levels
- **Edge Cases**: Suggests test cases and expected behaviors

**Interactive Features**
- **Flowchart Visualization**: Zoom, pan, download capability with dark/light theme support
- **Code-to-Flowchart Mapping**: Click flowchart nodes to highlight corresponding code lines
- **AI Chat**: Ask follow-up questions about code with persistent chat history
- **History Sidebar**: Browse and reload previous analyses
- **Syntax Highlighting**: Prism.js syntax highlighting for multiple languages

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite
- **UI Components**: Lucide React icons, Tailwind CSS
- **Code Visualization**: Mermaid.js for flowcharts, react-zoom-pan-pinch for interactive charts
- **Code Editing**: React Simple Code Editor with Prism.js
- **AI Integration**: Google Generative AI SDK (Gemini API)
- **Markdown Support**: react-markdown for formatted output
- **Deployment**: GitHub Pages ready

## Installation & Setup

**Prerequisites**: 
- Node.js (v18 or higher recommended)
- Google Gemini API key (free tier available)

### Local Development

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure API Key:**
   Create a `.env.local` file in the root directory:
   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   ```
   
   Get your API key from [Google AI Studio](https://aistudio.google.com/)

3. **Start development server:**
   ```bash
   npm run dev
   ```
   
   The app will be available at `http://localhost:3000/codeflow-insight`

### Build for Production

```bash
npm run build
```

Output will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Deployment

### GitHub Pages

1. **Build the project:**
   ```bash
   npm run build
   ```

2. **Deploy:**
   ```bash
   npm run deploy
   ```

The app is configured with `base: '/codeflow-insight'` in Vite config for GitHub Pages hosting.

## Project Structure

```
src/
├── components/
│   ├── InputPanel.tsx          # Code input editor with line tracking
│   ├── ResultPanel.tsx         # Multi-tab output (explanation, pseudocode, code, chat, health)
│   ├── FlowchartPanel.tsx      # Mermaid flowchart visualization
│   └── HistorySidebar.tsx      # Analysis history management
├── services/
│   └── geminiService.ts        # Gemini API integration with structured output
├── utils/
│   ├── cache.ts                # Local caching of analysis results
│   └── history.ts              # History persistence in localStorage
├── types.ts                    # TypeScript interfaces (AppMode, AnalysisResult, etc.)
├── App.tsx                     # Main app logic and state management
└── index.tsx                   # React entry point
```

## Key Patterns

**Structured Output**: Uses JSON Schema with Gemini API to ensure consistent, structured analysis results with mermaid diagrams, complexity analysis, and vulnerability detection.

**Caching Strategy**: Results are cached by input code + mode to avoid redundant API calls for identical inputs.

**Interactive Node Mapping**: Flowchart nodes are mapped to source code lines, enabling click-to-highlight interaction between visualization and code.

**Chat Sessions**: Persistent multi-turn conversations using Gemini's Chat API for follow-up questions.

**Dark/Light Theme**: Full theme support with dynamic Mermaid re-rendering based on theme changes.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_GEMINI_API_KEY` | Yes | Google Gemini API key for code analysis |

## View App in AI Studio

View your app in AI Studio: https://ai.studio/apps/drive/1x0yiaRlsXfchMk-6fka1R30LMVU_EJOe
