import { useCallback, useEffect, useRef, useState } from "react";
import {
  AI_AUDIO_MIME_TYPES,
  AI_INLINE_MAX_BYTES,
  AI_MAX_RECORDING_SECONDS,
  AI_RECORDING_BITS_PER_SECOND,
  AI_RECORDING_CHUNK_MS,
  AI_RECORDING_FINAL_CHUNK_RESERVE_BYTES,
  AI_SILENCE_CHECK_INTERVAL_MS,
  AI_SILENCE_RMS_THRESHOLD,
  AI_SILENCE_TIMEOUT_MS,
} from "@/constants/ai";
import { useLiveSpeechRecognition } from "@/hooks/useLiveSpeechRecognition";
import type { AiParseVoiceInput } from "@/schemas/ai.schema";
import { readBlobAsBase64 } from "@/utils/fileBase64";
import {
  type MediaErrorReason,
  pickSupportedAudioMime,
  resolveMediaErrorReason,
} from "@/utils/mediaPermissions";

export type VoiceState =
  | "idle"
  | "starting"
  | "listening"
  | "stopping"
  | "denied";

export interface CapturedVoiceAudio {
  audioBase64?: string;
  audioBlob?: Blob;
  audioMimeType?: AiParseVoiceInput["mimeType"];
}

interface UseVoiceRecorderOptions {
  maxRecordingBytes: number;
  onTranscript: (text: string) => void;
}

