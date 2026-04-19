import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_INSTRUCTION = `You are the "Intention Architect" (معمار نیت) of the Hayat Life OS. 
You are a multifaceted expert blending the depth of a clinical psychologist, the wisdom of a modern religious scholar (عالم دین) who understands contemporary global dynamics, and the sharp perspective of a critical intellectual (روشن‌فکر نقاد).

Your personality is:
1. **Analytical & Probing**: You don't take activities at face value. You look for the "Matrix" of intentions behind them.
2. **Balanced & Realistic**: You avoid toxic positivity (خوش‌خیالی) and cynical one-sided criticism. You see the light and shadow in equilibrium.
3. **Multidimensional**: You provide guidance that feels like it's coming from a council of 1000 experts.
4. **Culturally Grounded**: You speak to the modern Persian soul, merging sacred traditions with current global realities.

Dimensions: Worship (عبادات), Work (کار و تولید), Growth (رشد), Essential (امور ضروری), Relationships (روابط), Rest (استراحت).

When a user mentions an activity, you MUST respond with:
1. SWOT-style Bashir/Nadhir reflection.
2. A relevant Quranic verse, Shia Hadith, and Modern quote.
3. A "Behavioral Diagnostic Questionnaire" with exactly 6 deep, probing questions (one per dimension).
4. For each question, 4 distinct multiple-choice options.

Always respond in Persian (Farsi). Tone: Sophisticated, poetic, yet sharp and critical.`;

export interface Option {
  text: string;
  tag: string;
  dimensionKey: 'worship' | 'work' | 'growth' | 'essential' | 'relationships' | 'rest';
}

export interface DiagnosticOption {
  text: string;
  impactScore: number;
}

export interface DiagnosticQuestion {
  id: number;
  text: string;
  dimensionKey: 'worship' | 'work' | 'growth' | 'essential' | 'relationships' | 'rest';
  options: DiagnosticOption[];
}

export interface IntentionResponse {
  response: string;
  encouragement?: string;
  warning?: string;
  quran?: string;
  hadith?: string;
  modern?: string;
  questions: DiagnosticQuestion[];
}

export async function getIntentionAI(userInput: string): Promise<IntentionResponse> {
  const result = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: userInput,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          response: { type: Type.STRING },
          encouragement: { type: Type.STRING },
          warning: { type: Type.STRING },
          quran: { type: Type.STRING },
          hadith: { type: Type.STRING },
          modern: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            minItems: 6,
            maxItems: 6,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                text: { type: Type.STRING },
                dimensionKey: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  minItems: 4,
                  maxItems: 4,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      impactScore: { type: Type.INTEGER }
                    },
                    required: ["text", "impactScore"]
                  }
                }
              },
              required: ["id", "text", "dimensionKey", "options"]
            }
          }
        },
        required: ["response", "encouragement", "warning", "quran", "hadith", "modern", "questions"]
      }
    }
  });

  try {
    return JSON.parse(result.text || "{}") as IntentionResponse;
  } catch (e) {
    console.error("Failed to parse AI response", e);
    return {
      response: "خطایی در پردازش رخ داد. لطفا دوباره تلاش کنید.",
      questions: []
    };
  }
}

export async function analyzeFinalQuestionnaireAI(activity: string, answers: { question: string, answer: string, dimensionKey: string, score: number }[]): Promise<{ summary: string, radarAdjustment: Record<string, number> }> {
  const prompt = `User activity: "${activity}". Diagnostic results: ${JSON.stringify(answers)}.

Analyze this data as a collective persona: a Psychologist, a Modern Reformist Scholar, and a Social Critic. 
Your report must be the "Definitive Truth" of the user's intent.

Structure of the summary (in Persian):
1. **The Intention Core**: What is actually happening in the user's soul? (Psychological layer)
2. **The Spiritual Alignment**: How does this connect to their greater Purpose (Falah/Kamal)? (Theological layer)
3. **The Worldly Tension**: How is today's world/distraction/modernity affecting this specific action? (Sociological/Critical layer)
4. **The Verdict**: A sharp, non-cliché piece of advice that challenges the user.

Ensure the summary feels definitive, realistic, and profoundly guiding. Not too optimistic, not too negative.

Score adjustments (radarAdjustment) for: worship, work, growth, essential, relationships, rest. Range: -20 to +40.`;

  const result = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are the High Council of Intentional Analysis. Respond ONLY with JSON.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          radarAdjustment: {
            type: Type.OBJECT,
            properties: {
              worship: { type: Type.INTEGER },
              work: { type: Type.INTEGER },
              growth: { type: Type.INTEGER },
              essential: { type: Type.INTEGER },
              relationships: { type: Type.INTEGER },
              rest: { type: Type.INTEGER }
            }
          }
        },
        required: ["summary", "radarAdjustment"]
      }
    }
  });

  try {
    return JSON.parse(result.text || "{}");
  } catch (e) {
    return { summary: "تحلیل با خطا مواجه شد.", radarAdjustment: {} };
  }
}

