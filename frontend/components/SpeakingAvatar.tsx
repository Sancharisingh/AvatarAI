"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";

type AvatarState = "idle" | "thinking" | "talking";

interface SpeakingAvatarProps {
  intro: string | null;
  experienceText?: string;
  projectsText?: string;
  isThinking?: boolean;
}

export function SpeakingAvatar({ intro, experienceText, projectsText, isThinking = false }: SpeakingAvatarProps) {
  const [speechState, setSpeechState] = useState<AvatarState>("idle");
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [speechTick, setSpeechTick] = useState(0);
  const utteranceId = useRef(0);
  const fallbackTimer = useRef<number | null>(null);
  const fallbackStartTimer = useRef<number | null>(null);
  const heardBoundary = useRef(false);
  const playedIntro = useRef<string | null>(null);
  const state = isThinking ? "thinking" : speechState;

  const clearAnimationTimers = useCallback(() => {
    if (fallbackTimer.current !== null) window.clearInterval(fallbackTimer.current);
    if (fallbackStartTimer.current !== null) window.clearTimeout(fallbackStartTimer.current);
    fallbackTimer.current = null;
    fallbackStartTimer.current = null;
  }, []);

  useEffect(() => {
    setSpeechAvailable("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    return () => {
      clearAnimationTimers();
      window.speechSynthesis?.cancel();
    };
  }, [clearAnimationTimers]);

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel();
    utteranceId.current += 1;
    clearAnimationTimers();
    setSpeechState("idle");
  }, [clearAnimationTimers]);

  const speak = useCallback(async (text: string | null | undefined) => {
    if (!text?.trim() || !("speechSynthesis" in window)) return;
    const synthesizer = window.speechSynthesis;
    const id = utteranceId.current + 1;
    utteranceId.current = id;
    clearAnimationTimers();
    synthesizer.cancel();

    let voices = synthesizer.getVoices();
    if (!voices.length) {
      voices = await new Promise<SpeechSynthesisVoice[]>((resolve) => {
        const finish = () => {
          synthesizer.removeEventListener("voiceschanged", finish);
          resolve(synthesizer.getVoices());
        };
        synthesizer.addEventListener("voiceschanged", finish, { once: true });
        window.setTimeout(finish, 700);
      });
    }
    if (id !== utteranceId.current) return;

    const utterance = new SpeechSynthesisUtterance(text.trim());
    utterance.voice = voices.find((voice) => voice.lang.toLowerCase().startsWith("en")) ?? voices[0] ?? null;
    utterance.rate = 0.98;
    utterance.pitch = 1.04;
    utterance.onstart = () => {
      if (id !== utteranceId.current) return;
      heardBoundary.current = false;
      setSpeechState("talking");
      setSpeechTick((tick) => tick + 1);
      fallbackStartTimer.current = window.setTimeout(() => {
        if (id !== utteranceId.current || heardBoundary.current) return;
        fallbackTimer.current = window.setInterval(() => setSpeechTick((tick) => tick + 1), 280);
      }, 650);
    };
    utterance.onboundary = () => {
      if (id !== utteranceId.current) return;
      heardBoundary.current = true;
      if (fallbackTimer.current !== null) window.clearInterval(fallbackTimer.current);
      fallbackTimer.current = null;
      setSpeechTick((tick) => tick + 1);
    };
    const finish = () => {
      if (id !== utteranceId.current) return;
      clearAnimationTimers();
      setSpeechState("idle");
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    window.setTimeout(() => {
      if (id === utteranceId.current) synthesizer.speak(utterance);
    }, 0);
  }, [clearAnimationTimers]);

  useEffect(() => {
    if (!intro?.trim() || playedIntro.current === intro || !speechAvailable) return;
    playedIntro.current = intro;
    void speak(intro);
  }, [intro, speak, speechAvailable]);

  const status = useMemo(() => state === "thinking" ? "Thinking…" : state === "talking" ? "Speaking…" : "Ready to help", [state]);

  return <aside className="avatar-dock" aria-label="Portfolio guide">
    <div className="avatar-stage" aria-hidden="true">
      <motion.svg viewBox="0 0 240 240" role="img" className="speaking-avatar" animate={{ y: state === "thinking" ? [0, -4, 0] : [0, -6, 0] }} transition={{ duration: state === "thinking" ? 1.1 : 3.4, repeat: Infinity, ease: "easeInOut" }}>
        <motion.circle cx="120" cy="120" r="105" fill="var(--primary, #7768f8)" opacity=".19" animate={state === "thinking" ? { scale: [1, 1.08, 1], opacity: [.18, .32, .18] } : {}} transition={{ duration: 1.2, repeat: Infinity }} />
        <path d="M74 211c6-42 28-61 46-61s40 19 46 61" fill="var(--primary, #7768f8)" />
        <circle cx="120" cy="103" r="57" fill="#f2bd9a" />
        <path d="M65 101c1-43 23-66 58-66 37 0 59 26 57 66-18-15-33-23-58-23-23 0-40 8-57 23Z" fill="#20253d" />
        <motion.g animate={{ scaleY: [1, 1, .08, 1, 1], originY: "100px" }} transition={{ duration: 4.4, repeat: Infinity, repeatDelay: 1.4 }}>
          <ellipse cx="98" cy="105" rx="7" ry="9" fill="#20253d" /><ellipse cx="143" cy="105" rx="7" ry="9" fill="#20253d" />
        </motion.g>
        <motion.path d="M108 132 Q120 140 132 132" fill="none" stroke="#c87668" strokeWidth="4" strokeLinecap="round" animate={state === "talking" ? { d: speechTick % 2 ? "M108 132 Q120 153 132 132" : "M108 132 Q120 143 132 132", strokeWidth: speechTick % 2 ? 5 : 4 } : { d: "M108 132 Q120 140 132 132", strokeWidth: 4 }} transition={{ duration: .16 }} />
        <motion.g style={{ transformOrigin: "180px 181px" }} animate={state === "idle" ? { rotate: [0, 17, -8, 17, 0] } : { rotate: 0 }} transition={{ duration: 1.8, repeat: state === "idle" ? Infinity : 0, repeatDelay: 2.2 }}>
          <path d="M159 168c18 7 34 22 40 43" fill="none" stroke="#f2bd9a" strokeWidth="16" strokeLinecap="round" />
          <circle cx="201" cy="213" r="10" fill="#f2bd9a" />
        </motion.g>
      </motion.svg>
      <span className={`avatar-status ${state}`}>{status}</span>
    </div>
    <div className="avatar-controls">
      <button onClick={() => void speak(intro)} disabled={!intro?.trim()}>{speechState === "talking" ? "Replay intro" : "Play intro"}</button>
      <button onClick={stop} disabled={!speechAvailable || speechState !== "talking"}>Mute / Stop</button>
      {experienceText && <button onClick={() => void speak(experienceText)} disabled={!speechAvailable}>Read experience</button>}
      {projectsText && <button onClick={() => void speak(projectsText)} disabled={!speechAvailable}>Read projects</button>}
    </div>
  </aside>;
}
