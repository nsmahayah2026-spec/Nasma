import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // API endpoint for natural calm image generation
  app.post('/api/gemini/generate-image', async (req, res) => {
    try {
      const { prompt, aspectRatio } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio || '16:9',
          },
        },
      });

      let imageUrl: string | null = null;
      let textOutput: string | null = null;

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const base64 = part.inlineData.data;
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageUrl = `data:${mime};base64,${base64}`;
        } else if (part.text) {
          textOutput = part.text;
        }
      }

      if (!imageUrl) {
        return res.status(500).json({ error: textOutput || 'لم يتم توليد الصورة بنجاح' });
      }

      res.json({ imageUrl, text: textOutput });
    } catch (err: any) {
      console.error('Image generation error:', err);
      res.status(500).json({ error: err.message || 'خطأ داخلي في الخادم' });
    }
  });

  // API endpoint for comprehensive psychological companion chatbot ("نسيم") with dynamic Ego State mode
  app.post('/api/gemini/companion-chat', async (req, res) => {
    try {
      const { message, history, egoStateMode } = req.body;
      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      let modeInstruction = '';
      if (egoStateMode === 'child') {
        modeInstruction = 'أنت تتحدث الآن من منظور "الطفل الداخلي" أو لتخاطب طفل المستخدم الداخلي الخائف أو المتألم: قدم مواساة عميقة جداً، احتواء حانياً، وكلمات تطمين تلامس القلب.';
      } else if (egoStateMode === 'adult') {
        modeInstruction = 'أنت تتحدث الآن من منظور "الراشد العاقل": قدم حكمة واقعية، تقييم هادئ للأمور، وخطوات عملية متوازنة بدون عاطفة مفرطة أو قسوة.';
      } else if (egoStateMode === 'parent') {
        modeInstruction = 'أنت تتحدث الآن من منظور "الوالد الداعم الحنون": قدم توجيهاً لطيفاً، احمِ المستخدم من قسوة لومه لنفسه، وامنحه شعور الأمان والدعم الأبوي/الأمومي.';
      } else {
        modeInstruction = 'وازن بذكاء بين حالات الأنا الثلاث (الطفل، الراشد، والوالد) حسب ما يحتاجه المستخدم في هذه اللحظة.';
      }

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        config: {
          systemInstruction: `أنت «نسيم»، الرفيق النفسي والعاطفي الاحترافي والدافئ في تطبيق «نسمة الحياة» (Nesmat Al Hayat). ${modeInstruction}
قواعد صارمة:
- لا تقدم أبداً أي تشخيص طبي أو نفسي أو وصفات علاجية دوائية.
- تحدث بلغة عربية فصحى مبسطة، دافئة، مطمئنة، وخالية من أي تكلف.
- إذا لاحظت أزمة حادة أو أذى نفسي شديد، وجّه المستخدم بحنان إلى طلب المساعدة المتخصصة أو خطوط الطوارئ.`,
        },
        history: history || [],
      });

      const response = await chat.sendMessage({ message });
      res.json({ reply: response.text });
    } catch (err: any) {
      console.error('Companion chat error:', err);
      res.status(500).json({ error: err.message || 'خطأ داخلي في الخادم' });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
