import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface TutorRequestBody {
  messages: TutorMessage[];
  context?: {
    mode?: string;
    moduleTitle?: string;
    lessonTitle?: string;
    stepTitle?: string;
    difficulty?: string;
    completedCount?: number;
    totalLessons?: number;
    quizAverage?: number | null;
    topologySummary?: string;
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, aiConfigured: hasKey });
  });

  app.post('/api/tutor', async (req, res) => {
    try {
      const body = req.body as TutorRequestBody;
      if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Please enter a networking question for the instructor.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI Networking Instructor requires a configured GEMINI_API_KEY in Settings > Secrets. All lessons, interactive simulations, toolkit calculators, and labs work fully offline without it.',
        });
        return;
      }

      const ctx = body.context ?? {};
      const systemInstruction = [
        'You are the Senior Network Engineering Instructor inside NetLab Academy.',
        'Your teaching style is concise, technically rigorous (RFC/IEEE accurate), and deeply intuitive.',
        'Always connect theory to concrete packet headers, addresses, or real-world operational behavior.',
        'When helping with subnetting, show the binary/CIDR math step by step.',
        'When helping troubleshoot, guide the learner systematically using the OSI model.',
        'Keep responses well-structured, under ~260 words unless the user asks for a deep dive, and use clean markdown.',
        '',
        'Current Learner Context:',
        `- Active Workspace: ${ctx.mode ?? 'Learn'}`,
        `- Module: ${ctx.moduleTitle ?? 'Networking Fundamentals'}`,
        `- Lesson: ${ctx.lessonTitle ?? 'General Networking'}`,
        `- Current Step: ${ctx.stepTitle ?? 'Overview'}`,
        `- Difficulty Level: ${ctx.difficulty ?? 'Beginner'}`,
        `- Course Progress: ${ctx.completedCount ?? 0} / ${ctx.totalLessons ?? 33} lessons completed`,
        ctx.quizAverage !== null && ctx.quizAverage !== undefined
          ? `- Recent Quiz Accuracy: ${ctx.quizAverage}%`
          : '- Recent Quiz Accuracy: Not yet assessed',
        ctx.topologySummary ? `- Current Net Lab Topology: ${ctx.topologySummary}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const transcript = body.messages
        .slice(-10)
        .map((m) => `${m.role === 'user' ? 'Learner' : 'Instructor'}: ${m.content}`)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: transcript,
        config: {
          systemInstruction,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'The AI instructor returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error reaching Gemini AI service.';
      if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error:
            'Gemini API key was rejected. Please verify your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Rate limit reached on the Gemini API. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({ error: `AI Instructor error: ${message}` });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NetLab Academy listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