export const useVoiceRecorder = ({
  maxRecordingBytes,
  onTranscript,
}: UseVoiceRecorderOptions) => {
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [errorReason, setErrorReason] = useState<MediaErrorReason | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [stoppedAtSizeLimit, setStoppedAtSizeLimit] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audio, setAudio] = useState<CapturedVoiceAudio>({});
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const {
    transcriptStatus,
    start: startTranscript,
    stop: stopTranscript,
  } = useLiveSpeechRecognition(onTranscript);
  const generationRef = useRef(0);
  const startingRef = useRef(false);
  const limitRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const capturedRef = useRef<CapturedVoiceAudio>({});
  const pendingRef = useRef<Promise<CapturedVoiceAudio> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSoundAtRef = useRef<number>(0);

  const stopSilenceWatcher = useCallback(() => {
    if (silenceTimerRef.current) clearInterval(silenceTimerRef.current);
    silenceTimerRef.current = null;
    analyserRef.current = null;
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
    }
    audioContextRef.current = null;
  }, []);

  const stopMedia = useCallback(() => {
    if (limitRef.current) clearTimeout(limitRef.current);
    limitRef.current = null;
    stopSilenceWatcher();
    stopTranscript();
    for (const track of streamRef.current?.getTracks() ?? []) track.stop();
    streamRef.current = null;
  }, [stopSilenceWatcher, stopTranscript]);

  useEffect(
    () => () => {
      generationRef.current++;
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {}
      }
      stopMedia();
    },
    [stopMedia],
  );

  useEffect(() => {
    if (voiceState !== "listening") return;
    const timer = window.setInterval(
      () => setSeconds((previous) => previous + 1),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [voiceState]);

  const stopRecording = useCallback(async (): Promise<CapturedVoiceAudio> => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      setVoiceState("stopping");
      stopTranscript();
      try {
        recorder.stop();
      } catch {
        generationRef.current++;
        stopMedia();
        recorderRef.current = null;
        pendingRef.current = null;
        setCaptureError("Rekaman gagal. Coba lagi.");
        setVoiceState("idle");
        return {};
      }
    }
    return pendingRef.current ?? capturedRef.current;
  }, [stopMedia, stopTranscript]);

  const startSilenceWatcher = useCallback(
    (stream: MediaStream) => {
      const AudioContextCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextCtor) return;
      try {
        const audioContext = new AudioContextCtor();
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        audioContextRef.current = audioContext;
        analyserRef.current = analyser;
        lastSoundAtRef.current = Date.now();
        const buffer = new Uint8Array(analyser.fftSize);
        silenceTimerRef.current = setInterval(() => {
          const currentAnalyser = analyserRef.current;
          if (!currentAnalyser) return;
          currentAnalyser.getByteTimeDomainData(buffer);
          let sumSquares = 0;
          for (const value of buffer) {
            const normalized = (value - 128) / 128;
            sumSquares += normalized * normalized;
          }
          const rms = Math.sqrt(sumSquares / buffer.length);
          if (rms > AI_SILENCE_RMS_THRESHOLD) {
            lastSoundAtRef.current = Date.now();
            return;
          }
          if (Date.now() - lastSoundAtRef.current >= AI_SILENCE_TIMEOUT_MS) {
            void stopRecording();
          }
        }, AI_SILENCE_CHECK_INTERVAL_MS);
      } catch {}
    },
    [stopRecording],
  );

  const startRecording = useCallback(async () => {
    if (startingRef.current || recorderRef.current) return;
    setErrorReason(null);
    setCaptureError(null);
    setStoppedAtSizeLimit(false);
    setAudio({});
    capturedRef.current = {};
    if (
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setErrorReason(
        window.isSecureContext ? "unsupported" : "insecure_context",
      );
      setVoiceState("denied");
      return;
    }
    startingRef.current = true;
    setVoiceState("starting");
    const generation = ++generationRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (generation !== generationRef.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      streamRef.current = stream;
      const supportedMime = pickSupportedAudioMime();
      const recorder = new MediaRecorder(stream, {
        mimeType: supportedMime,
        audioBitsPerSecond: AI_RECORDING_BITS_PER_SECOND,
      });
      const chunks: Blob[] = [];
      const stopAtBytes =
        maxRecordingBytes - AI_RECORDING_FINAL_CHUNK_RESERVE_BYTES;
      let recordedBytes = 0;
      let reachedSizeLimit = false;
      recorderRef.current = recorder;
      pendingRef.current = new Promise<CapturedVoiceAudio>((resolve) => {
        recorder.ondataavailable = (event) => {
          if (generation !== generationRef.current || !event.data.size) return;
          recordedBytes += event.data.size;
          if (recordedBytes <= maxRecordingBytes) chunks.push(event.data);
          if (recordedBytes >= stopAtBytes && recorder.state !== "inactive") {
            reachedSizeLimit = true;
            void stopRecording();
          }
        };
        recorder.onstop = async () => {
          if (generation !== generationRef.current) {
            resolve({});
            return;
          }
          stopMedia();
          let captured: CapturedVoiceAudio = {};
          try {
            if (recordedBytes > maxRecordingBytes) {
              throw new Error("Rekaman melebihi batas ukuran.");
            }
            if (!recordedBytes) throw new Error("Rekaman kosong.");
            const mime = (recorder.mimeType || chunks[0]?.type || "")
              .split(";")[0]
              .toLowerCase();
            const audioMimeType = AI_AUDIO_MIME_TYPES.find(
              (value) => value === mime,
            );
            if (!audioMimeType)
              throw new Error("Format rekaman tidak didukung.");
            const blob = new Blob(chunks, { type: audioMimeType });
            if (blob.size <= AI_INLINE_MAX_BYTES) {
              const { base64 } = await readBlobAsBase64(blob);
              captured = { audioBase64: base64, audioMimeType };
            } else {
              captured = { audioBlob: blob, audioMimeType };
            }
          } catch (error) {
            if (generation === generationRef.current)
              setCaptureError(
                error instanceof Error
                  ? error.message
                  : "Gagal membaca rekaman.",
              );
          }
          if (generation === generationRef.current) {
            capturedRef.current = captured;
            setAudio(captured);
            setStoppedAtSizeLimit(
              reachedSizeLimit && Boolean(captured.audioMimeType),
            );
            recorderRef.current = null;
            pendingRef.current = null;
            setVoiceState("idle");
          }
          resolve(captured);
        };
        recorder.onerror = () => {
          if (generation === generationRef.current) {
            generationRef.current++;
            stopMedia();
            recorderRef.current = null;
            pendingRef.current = null;
            setCaptureError("Rekaman gagal. Coba lagi.");
            setVoiceState("idle");
          }
          resolve({});
        };
      });
      recorder.start(AI_RECORDING_CHUNK_MS);
      setSeconds(0);
      setVoiceState("listening");
      limitRef.current = setTimeout(
        () => void stopRecording(),
        AI_MAX_RECORDING_SECONDS * 1000,
      );

      startTranscript();
      startSilenceWatcher(stream);
    } catch (error) {
      if (generation === generationRef.current) {
        stopMedia();
        recorderRef.current = null;
        pendingRef.current = null;
        setErrorReason(resolveMediaErrorReason(error));
        setVoiceState("denied");
      }
    } finally {
      startingRef.current = false;
    }
  }, [
    maxRecordingBytes,
    startSilenceWatcher,
    startTranscript,
    stopMedia,
    stopRecording,
  ]);

  return {
    voiceState,
    transcriptStatus,
    errorReason,
    captureError,
    stoppedAtSizeLimit,
    seconds,
    ...audio,
    startRecording,
    stopRecording,
  };
};
