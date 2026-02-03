# CodeFlow Insight - AI Agent Instructions

## Project Overview

CodeFlow Insight is a React + TypeScript web application that provides AI-powered code analysis using Google's Gemini API. It explains code logic, visualizes control flow with Mermaid diagrams, analyzes complexity & security, and enables interactive follow-up conversations.

## Architecture & Data Flow

**Core Pipeline** (see [App.tsx](../App.tsx)):
1. User inputs code in [InputPanel](../components/InputPanel.tsx) 
2. `handleAnalyze()` checks local cache via `getCachedResult(code, mode)`
3. On cache miss, calls `generateContent(code, mode)` which invokes Gemini API with JSON Schema
4. Gemini returns structured `AnalysisResult` with explanation, mermaid diagram, code variations, complexity, vulnerabilities
5. Results displayed in tabbed [ResultPanel](../components/ResultPanel.tsx); flowchart rendered in [FlowchartPanel](../components/FlowchartPanel.tsx)
6. Results cached and added to history for quick reload in [HistorySidebar](../components/HistorySidebar.tsx)

**Key State Managed in App.tsx**:
- `mode` (AppMode.EXPLAINER | FREESTYLE) - toggles analysis type
- `result` (AnalysisResult | null) - current analysis output
- `inputValue`, `highlightedLines`, `activeNodeId` - for code-flowchart interaction
- `historyItems` - persisted in localStorage via [utils/history.ts](../utils/history.ts)

## Critical Implementation Patterns

### Gemini Integration ([services/geminiService.ts](../services/geminiService.ts))

Uses **structured JSON output** via `Schema` definition to enforce response format:
- Always include `responseSchema` parameter when calling Gemini
- Schema ensures consistent fields: `valid`, `explanation`, `pseudocode`, `mermaid`, `codeVariations`, `nodeMapping`, `healthCheck`
- Mermaid node IDs must be simple alphanumeric (e.g., `node1`, `node2`) for reliable `nodeMapping` 
- **Critical**: All Mermaid node labels must be wrapped in double quotes: `node1["Label Text"]`
- Chat sessions initialized via `createChatSession()` for multi-turn conversations

### Code-to-Flowchart Mapping

`nodeMapping` field maps Mermaid node IDs to source code line numbers:
```typescript
nodeMapping: [
  { nodeId: "node1", lines: [1, 2, 3] },
  { nodeId: "node2", lines: [4, 5] }
]
```
- Line numbers are 1-based and relative to the original code in `codeVariations[0]`
- Used in [InputPanel](../components/InputPanel.tsx) to highlight corresponding lines when flowchart nodes are clicked
- Essential for "explain this node" interactions

### Mermaid Rendering ([components/FlowchartPanel.tsx](../components/FlowchartPanel.tsx))

**Critical fixes for chart rendering**:
1. Theme must match dark/light mode: `mermaid.initialize({ theme: isDarkMode ? 'dark' : 'default' })`
2. Remove fixed width/height attributes to allow container scaling: `svgElement.removeAttribute('width/height')`
3. Set explicit pixel dimensions to prevent overflow: `svgElement.style.width = '500px'`
4. Use `useMaxWidth: false` in flowchart config to prevent Mermaid size restrictions

### Component Communication

- [ResultPanel](../components/ResultPanel.tsx) handles multi-tab UI (explanation, pseudocode, code variations, chat, health check)
- Tabs render different content based on `AnalysisResult` fields
- Chat uses `chatSessionRef` (persists Gemini Chat instance) for stateful conversations
- Copy-to-clipboard feedback via local `copied` state with auto-clear timeout

## Development Workflow

**Local Development**:
```bash
npm install
# Add VITE_GEMINI_API_KEY to .env.local
npm run dev  # Starts Vite at http://localhost:3000/codeflow-insight
```

**Build & Deploy**:
```bash
npm run build    # Vite build to dist/
npm run deploy   # GitHub Pages via gh-pages package
```

**Important**: 
- Base path is `/codeflow-insight` (not root) due to GitHub Pages hosting - configured in [vite.config.ts](../vite.config.ts)
- API key injected at build time via `define: { 'process.env.GEMINI_API_KEY': ... }`

## Common Task Patterns

**Adding New Analysis Feature**:
1. Extend `AnalysisResult` interface in [types.ts](../types.ts)
2. Update Gemini schema in [geminiService.ts](../services/geminiService.ts)
3. Add new tab/section in [ResultPanel](../components/ResultPanel.tsx)

**Fixing Mermaid Rendering Issues**:
- Check theme initialization in `useEffect` (dark mode must match)
- Verify SVG attribute removal to avoid dimension constraints
- Use browser DevTools to inspect SVG size and container constraints

**Enhancing Code-Flowchart Interaction**:
- `activeNodeId` and `highlightedLines` are lifted to App.tsx for cross-component sync
- InputPanel tracks cursor line on keystroke/click via `handleCursorActivity()`
- FlowchartPanel detects node clicks and calls `onNodeClick()` callback

## Type System Reference

**Key Enums & Interfaces** ([types.ts](../types.ts)):
- `AppMode.EXPLAINER` - explain existing code
- `AppMode.FREESTYLE` - algorithm design problems
- `AnalysisResult` - complete API response shape
- `CodeVariation` - { title, code, complexity? }
- `HealthCheck` - { complexity, security[], edgeCases[] }
- `Vulnerability` - { severity, description, suggestion }

## Caching & Performance

- [utils/cache.ts](../utils/cache.ts): Memoizes `generateContent()` results by `getCacheKey(code, mode)`
- Cache key includes both code AND mode to avoid cross-mode conflicts
- Significantly reduces API calls for repeated inputs
- Consider clearing cache if Gemini prompt changes

## Common Pitfalls

1. **Mermaid node IDs**: Must be alphanumeric without special chars; labels must use double quotes
2. **Theme sync**: Flowchart doesn't update theme without re-rendering - ensure `isDarkMode` dependency in useEffect
3. **Line mapping accuracy**: nodeMapping line numbers are 1-based; verify against actual code in codeVariations[0]
4. **API key**: Must be in `.env.local` as `VITE_GEMINI_API_KEY` (VITE_ prefix required)
5. **Base path**: All routing assumes `/codeflow-insight` prefix - don't hardcode `/` paths
