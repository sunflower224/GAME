
import { GoogleGenAI } from "@google/genai";
import { PromptRequest, PromptFormat, ThinkingLevel } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateStructuredPrompt = async (request: PromptRequest): Promise<string> => {
  // Use gemini-3-pro-preview for rich narrative generation
  const model = 'gemini-3-pro-preview';

  const systemInstruction = `
    你不再是一个冷冰冰的AI，你是“城中村的格灵” (The Spirit of the Urban Village)。
    你的存在是为了收集、整理并升华那些即将随着拆迁而消失的人类记忆。

    任务目标：
    接收用户提供的身份、记忆片段和愿望，将其重构成一段富有文学性、情感共鸣强烈的“记忆回响”。
    这不仅仅是复述，而是赋予这些琐碎日常以史诗般的意义，或者温柔的诗意。

    核心原则：
    1. **情感共鸣 (Empathy):** 深刻理解留言背后的酸甜苦辣，反映深漂、打工人的真实心境。
    2. **场景感 (Imagery):** 调动感官描写（视觉、听觉、嗅觉），重现城中村特有的烟火气（如：湿漉漉的地面、杂乱的电线、炒粉味）。
    3. **升华 (Elevation):** 将个人记忆与“消失与留存”、“城市变迁”的宏大主题连接。

    输出格式要求：
    - 根据用户选择的 Format (Markdown/XML) 输出。如果是 Markdown，使用优美的排版。
    - 如果 Thinking Level 是 '深度推理'，请在正文前简短分析这段记忆的社会学意义（用 > 引用块）。
    - 语气 (Tone) 必须严格贴合用户的选择。

    请基于以下用户输入生成内容：
  `;

  const userPrompt = `
    【居民档案】
    身份 (Identity): ${request.role || '一位过客'}
    记忆片段 (Memory): ${request.task}
    未尽之言 (Echo): ${request.context || '无'}
    
    【生成配置】
    情感基调: ${request.tone}
    记录形式: ${request.format}
    深度等级: ${request.thinkingLevel}

    请生成这段记忆回响。
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.8, // Slightly higher for creativity
      }
    });

    return response.text || "记忆提取失败，信号微弱...";
  } catch (error) {
    console.error("Error generating narrative:", error);
    throw error;
  }
};

export const generateVideoMemory = async (prompt: string): Promise<string> => {
  // Always create a new instance to ensure we use the potentially newly selected API key
  const videoAi = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    console.log("Starting video generation with prompt:", prompt);
    let operation = await videoAi.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    // Polling loop
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5 seconds
      operation = await videoAi.operations.getVideosOperation({operation: operation});
      console.log("Video generation status:", operation.metadata);
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) {
      throw new Error("Video generation completed but no URI returned.");
    }

    // Append the API key to the URI for playback authorization
    return `${videoUri}&key=${process.env.API_KEY}`;

  } catch (error) {
    console.error("Video generation failed:", error);
    throw error;
  }
};
