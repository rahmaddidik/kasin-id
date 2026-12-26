import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { generateChatAiReply, isChatAiAvailable } from "@/lib/chatAi";
import { completeChatAiRun, readChatMessageById } from "@/lib/chatLedger";
import {
  finishChatAiRun,
  prepareChatTurn,
  readChatQuota,
} from "@/lib/chatQuota";
import { getDatabase } from "@/lib/db";
import { sendMessageSchema } from "@/schemas/chat.schema";

export const maxDuration = 60;

const encoder = new TextEncoder();

function sseEvent(event: string, data: unknown): Uint8Array {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withChatAccess(
    async (member) => {
      const input = sendMessageSchema.safeParse(
        await request.json().catch(() => null),
      );
      if (!input.success) {
        return chatResponse({ message: "Pesan tidak valid." }, 400);
      }

      const pool = getDatabase();
      const aiAvailable = isChatAiAvailable();
      const turn = await prepareChatTurn(pool, member, id, input.data, {
        aiAvailable,
      });

      if (turn.mode === "message") {
        return chatResponse({ id: turn.messageId });
      }

      const wantsStream =
        request.headers.get("accept")?.includes("text/event-stream") ?? false;

      if (turn.mode === "completed") {
        if (!wantsStream) {
          return chatResponse({ id: turn.messageId });
        }
        const [assistantMessage, quota] = await Promise.all([
          readChatMessageById(
            pool,
            member,
            turn.conversationId,
            turn.assistantMessageId,
          ),
          readChatQuota(pool, member, aiAvailable),
        ]);
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(
              sseEvent("ack", {
                conversationId: turn.conversationId,
                messageId: turn.messageId,
              }),
            );
            controller.enqueue(
              sseEvent("done", {
                message: assistantMessage,
                quota,
                stopped: false,
              }),
            );
            controller.close();
          },
        });
        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "private, no-store, no-transform",
            Connection: "keep-alive",
          },
        });
      }

      const startedAt = Date.now();
      const abortController = new AbortController();
      const onRequestAbort = () => abortController.abort();
      request.signal.addEventListener("abort", onRequestAbort, { once: true });

      const stream = new ReadableStream({
        async start(controller) {
          let closed = false;
          const emit = (event: string, data: unknown) => {
            if (closed || request.signal.aborted) return;
            try {
              controller.enqueue(sseEvent(event, data));
            } catch {
              closed = true;
            }
          };

          emit("ack", {
            conversationId: turn.conversationId,
            messageId: turn.messageId,
          });
          emit("status", { label: "Menyiapkan jawaban..." });

          try {
            const result = await generateChatAiReply({
              contextMessages: turn.contextMessages,
              householdName: turn.household.name,
              roomKind: turn.roomKind,
              role: member.role,
              timezone: turn.household.timezone,
              cutoffDay: turn.household.cutoffDay,
              toolContext: { pool, member },
              activePendingDraft: turn.activePendingDraft,
              abortSignal: abortController.signal,
              onStatus: (label) => emit("status", { label }),
              onDelta: (text) => emit("delta", { text }),
            });

            const stopped = result.stopped || abortController.signal.aborted;
            const replyBody =
              !stopped && !result.text.trim() && result.draftProposal
                ? "Draf transaksi siap ditinjau."
                : result.text;
            const completion = await completeChatAiRun(pool, member, {
              runId: turn.runId,
              conversationId: turn.conversationId,
              sourceMessageId: turn.messageId,
              body: replyBody,
              contextMinSequence: result.contextMinSequence,
              metadata: {
                links: result.links.length ? result.links : undefined,
                quickReplies: result.quickReplies.length
                  ? result.quickReplies
                  : undefined,
                dataFetchedAt: result.dataFetchedAt,
              },
              stopped,
              model: result.model,
              toolCallsCount: result.toolCallsCount,
              modelCallsCount: result.modelCallsCount,
              inputTokens: result.inputTokens,
              outputTokens: result.outputTokens,
              estimatedCostUsd: result.estimatedCostUsd,
              latencyMs: Date.now() - startedAt,
              draftProposal: result.draftProposal,
            });

            const quota = await readChatQuota(pool, member, aiAvailable);
            if (completion.finalStatus === "failed") {
              emit("error", {
                message:
                  completion.errorCode === "PRIVACY_MASKED"
                    ? "Mode privasi aktif. Jawaban AI tidak dapat disimpan."
                    : "Kasin AI belum menghasilkan jawaban. Silakan coba lagi.",
                retryable: completion.errorCode !== "PRIVACY_MASKED",
                quota,
              });
            } else {
              emit("done", {
                message: completion.savedMessage,
                action: completion.savedAction,
                quota,
                stopped: completion.finalStatus === "stopped",
              });
            }
          } catch (error) {
            const code =
              error instanceof Error ? error.name.slice(0, 64) : "AI_ERROR";
            await finishChatAiRun(pool, turn.runId, {
              status: "failed",
              latencyMs: Date.now() - startedAt,
              errorCode: code,
            }).catch(() => undefined);

            const quota = await readChatQuota(pool, member, aiAvailable).catch(
              () => null,
            );
            emit("error", {
              message:
                "Kasin AI belum berhasil memproses pertanyaan. Silakan coba lagi.",
              retryable: true,
              quota,
            });
          } finally {
            request.signal.removeEventListener("abort", onRequestAbort);
            if (!closed) {
              closed = true;
              try {
                controller.close();
              } catch {
                closed = true;
              }
            }
          }
        },
        cancel() {
          abortController.abort();
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "private, no-store, no-transform",
          Connection: "keep-alive",
        },
      });
    },
    [id],
  );
}
