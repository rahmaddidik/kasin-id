import { useCallback, useEffect, useRef, useState } from "react";

type TranscriptStatus = "idle" | "listening" | "unavailable";

interface SpeechRecognitionResultLike {
  readonly length: number;
  readonly isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export const useLiveSpeechRecognition = (
  onTranscript: (text: string) => void,
) => {
  const [transcriptStatus, setTranscriptStatus] =
    useState<TranscriptStatus>("idle");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const restartRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(false);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const stop = useCallback(() => {
    activeRef.current = false;
    if (restartRef.current) clearTimeout(restartRef.current);
    restartRef.current = null;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.stop();
      } catch {}
    }
    setTranscriptStatus((status) =>
      status === "unavailable" ? status : "idle",
    );
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(() => {
    stop();
    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechCtor =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setTranscriptStatus("unavailable");
      return;
    }

    activeRef.current = true;
    let completedText = "";
    let emptySessions = 0;

    const connect = () => {
      if (!activeRef.current) return;
      let recognition: SpeechRecognitionLike;
      try {
        recognition = new SpeechCtor();
      } catch {
        activeRef.current = false;
        setTranscriptStatus("unavailable");
        return;
      }
      let sessionFinalText = "";
      recognition.lang = "id-ID";
      recognition.interimResults = true;
      recognition.continuous = true;
      recognitionRef.current = recognition;

      recognition.onresult = (event) => {
        if (!activeRef.current || recognitionRef.current !== recognition)
          return;
        let interimText = "";
        for (
          let index = event.resultIndex;
          index < event.results.length;
          index++
        ) {
          const result = event.results[index];
          const text = result[0].transcript;
          if (result.isFinal) {
            sessionFinalText = [sessionFinalText, text]
              .filter(Boolean)
              .join(" ")
              .trim();
          } else {
            interimText = [interimText, text].filter(Boolean).join(" ").trim();
          }
        }
        const transcript = [completedText, sessionFinalText, interimText]
          .filter(Boolean)
          .join(" ");
        if (transcript) onTranscriptRef.current(transcript);
      };

      recognition.onerror = (event) => {
        if (!activeRef.current || recognitionRef.current !== recognition)
          return;
        if (event.error === "no-speech") return;
        activeRef.current = false;
        setTranscriptStatus("unavailable");
        try {
          recognition.stop();
        } catch {}
      };

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        if (!activeRef.current) return;
        if (sessionFinalText) {
          completedText = [completedText, sessionFinalText]
            .filter(Boolean)
            .join(" ");
          emptySessions = 0;
        } else {
          emptySessions++;
        }
        if (emptySessions >= 3) {
          activeRef.current = false;
          setTranscriptStatus("unavailable");
          return;
        }
        restartRef.current = setTimeout(connect, 200);
      };

      try {
        setTranscriptStatus("listening");
        recognition.start();
      } catch {
        recognitionRef.current = null;
        activeRef.current = false;
        setTranscriptStatus("unavailable");
      }
    };

    connect();
  }, [stop]);

  return { transcriptStatus, start, stop };
};
