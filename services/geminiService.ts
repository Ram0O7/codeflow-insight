import { GoogleGenAI, Type, Schema, Chat } from "@google/genai";
import { AnalysisResult, AppMode } from "../types";

const MAX_CODE_LENGTH = 15000;

// Schema definition for the structured JSON output we expect from Gemini
const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    valid: {
      type: Type.BOOLEAN,
      description: "Whether the user input is related to coding or software engineering.",
    },
    explanation: {
      type: Type.STRING,
      description: "A detailed, step-by-step natural language explanation of the logic. Use Markdown formatting.",
    },
    pseudocode: {
      type: Type.STRING,
      description: "A structural pseudocode outline of the logic.",
    },
    mermaid: {
      type: Type.STRING,
      description: "Valid Mermaid.js graph definition (e.g., starts with 'graph TD'). Do not include markdown code blocks. IMPORTANT: All node labels MUST be enclosed in double quotes. Use simple alphanumeric node IDs (e.g., node1, node2) to facilitate mapping.",
    },
    nodeMapping: {
      type: Type.ARRAY,
      description: "A mapping between the mermaid Node IDs (e.g., 'node1') and the corresponding line numbers in the 'Original Code' (from codeVariations[0]).",
      items: {
        type: Type.OBJECT,
        properties: {
            nodeId: { type: Type.STRING, description: "The node ID used in the mermaid graph." },
            lines: { type: Type.ARRAY, items: { type: Type.NUMBER }, description: "1-based line numbers." }
        },
        required: ["nodeId", "lines"]
      }
    },
    codeVariations: {
      type: Type.ARRAY,
      description: "A list of code approaches. For 'Code Explainer', include the original (cleaned) and an optimized version. For 'Freestyle', include Brute Force, Optimized, etc.",
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "e.g., 'Original Code', 'Brute Force Approach', 'Optimized Solution (O(n))'" },
          code: { type: Type.STRING, description: "The executable code." },
          complexity: { type: Type.STRING, description: "Time and Space complexity (e.g., 'Time: O(n), Space: O(1)')" }
        },
        required: ["title", "code"]
      }
    },
    healthCheck: {
      type: Type.OBJECT,
      description: "Comprehensive code health analysis including complexity, security, and edge cases.",
      properties: {
        complexity: {
          type: Type.OBJECT,
          properties: {
            timeComplexity: { type: Type.STRING, description: "Big O notation for time (e.g., O(n), O(log n), O(1), O(n^2))" },
            spaceComplexity: { type: Type.STRING, description: "Big O notation for space (e.g., O(1), O(n))" },
            timeExplanation: { type: Type.STRING, description: "Brief explanation of time complexity." },
            spaceExplanation: { type: Type.STRING, description: "Brief explanation of space complexity." }
          },
          required: ["timeComplexity", "spaceComplexity", "timeExplanation", "spaceExplanation"]
        },
        security: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    severity: { type: Type.STRING, enum: ["Low", "Medium", "High", "Critical"] },
                    description: { type: Type.STRING },
                    suggestion: { type: Type.STRING }
                },
                required: ["severity", "description", "suggestion"]
            }
        },
        edgeCases: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    input: { type: Type.STRING },
                    description: { type: Type.STRING },
                    expectedBehavior: { type: Type.STRING }
                },
                required: ["input", "description", "expectedBehavior"]
            }
        }
      },
      required: ["complexity", "security", "edgeCases"]
    },
    errorReason: {
        type: Type.STRING,
        description: "A polite non-technical error message if valid is false.",
    }
  },
  required: ["valid", "explanation", "pseudocode", "mermaid", "codeVariations", "healthCheck"],
};

