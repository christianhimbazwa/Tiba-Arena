import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Initialisation des clients Gemini côté serveur uniquement
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY manquante dans les secrets du serveur.');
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

function getTtsGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY manquante dans les secrets du serveur.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Route 1 : Dialogue libre avec le patient simulé (gemini-4-hydrogen)
 */
app.post('/api/patient-chat', async (req, res) => {
  try {
    const {
      message,
      history = [],
      patientContext,
      hiddenClues = [],
      alreadyRevealedIds = [],
      tone = 'neutre',
    } = req.body as {
      message: string;
      history: { role: 'user' | 'patient'; text: string }[];
      patientContext: {
        prenom: string;
        ageTexte: string;
        sexe: string;
        poidsKg: number;
        plainte: string;
        pathologie: string;
        profilCache: string;
        niveauComprehension: string;
        croyances?: string;
        humeurInitiale: string;
      };
      hiddenClues: { id: string; question: string; reponse: string; indiceCritique?: boolean }[];
      alreadyRevealedIds: string[];
      tone?: string;
    };

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Le message du soignant est vide.' });
    }

    const ai = getGeminiClient();

    const cluesList = hiddenClues
      .map(
        (c) =>
          `- ID "${c.id}" (${alreadyRevealedIds.includes(c.id) ? 'déjà révélé' : 'caché'}) : Sujet "${c.question}" -> Réponse exacte à donner uniquement si le soignant le demande : "${c.reponse}"`,
      )
      .join('\n');

    const conversationLog = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Soignant' : 'Patient'} : ${m.text}`)
      .join('\n');

    const systemInstruction = `Tu incarnes ${patientContext.prenom} (ou son parent), patient en RDC.
RÈGLES STRICTES :
1. Réponds en 1 ou 2 phrases TRÈS COURTES (10 mots maximum par phrase). Langage simple et naturel.
2. Contexte : ${patientContext.ageTexte}, ${patientContext.poidsKg} kg. ${patientContext.plainte}
3. Profil caché : ${patientContext.profilCache}.
4. NE RÉVÈLE PAS les infos cachées si on ne te les demande pas :
${cluesList}
5. Adapte "emotion" selon le ton (${tone}) : inquiet, presse, mefiant, cooperatif, rassure.
6. Dans "newlyRevealedIds", mets uniquement les IDs révélés par ta réponse.`;

    const prompt = conversationLog
      ? `Historique :\n${conversationLog}\n\nQuestion : "${message.trim()}"`
      : `Question : "${message.trim()}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Réponse très courte du patient (max 2 phrases de 10 mots chacune).',
            },
            emotion: {
              type: Type.STRING,
              description: 'inquiet, presse, mefiant, cooperatif ou rassure.',
            },
            newlyRevealedIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'IDs exacts des indices révélés.',
            },
          },
          required: ['reply', 'emotion', 'newlyRevealedIds'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json({
      reply: parsed.reply || 'Répétez plus simplement, s’il vous plaît.',
      emotion: parsed.emotion || patientContext.humeurInitiale || 'inquiet',
      newlyRevealedIds: Array.isArray(parsed.newlyRevealedIds) ? parsed.newlyRevealedIds : [],
    });
  } catch (err) {
    console.error('Erreur /api/patient-chat:', err);
    const message = err instanceof Error ? err.message : 'Erreur Gemini';
    return res.status(500).json({
      error: `Mode hors ligne (${message}). Touche les icônes de questions.`,
    });
  }
});

/**
 * Route 2 : Synthèse vocale du patient via Gemini TTS (gemini-3.8-flash-lite-tts)
 */
app.post('/api/patient-tts', async (req, res) => {
  try {
    const { text, sexe = 'F', emotion = 'inquiet' } = req.body as {
      text: string;
      sexe?: 'F' | 'M';
      emotion?: string;
    };

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Texte manquant.' });
    }

    const ttsAi = getTtsGeminiClient();
    const voiceName = sexe === 'M' ? 'Charon' : 'Kore';
    const styleMap: Record<string, string> = {
      inquiet: 'Anxious patient speaking French clearly',
      presse: 'Hurried patient speaking French',
      mefiant: 'Hesitant patient speaking French',
      cooperatif: 'Calm patient speaking French clearly',
      rassure: 'Relieved warm patient speaking French clearly',
    };

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.trim().slice(0, 260),
              speechMetadata: {
                style: styleMap[emotion] || styleMap.cooperatif,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({ error: 'Audio non généré.' });
    }

    return res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err) {
    console.error('Erreur /api/patient-tts:', err);
    return res.status(500).json({ error: 'TTS indisponible.' });
  }
});

/**
 * Route 3 : Indice ultra-court du Tuteur (Dr. Clarisse)
 */
app.post('/api/tutor-hint', async (req, res) => {
  try {
    const { caseSummary, actionsDone, remainingObjectives } = req.body as {
      caseSummary: string;
      actionsDone: string[];
      remainingObjectives: string[];
    };

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Cas : ${caseSummary}
Fait : ${actionsDone.join(', ') || 'Rien'}
À faire : ${remainingObjectives.join(' | ')}

Donne UN indice en 10 mots maximum. Ne donne pas la réponse.`,
      config: {
        systemInstruction:
          'Tu es Dr. Clarisse. Réponds en UNE phrase très courte de 10 mots maximum.',
      },
    });

    return res.json({
      hint: response.text?.trim() || 'Vérifie le poids et la date sur la boîte.',
    });
  } catch (err) {
    console.error('Erreur /api/tutor-hint:', err);
    return res.status(500).json({
      error: 'Vérifie le poids, la péremption et pose une question.',
    });
  }
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tiba Arena server running on http://localhost:${PORT}`);
  });
}

startServer();
