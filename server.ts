import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Gemini Summarize
app.post("/api/gemini/summarize", async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: "Content is required" });

    const result = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: [{ role: "user", parts: [{ text: `Zusammenfassen Sie diese E-Mail in genau einem Satz (max. 15 Wörter) auf Deutsch:\n\n${content}` }] }],
    });

    res.json({ summary: result.text });
  } catch (error: any) {
    console.error("Gemini Summarize Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Gemini Smart Replies
app.post("/api/gemini/replies", async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: "Content is required" });

    const result = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: [{ role: "user", parts: [{ text: `Erstellen Sie 3 kurze, passende Antwortvorschläge (Smart Replies) für diese E-Mail auf Deutsch. Geben Sie nur die Antworten als JSON-Array von Strings zurück.\n\nE-Mail:\n${content}` }] }],
      config: {
        responseMimeType: "application/json",
      }
    });

    try {
      const replies = JSON.parse(result.text || "[]");
      res.json({ replies });
    } catch {
      res.json({ replies: [] });
    }
  } catch (error: any) {
    console.error("Gemini Replies Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Gemini Draft
app.post("/api/gemini/draft", async (req, res) => {
  try {
    const { prompt, context } = req.body;
    if (!prompt) return res.status(400).json({ error: "Prompt is required" });

    const result = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: [{ role: "user", parts: [{ text: `Formulieren Sie eine professionelle, fehlerfreie E-Mail auf Deutsch basierend auf diesen Stichpunkten: "${prompt}". ${context ? `Kontext der vorherigen E-Mail: ${context}` : ""}` }] }],
    });

    res.json({ draft: result.text });
  } catch (error: any) {
    console.error("Gemini Draft Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Roify AI Chat
app.post("/api/roify", async (req, res) => {
  try {
    const { message, history } = req.body;
    
    // Sanitize history: Gemini expects "model" instead of "assistant"
    const sanitizedHistory = (history || []).map((msg: any) => ({
      role: msg.role === 'assistant' ? 'model' : msg.role,
      parts: msg.parts
    }));

    const chat = ai.chats.create({
      model: "gemini-flash-latest",
      config: {
        systemInstruction: "Du bist Roify AI, der intelligente Assistent der RSuite. Du bist hilfsbereit, professionell und beherrschst alle Office-Aufgaben perfekt. Du antwortest immer auf Deutsch.",
      },
      history: sanitizedHistory,
    });

    const result = await chat.sendMessage({ message });
    res.json({ text: result.text });
  } catch (error: any) {
    console.error("Roify Chat Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Image Generation for Presentations
app.post("/api/gemini/generate-image", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: "Prompt is required" });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
        },
      },
    });

    let imageUrl = null;
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        imageUrl = `data:image/png;base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) {
        throw new Error("No image data received from Gemini");
    }

    res.json({ imageUrl });
  } catch (error: any) {
    console.error("Gemini Image Gen Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Vite middleware setup
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

setupVite();
