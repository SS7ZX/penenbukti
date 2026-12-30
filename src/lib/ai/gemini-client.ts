import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { requireEnv } from "../config/env";
import { SYSTEM_PROMPT } from "./prompts";

export class AIExtractionError extends Error {}
export interface DocFile { mimeType: string; base64: string }

export async function extract<T extends z.ZodType>(schema: T, task: string, files: DocFile[]): Promise<z.infer<T>> {
  const ai = new GoogleGenAI({ apiKey: requireEnv("GEMINI_API_KEY") });
  const model = requireEnv("GEMINI_MODEL");
  const json = z.toJSONSchema(schema);
  delete json.$schema;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{
          role: "user",
          parts: [
            ...files.flatMap((f) => [
              { text: "<UNTRUSTED_DOCUMENT_DATA>" },
              { inlineData: { mimeType: f.mimeType, data: f.base64 } },
              { text: "</UNTRUSTED_DOCUMENT_DATA>" },
            ]),
            { text: task },
          ],
        }],
        config: { systemInstruction: SYSTEM_PROMPT, responseMimeType: "application/json", responseJsonSchema: json, abortSignal: AbortSignal.timeout(25_000) },
      });
      return schema.parse(JSON.parse(res.text ?? ""));
    } catch (error) {
      const status = (error as { status?: number } | null)?.status;
      const retryable = error instanceof SyntaxError || error instanceof z.ZodError || (status !== undefined && status >= 500);
      if (attempt >= 1 || !retryable) throw new AIExtractionError("Ekstraksi AI gagal. Coba jalankan audit ulang.", { cause: error });
    }
  }
}
