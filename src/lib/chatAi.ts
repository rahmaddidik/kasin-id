import type { Content, FunctionCall, Part } from "@google/genai";
import { CHAT_LIMITS } from "@/constants/chat";
import type { ChatDraftProposal } from "@/lib/chatActionHelpers";
import type { ChatContextMessage } from "@/lib/chatLedger";
import { buildChatSystemPrompt } from "@/lib/chatPrompt";
import {
  CHAT_TOOL_DECLARATIONS,
  CHAT_TOOL_STATUS_LABELS,
  type ChatToolContext,
  executeChatTool,
} from "@/lib/chatTools";
import { getGeminiClient } from "@/lib/geminiExtraction";
import type {
  ChatAction,
  ChatMessageLink,
  ChatQuickReply,
} from "@/schemas/chat.schema";

const DEFAULT_FALLBACK_MODEL = "gemini-3.8-flash";

export interface ChatAiStreamChunk {
  text?: string;
  parts?: Part[];
  functionCalls?: FunctionCall[];
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
}

export type ChatAiStreamProvider = (params: {
  model: string;
  systemInstruction: string;
  contents: Content[];
  tools: typeof CHAT_TOOL_DECLARATIONS | undefined;
  maxOutputTokens: number;
  abortSignal?: AbortSignal;
}) => AsyncIterable<ChatAiStreamChunk>;

export interface GenerateChatAiParams {
  contextMessages: ChatContextMessage[];
  householdName: string;
  roomKind: "family" | "private";
  role: "owner" | "member";
  timezone: string;
  cutoffDay: number;
  toolContext: ChatToolContext;
  activePendingDraft?: ChatAction | null;
  abortSignal?: AbortSignal;
  onStatus?: (label: string) => void;
  onDelta?: (text: string) => void;
  streamProvider?: ChatAiStreamProvider;
}

export interface GenerateChatAiResult {
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  modelCallsCount: number;
  toolCallsCount: number;
  links: ChatMessageLink[];
  quickReplies: ChatQuickReply[];
  draftProposal: ChatDraftProposal | null;
  dataFetchedAt?: string;
  contextMinSequence: number;
  stopped: boolean;
}

export function isChatAiAvailable() {
  return Boolean(getGeminiClient());
}

export function selectBoundedContextMessages(
  messages: ChatContextMessage[],
  maxMessages: number = CHAT_LIMITS.maxContextMessages,
  maxTokensApprox: number = CHAT_LIMITS.maxContextTokensApprox,
): { messages: ChatContextMessage[]; contextMinSequence: number } {
  const recent = messages.slice(-maxMessages);
  let totalChars = 0;
  const kept: ChatContextMessage[] = [];
  for (let i = recent.length - 1; i >= 0; i -= 1) {
    const msg = recent[i];
    const approxTokens = Math.ceil(msg.body.length / 3);
    if (kept.length > 0 && totalChars + approxTokens > maxTokensApprox) {
      break;
    }
    kept.unshift(msg);
    totalChars += approxTokens;
  }
  return {
    messages: kept,
    contextMinSequence: kept.length > 0 ? kept[0].sequence : 0,
  };
}

function toGeminiContents(
  messages: ChatContextMessage[],
  roomKind: "family" | "private",
): Content[] {
  return messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [
      {
        text:
          msg.role === "user" && roomKind === "family"
            ? `${msg.author}: ${msg.body}`
            : msg.body,
      },
    ],
  }));
}

function defaultStreamProvider(): ChatAiStreamProvider {
  const gemini = getGeminiClient();
  if (!gemini) {
    throw new Error("Gemini client is not configured");
  }
  return async function* ({
    model,
    systemInstruction,
    contents,
    tools,
    maxOutputTokens,
    abortSignal,
  }) {
    const stream = await gemini.client.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction,
        tools: tools ? [{ functionDeclarations: tools }] : undefined,
        maxOutputTokens,
        abortSignal,
      },
    });
    for await (const chunk of stream) {
      yield {
        text: chunk.text,
        parts: chunk.candidates?.[0]?.content?.parts,
        functionCalls: chunk.functionCalls,
        usageMetadata: chunk.usageMetadata,
      };
    }
  };
}