export const generateContent = async (
  input: string,
  mode: AppMode
): Promise<AnalysisResult> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please select an API Key.");
  }

  // Truncate input if it's too massive to prevent token overflow/waste
  const sanitizedInput = input.length > MAX_CODE_LENGTH 
    ? input.substring(0, MAX_CODE_LENGTH) + "\n...[TRUNCATED]" 
    : input;

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  let systemInstruction = "";
  let userPrompt = "";

  if (mode === AppMode.EXPLAINER) {
    systemInstruction = `
      You are an expert Senior Software Engineer and Architect. 
      Your task is to analyze code snippets and provide structural insights.
      1. Verify if the input is code.
      2. Explain the code in simple, clear natural language.
      3. Convert the logic into high-level pseudocode.
      4. Generate a 'mermaid' flowchart string.
         - Use 'graph TD'.
         - Use simple node IDs (e.g., N1, N2, N3) for ease of mapping.
         - CRITICAL: Enclose all node label text in double quotes (e.g., N1["Start function"]).
      5. Generate 'nodeMapping': Map each Mermaid Node ID to the specific line numbers in the 'Original Code' where that logic occurs.
      6. Provide 'codeVariations'.
      7. Perform a 'healthCheck': Analyze Time/Space complexity, Security vulnerabilities, and potential breaking Edge Cases.
    `;
    userPrompt = `Analyze the following code:\n\n${sanitizedInput}`;
  } else {
    systemInstruction = `
      You are an expert AI Coding Assistant.
      Your task is to process natural language coding requests.
      1. VALIDATE: If the prompt is NOT about coding, set 'valid' to false.
      2. EXPLAIN: Explain the solution.
      3. PSEUDOCODE: Write the pseudocode.
      4. MERMAID: Generate a 'graph TD' flowchart. Enclose labels in double quotes. Use simple IDs.
      5. NODE MAPPING: Map flowchart nodes to lines in the generated 'Optimized' code (since there is no original code).
      6. GENERATE VARIATIONS.
      7. HEALTH CHECK: Analyze Time/Space complexity, Security, and Edge Cases.
    `;
    userPrompt = `Request: ${sanitizedInput}`;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        thinkingConfig: { thinkingBudget: 2048 }
      },
    });

    const textResponse = response.text;
    if (!textResponse) throw new Error("No response from AI");

    // Try to parse JSON robustly (AI may add incidental text). Attempt direct parse, then extract JSON-looking substring.
    let parsed: any = null;
    try {
      parsed = JSON.parse(textResponse);
    } catch (e) {
      const match = textResponse.match(/\{[\s\S]*\}\s*$/);
      if (match) {
        try {
          parsed = JSON.parse(match[0]);
        } catch (e2) {
          throw new Error('Failed to parse AI JSON response');
        }
      } else {
        throw new Error('Failed to parse AI JSON response');
      }
    }

    // Helper: sanitize mermaid output and normalize node IDs
    const sanitizeMermaid = (m: string) => {
      if (!m) return { mermaid: '', idMap: {} };
      let s = m.replace(/```mermaid|```/g, '').trim();

      // Ensure a graph header exists. Common valid starters: graph, flowchart, sequenceDiagram, stateDiagram
      if (!/^\s*(graph|flowchart|sequenceDiagram|stateDiagram)/i.test(s)) {
        s = 'graph TD\n' + s;
      }

      // Ensure node labels inside square brackets are double-quoted and properly escaped
      // Handle labels with embedded quotes and brackets (e.g., arr["x"] -> arr (x))
      // This regex repeatedly matches and fixes labels, handling nested brackets
      s = s.replace(/([A-Za-z0-9_]+)\s*\[\s*(["\']?)([^\[\]]*?)\2\s*\]/g, (_m, id, _quote, content) => {
        // Strip outer quotes if present, trim
        let clean = content.trim();
        // Replace inner brackets with parentheses to avoid parser confusion
        clean = clean.replace(/[\[\]]/g, '()');
        // Escape any remaining double quotes by converting to single quotes
        clean = clean.replace(/"/g, "'");
        // Return with proper double-quote wrapping
        return `${id}["${clean}"]`;
      });

      // Normalize node IDs to alphanumeric+underscore and return mapping of replacements
      const idMap: Record<string, string> = {};
      s = s.replace(/\b([A-Za-z0-9\-:.]+)\b(?=\s*\[|\s*\(|\s*--|\s*->|\s*<-|:\s|\s*\[")/g, (m) => {
        if (/^[A-Za-z0-9_]+$/.test(m)) return m;
        const cleaned = m.replace(/[^A-Za-z0-9_]/g, '_');
        idMap[m] = cleaned;
        return cleaned;
      });

      return { mermaid: s, idMap };
    };

    // Validate parsed structure minimally
    if (typeof parsed !== 'object' || parsed === null) throw new Error('Unexpected AI response format');

    if (!parsed.valid) {
      return {
        valid: false,
        explanation: "",
        pseudocode: "",
        mermaid: "",
        codeVariations: [],
        error: parsed.errorReason || "Please enter a valid coding-related query.",
      };
    }

    // Sanitize mermaid
    const rawMermaid = (parsed.mermaid || '').replace(/```mermaid|```/g, '').trim();
    const { mermaid: cleanedMermaid, idMap } = sanitizeMermaid(rawMermaid);

    // Normalize nodeMapping to match cleaned IDs when possible
    let normalizedNodeMapping: any[] = [];
    if (Array.isArray(parsed.nodeMapping)) {
      normalizedNodeMapping = parsed.nodeMapping.map((m: any) => {
        const orig = String(m.nodeId || '');
        const cleaned = idMap[orig] || orig.replace(/[^A-Za-z0-9_]/g, '_');
        return { nodeId: cleaned, lines: Array.isArray(m.lines) ? m.lines : [] };
      });
    }

    // Final sanity: if mermaid is empty or invalid-looking, surface an error
    if (!cleanedMermaid || cleanedMermaid.length < 5) {
      return {
        valid: false,
        explanation: parsed.explanation || '',
        pseudocode: parsed.pseudocode || '',
        mermaid: '',
        codeVariations: Array.isArray(parsed.codeVariations) ? parsed.codeVariations : [],
        nodeMapping: normalizedNodeMapping,
        healthCheck: parsed.healthCheck,
        error: 'AI produced an empty or invalid Mermaid diagram. Try simplifying the input.'
      };
    }

    return {
      valid: true,
      explanation: parsed.explanation,
      pseudocode: parsed.pseudocode,
      mermaid: cleanedMermaid,
      codeVariations: Array.isArray(parsed.codeVariations) ? parsed.codeVariations : [],
      nodeMapping: normalizedNodeMapping,
      healthCheck: parsed.healthCheck
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to process request. The AI service might be busy or the input format is unexpected.");
  }
};

export const createChatSession = (context: { codeVariations: any[], explanation: string }): Chat => {
    if (!process.env.API_KEY) {
        throw new Error("API Key is missing.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Construct context string from variations
    const codeContext = context.codeVariations.map(v => `### ${v.title}\n${v.code}`).join('\n\n');

    const systemInstruction = `
      You are "CodeFlow Assistant", an expert software engineer.
      The user is viewing an analysis of the following code/solution.

      CONTEXT - CODE VARIATIONS:
      ${codeContext}

      CONTEXT - EXPLANATION:
      ${context.explanation}

      Your goal is to answer follow-up questions.
      - Be concise, technical, and helpful.
      - If the user asks for refactoring, provide the code snippet.
      - If the user asks "Why", explain the reasoning.
      - Use Markdown for code blocks.
    `;
  
    try {
      return ai.chats.create({
        model: 'gemini-3-flash-preview',
        config: {
          systemInstruction,
        },
      });
    } catch (e) {
      console.error('Failed to create chat session', e);
      throw new Error('Failed to initialize chat session');
    }
};
  
export const sendChatMessage = async (chat: Chat, message: string): Promise<string> => {
    try {
      const response = await chat.sendMessage({ message });
      return response.text || "";
    } catch (e) {
      console.error('Chat send error', e);
      return 'Sorry, I could not process that message right now.';
    }
};