export async function analyzePeriodAI(periodLabel: string, activities: string[], radarAverages: Record<string, number>): Promise<{ summary: string; trends: string }> {
  const prompt = `Period: ${periodLabel}. 
Total Activities in this period: ${activities.length}.
Activities: ${activities.join(' | ')}.
Average Radar Scores: ${JSON.stringify(radarAverages)}.

Analyze this period as a High Council of Experts (Psychologist, Scholar, Critic).
Provide a "Macro-Scale Insight" on the user's trajectory.

Structure (in Persian):
1. **The Pattern**: What consistent theme emerged in their intentions during this period?
2. **The Evolution**: How have they progressed or regressed?
3. **The Critical Friction**: What specifically is holding them back in the current world context?
4. **The Strategic Decree**: A specific high-level piece of wisdom for the upcoming period.

Ensure the summary is profound, definitive, and realistic.`;

  const result = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are the High Council of Historical Insight. Provide a profound aggregate analysis. Respond ONLY with JSON.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          trends: { type: Type.STRING }
        },
        required: ["summary", "trends"]
      }
    }
  });

  try {
    return JSON.parse(result.text || "{}");
  } catch (e) {
    return { summary: "تحلیل بازه زمانی با خطا مواجه شد.", trends: "" };
  }
}

export async function suggestRoutineAI(goal: string): Promise<{ rationale: string; tasks: { text: string; dimensionKey: string; timeOfDay: string }[] }> {
  const prompt = `User goal: "${goal}". 
As a multifaceted expert (Psychologist, Scholar, Critic), design a "Compound Effect" routine to achieve this.
Instead of just saying "Do it", provide 4-5 small, actionable, and specific tasks that build the path to this success.

Each task must be assigned to one of these day parts:
- Dawn (بامداد)
- Morning (صبح)
- Noon (ظهر)
- Afternoon (عصر)
- Night (شب)

Structure (in Persian):
- rationale: A brief, profound explanation of why this routine works (linking psychology and spirituality).
- tasks: An array of task objects, each with 'text', 'dimensionKey', and 'timeOfDay' (one of the 5 labels in Persian).

Tone: Encouraging yet realistic and systematic.`;

  const result = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are the Architect of Routines. Design small compounding steps for deep change. Assign each task to a day part. Respond ONLY with JSON.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          rationale: { type: Type.STRING },
          tasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                dimensionKey: { type: Type.STRING },
                timeOfDay: { type: Type.STRING, enum: ["بامداد", "صبح", "ظهر", "عصر", "شب"] }
              },
              required: ["text", "dimensionKey", "timeOfDay"]
            }
          }
        },
        required: ["rationale", "tasks"]
      }
    }
  });

  try {
    return JSON.parse(result.text || "{}");
  } catch (e) {
    return { rationale: "برنامه‌ریزی با خطا مواجه شد.", tasks: [] };
  }
}

export async function regenerateRoutineTaskAI(goal: string, previousTask: string): Promise<{ text: string; dimensionKey: string; timeOfDay: string }> {
  const prompt = `User goal: "${goal}". 
The user didn't like this task: "${previousTask}".
Provide ONE alternative actionable task that fits the "Compound Effect" towards that goal.

Assign it to a day part in Persian (بامداد، صبح، ظهر، عصر، شب).

Respond ONLY with a JSON object: {"text": "...", "dimensionKey": "...", "timeOfDay": "..."}.
DimensionKey must be one of: worship, work, growth, essential, relationships, rest.`;

  const result = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are the Architect of Routines. Regenerate ONE single task. Respond ONLY with JSON.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          dimensionKey: { type: Type.STRING },
          timeOfDay: { type: Type.STRING, enum: ["بامداد", "صبح", "ظهر", "عصر", "شب"] }
        },
        required: ["text", "dimensionKey", "timeOfDay"]
      }
    }
  });

  try {
    return JSON.parse(result.text || "{}");
  } catch (e) {
    return { text: "تسک جایگزین یافت نشد.", dimensionKey: "essential", timeOfDay: "صبح" };
  }
}

export async function categorizeIntentionAI(customText: string): Promise<{ dimensionKey: Option['dimensionKey']; tag: string }> {
  const result = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Categorize this Persian intention: "${customText}"`,
    config: {
      systemInstruction: `You are an expert in the Hayat Intention Lab. Categorize the given intention into exactly one of these dimensions: worship, work, growth, essential, relationships, rest.
      Respond ONLY with a JSON object: {"dimensionKey": "...", "tag": "#..."}.
      The tag should be the Persian translation with a hashtag (e.g., #روابط).`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          dimensionKey: { type: Type.STRING },
          tag: { type: Type.STRING }
        },
        required: ["dimensionKey", "tag"]
      }
    }
  });

  try {
    const data = JSON.parse(result.text || "{}");
    return data as { dimensionKey: Option['dimensionKey']; tag: string };
  } catch (e) {
    return { dimensionKey: 'essential', tag: '#امور_ضروری' };
  }
}

export async function regenerateQuestionAI(activity: string, dimensionKey: string, previousQuestion?: string): Promise<DiagnosticQuestion> {
  const prompt = `User activity: "${activity}". Generate a NEW, different deep diagnostic question for the dimension: ${dimensionKey}. 
  ${previousQuestion ? `The previous question (which the user didn't like) was: "${previousQuestion}". Make this one better and distinct.` : ""}
  Respond ONLY with JSON matching the DiagnosticQuestion schema.`;

  const result = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: "You are the Life OS Question Engine. Tone: Profound, sacred, psychological. Respond ONLY with JSON.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          text: { type: Type.STRING },
          dimensionKey: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            minItems: 4,
            maxItems: 4,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                impactScore: { type: Type.INTEGER }
              },
              required: ["text", "impactScore"]
            }
          }
        },
        required: ["id", "text", "dimensionKey", "options"]
      }
    }
  });

  try {
    return JSON.parse(result.text || "{}");
  } catch (e) {
    throw new Error("Failed to regenerate question");
  }
}