function estimateCostUsd(inputTokens: number, outputTokens: number): number {
  return Number(
    ((inputTokens * 0.1 + outputTokens * 0.4) / 1_000_000).toFixed(6),
  );
}

export async function generateChatAiReply(
  params: GenerateChatAiParams,
): Promise<GenerateChatAiResult> {
  const now = params.toolContext.now ?? new Date();
  const bounded = selectBoundedContextMessages(params.contextMessages);
  const systemInstruction = buildChatSystemPrompt({
    householdName: params.householdName,
    roomKind: params.roomKind,
    role: params.role,
    timezone: params.timezone,
    cutoffDay: params.cutoffDay,
    now,
    activePendingDraft: params.activePendingDraft,
  });

  const geminiConfig = getGeminiClient();
  const primaryModel = geminiConfig?.model ?? "gemini-3.5-flash-lite";
  const fallbackModel =
    process.env.GEMINI_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_MODEL;
  const models = params.streamProvider
    ? [primaryModel]
    : [...new Set([primaryModel, fallbackModel])];

  const streamProvider = params.streamProvider ?? defaultStreamProvider();

  let modelUsed = models[0];
  let modelCallsCount = 0;
  let toolCallsCount = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let fullText = "";
  let dataFetchedAt: string | undefined;
  let draftProposal: ChatDraftProposal | null = null;
  let quickReplies: ChatQuickReply[] = [];
  const linksMap = new Map<string, ChatMessageLink>();

  for (let attempt = 0; attempt < models.length; attempt += 1) {
    const model = models[attempt];
    modelUsed = model;
    const contents: Content[] = toGeminiContents(
      bounded.messages,
      params.roomKind,
    );
    try {
      while (modelCallsCount < CHAT_LIMITS.maxModelCalls) {
        if (params.abortSignal?.aborted) {
          return {
            text: fullText,
            model: modelUsed,
            inputTokens,
            outputTokens,
            estimatedCostUsd: estimateCostUsd(inputTokens, outputTokens),
            modelCallsCount,
            toolCallsCount,
            links: [...linksMap.values()].slice(0, 4),
            quickReplies: [],
            draftProposal: null,
            dataFetchedAt,
            contextMinSequence: bounded.contextMinSequence,
            stopped: true,
          };
        }

        const allowTools =
          modelCallsCount < CHAT_LIMITS.maxModelCalls - 1 &&
          toolCallsCount < CHAT_LIMITS.maxToolCalls;
        modelCallsCount += 1;

        const rawParts: Part[] = [];
        const functionCalls: FunctionCall[] = [];
        let roundText = "";
        let roundPromptTokens = 0;
        let roundOutputTokens = 0;

        for await (const chunk of streamProvider({
          model,
          systemInstruction,
          contents,
          tools: allowTools ? CHAT_TOOL_DECLARATIONS : undefined,
          maxOutputTokens: CHAT_LIMITS.maxOutputTokens,
          abortSignal: params.abortSignal,
        })) {
          if (chunk.usageMetadata?.promptTokenCount) {
            roundPromptTokens = chunk.usageMetadata.promptTokenCount;
          }
          if (chunk.usageMetadata?.candidatesTokenCount) {
            roundOutputTokens = chunk.usageMetadata.candidatesTokenCount;
          }
          if (chunk.parts?.length) {
            for (const part of chunk.parts) {
              if (
                part.text === "" &&
                !part.functionCall &&
                !part.thought &&
                !part.thoughtSignature
              ) {
                continue;
              }
              rawParts.push(part);
            }
          }
          if (chunk.text) {
            roundText += chunk.text;
            fullText += chunk.text;
            params.onDelta?.(chunk.text);
          }
          if (chunk.functionCalls?.length) {
            for (const fc of chunk.functionCalls) {
              functionCalls.push(fc);
            }
          }
        }

        inputTokens +=
          roundPromptTokens ||
          Math.ceil((systemInstruction.length + fullText.length) / 4);
        outputTokens += roundOutputTokens || Math.ceil(roundText.length / 4);

        if (!functionCalls.length || !allowTools) {
          break;
        }

        const modelParts: Part[] =
          rawParts.length > 0
            ? rawParts
            : [
                ...(roundText ? [{ text: roundText }] : []),
                ...functionCalls.map((fc) => ({ functionCall: fc })),
              ];
        contents.push({ role: "model", parts: modelParts });

        const responseParts: Part[] = [];
        for (const fc of functionCalls) {
          if (params.abortSignal?.aborted) break;
          if (toolCallsCount >= CHAT_LIMITS.maxToolCalls) {
            responseParts.push({
              functionResponse: {
                ...(fc.id ? { id: fc.id } : {}),
                name: fc.name ?? "unknown",
                response: {
                  error:
                    "Batas pemanggilan data per pertanyaan tercapai. Jawab menggunakan data yang sudah diperoleh.",
                },
              },
            });
            continue;
          }
          const fnName = fc.name ?? "";
          toolCallsCount += 1;
          params.onStatus?.(
            CHAT_TOOL_STATUS_LABELS[fnName] ?? "Memeriksa data buku kas",
          );
          try {
            const toolResult = await executeChatTool(
              fnName,
              fc.args ?? {},
              params.toolContext,
            );
            if (toolResult.link) {
              linksMap.set(toolResult.link.href, toolResult.link);
            }
            if (toolResult.dataFetchedAt) {
              dataFetchedAt = toolResult.dataFetchedAt;
            }
            if (toolResult.draftProposal) {
              draftProposal = toolResult.draftProposal;
              quickReplies = [];
            } else if (toolResult.quickReplies?.length) {
              quickReplies = toolResult.quickReplies;
            }
            responseParts.push({
              functionResponse: {
                ...(fc.id ? { id: fc.id } : {}),
                name: fnName,
                response: { result: toolResult.data },
              },
            });
          } catch (error) {
            responseParts.push({
              functionResponse: {
                ...(fc.id ? { id: fc.id } : {}),
                name: fnName,
                response: {
                  error:
                    error instanceof Error
                      ? error.message
                      : "Data belum dapat dibaca.",
                },
              },
            });
          }
        }

        contents.push({ role: "user", parts: responseParts });
      }

      return {
        text: fullText.trim(),
        model: modelUsed,
        inputTokens,
        outputTokens,
        estimatedCostUsd: estimateCostUsd(inputTokens, outputTokens),
        modelCallsCount,
        toolCallsCount,
        links: [...linksMap.values()].slice(0, 4),
        quickReplies,
        draftProposal: params.abortSignal?.aborted ? null : draftProposal,
        dataFetchedAt,
        contextMinSequence: bounded.contextMinSequence,
        stopped: Boolean(params.abortSignal?.aborted),
      };
    } catch (error) {
      if (params.abortSignal?.aborted) {
        return {
          text: fullText.trim(),
          model: modelUsed,
          inputTokens,
          outputTokens,
          estimatedCostUsd: estimateCostUsd(inputTokens, outputTokens),
          modelCallsCount,
          toolCallsCount,
          links: [...linksMap.values()].slice(0, 4),
          quickReplies: [],
          draftProposal: null,
          dataFetchedAt,
          contextMinSequence: bounded.contextMinSequence,
          stopped: true,
        };
      }
      if (fullText.length === 0 && attempt < models.length - 1) {
        modelCallsCount = 0;
        toolCallsCount = 0;
        continue;
      }
      throw error;
    }
  }

  throw new Error("Kasin AI belum berhasil memproses pertanyaan.");
}
