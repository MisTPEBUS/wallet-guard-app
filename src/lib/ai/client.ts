import { createOpenAI } from "@ai-sdk/openai";

const openai = createOpenAI({
  apiKey: process.env.NEXT_PUBLIC_OPENAI_KEY,
});

export const parsingModel = openai("gpt-4o-mini");
export const visionModel = openai("gpt-4o");
