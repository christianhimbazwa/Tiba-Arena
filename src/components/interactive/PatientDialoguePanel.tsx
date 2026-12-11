import React, { useRef, useState } from 'react';
import {
  Baby,
  HelpCircle,
  MessageSquare,
  Mic,
  MicOff,
  Pill,
  Scale,
  Send,
  ShieldAlert,
  Thermometer,
  Volume2,
} from 'lucide-react';
import type { ClinicalCase } from '../../types/clinical';
import { soundEngine } from '../../utils/sound';
import { generateOfflinePatientReply } from '../../utils/offlinePatientBrain';
import { PatientMoodFace, TutorialHandPointer } from './VisualVitalsGauge';

interface ChatMessage {
  role: 'user' | 'patient';
  text: string;
  emotion?: string;
}

interface PatientDialoguePanelProps {
  clinicalCase: ClinicalCase;
  revealedClueIds: string[];
  safety: number;
  disabled: boolean;
  showTutorialHint?: boolean;
  onRevealClues: (ids: string[]) => void;
  onEmotionChange?: (emotion: string) => void;
  onQuestionCountChange: (count: number) => void;
  onActionLog: (action: string) => void;
}

function getClueIcon(question: string) {
  const q = question.toLowerCase();
  if (q.includes('poids')) return Scale;
  if (q.includes('enceinte') || q.includes('grossesse') || q.includes('allait')) return Baby;
  if (q.includes('allergie')) return ShieldAlert;
  if (q.includes('médicament') || q.includes('traitement') || q.includes('pris')) return Pill;
  if (q.includes('fièvre') || q.includes('vomis') || q.includes('convuls')) return Thermometer;
  return HelpCircle;
}

function getShortChipLabel(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('poids')) return 'Poids ?';
  if (q.includes('enceinte') || q.includes('grossesse')) return 'Grossesse ?';
  if (q.includes('allergie')) return 'Allergie ?';
  if (q.includes('médicament') || q.includes('traitement') || q.includes('pris')) return 'Traitements ?';
  if (q.includes('vomis') || q.includes('convuls')) return 'Gravité ?';
  if (q.includes('boire')) return 'Boit ?';
  if (q.includes('eau')) return 'Eau ?';
  if (q.includes('sang')) return 'Sang ?';
  if (q.includes('moment')) return 'Horaire ?';
  return question.split(' ').slice(0, 3).join(' ') + ' ?';
}

export const PatientDialoguePanel: React.FC<PatientDialoguePanelProps> = ({
  clinicalCase,
  revealedClueIds,
  safety,
  disabled,
  showTutorialHint = false,
  onRevealClues,
  onEmotionChange,
  onQuestionCountChange,
  onActionLog,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'patient',
      text: clinicalCase.plainte.split('.')[0] + '.',
      emotion: clinicalCase.patient.humeurInitiale || 'inquiet',
    },
  ]);
  const [input, setInput] = useState('');
  const [tone, setTone] = useState<'bienveillant' | 'direct'>('bienveillant');
  const [emotion, setEmotion] = useState<string>(
    clinicalCase.patient.humeurInitiale || 'inquiet',
  );
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const questionCountRef = useRef(0);

  const speakReply = async (text: string, currentEmotion: string) => {
    if (!soundEngine.isEnabled()) return;
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    // Hors ligne : voix locale immédiate via Web Speech API
    if (!isOffline) {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 3500);
        const resp = await fetch('/api/patient-tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            text,
            sexe: clinicalCase.patient.sexe,
            emotion: currentEmotion,
          }),
        });
        window.clearTimeout(timer);
        if (resp.ok) {
          const data = (await resp.json()) as { audioBase64?: string };
          if (data.audioBase64) {
            const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
            await audio.play();
            return;
          }
        }
      } catch {
        // Fallback Web Speech API hors ligne
      }
    }
    soundEngine.speak(text, { pitch: clinicalCase.patient.sexe === 'F' ? 1.08 : 0.95 });
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;
    if (!SpeechRec) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rec: any = new SpeechRec();
      rec.lang = 'fr-FR';
      rec.interimResults = false;
      setListening(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript.trim()) sendMessage(transcript);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const applyReply = (replyText: string, nextEmotion: string, revealed: string[]) => {
    setEmotion(nextEmotion);
    onEmotionChange?.(nextEmotion);
    setMessages((prev) => [...prev, { role: 'patient', text: replyText, emotion: nextEmotion }]);
    if (revealed.length > 0) {
      onRevealClues(revealed);
      soundEngine.playClueRevealed();
    }
    speakReply(replyText, nextEmotion);
  };

  const sendMessage = async (questionText: string, presetClueId?: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading || disabled) return;

    const userMsg: ChatMessage = { role: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    questionCountRef.current += 1;
    onQuestionCountChange(questionCountRef.current);
    onActionLog(`Question : « ${trimmed} »`);

    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    if (isOffline) {
      const local = generateOfflinePatientReply(
        trimmed,
        clinicalCase,
        revealedClueIds,
        presetClueId,
      );
      applyReply(local.reply, local.emotion, local.newlyRevealedIds);
      return;
    }

    setLoading(true);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 4500);
      const resp = await fetch('/api/patient-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          patientContext: {
            prenom: clinicalCase.patient.prenom,
            ageTexte: clinicalCase.patient.ageTexte,
            sexe: clinicalCase.patient.sexe,
            poidsKg: clinicalCase.patient.poidsKg,
            plainte: clinicalCase.plainte,
            pathologie: clinicalCase.pathologie,
            profilCache: clinicalCase.patient.profilCache || '',
            niveauComprehension: clinicalCase.patient.niveauComprehension || 'Simple',
            croyances: clinicalCase.patient.croyances,
            humeurInitiale: clinicalCase.patient.humeurInitiale || 'inquiet',
          },
          hiddenClues: clinicalCase.elementsCaches,
          alreadyRevealedIds: revealedClueIds,
          tone,
        }),
      });
      window.clearTimeout(timer);

      const data = (await resp.json()) as {
        reply?: string;
        emotion?: string;
        newlyRevealedIds?: string[];
        error?: string;
      };

      if (!resp.ok || data.error) {
        const local = generateOfflinePatientReply(
          trimmed,
          clinicalCase,
          revealedClueIds,
          presetClueId,
        );
        applyReply(local.reply, local.emotion, local.newlyRevealedIds);
        return;
      }

      const nextEmotion = data.emotion || emotion;
      const replyText = data.reply || 'Oui, docteur.';
      const revealed = Array.isArray(data.newlyRevealedIds) ? data.newlyRevealedIds : [];
      if (presetClueId && !revealed.includes(presetClueId)) {
        revealed.push(presetClueId);
      }
      applyReply(replyText, nextEmotion, revealed);
    } catch {
      const local = generateOfflinePatientReply(
        trimmed,
        clinicalCase,
        revealedClueIds,
        presetClueId,
      );
      applyReply(local.reply, local.emotion, local.newlyRevealedIds);
    } finally {
      setLoading(false);
    }
  };

  const latestPatientMessage = [...messages].reverse().find((m) => m.role === 'patient');

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* En-tête compact + Visage expressif */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <PatientMoodFace emotion={emotion} safety={safety} />
          <div>
            <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-teal-700" />
              <span>Questionne</span>
            </div>
          </div>
          {showTutorialHint && <TutorialHandPointer stepLabel="Touche une icône" />}
        </div>

        {/* Ton rapide en 2 icônes */}
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5 text-xs">
          {(['bienveillant', 'direct'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTone(t)}
              className={`rounded-md px-2.5 py-1 font-semibold capitalize ${
                tone === t ? 'bg-white text-slate-900' : 'text-slate-600'
              }`}
            >
              {t === 'bienveillant' ? 'Doux' : 'Direct'}
            </button>
          ))}
        </div>
      </div>

      {/* Dernière bulle vocale très courte + historique récent */}
      <div className="p-4 space-y-2.5 bg-[#F8FAFC]">
        {latestPatientMessage && (
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-start justify-between gap-3">
            <p className="text-base font-medium text-slate-900 leading-snug">
              « {latestPatientMessage.text} »
            </p>
            <button
              type="button"
              onClick={() => speakReply(latestPatientMessage.text, emotion)}
              aria-label="Écouter le patient"
              className="shrink-0 min-h-[40px] min-w-[40px] rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 flex items-center justify-center"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>
        )}

        {loading && (
          <div className="text-xs font-medium text-teal-700">Le patient répond...</div>
        )}

        {/* Questions illustrées par icônes (jouable d'une main) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
          {clinicalCase.elementsCaches.map((clue) => {
            const done = revealedClueIds.includes(clue.id);
            const Icon = getClueIcon(clue.question);
            return (
              <button
                key={clue.id}
                type="button"
                disabled={disabled || loading}
                onClick={() => sendMessage(clue.question, clue.id)}
                className={`min-h-[48px] rounded-xl border px-3 py-2 text-left text-xs font-semibold flex items-center gap-2 transition-colors ${
                  done
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-teal-600'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${done ? 'text-teal-700' : 'text-sky-700'}`} />
                <span className="truncate">{getShortChipLabel(clue.question)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Micro + Saisie courte */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-slate-200 p-2.5 flex items-center gap-2 bg-white"
      >
        <button
          type="button"
          disabled={disabled}
          onClick={handleVoiceInput}
          aria-label="Parler"
          className={`min-h-[46px] min-w-[46px] rounded-xl border flex items-center justify-center ${
            listening
              ? 'border-red-500 bg-red-50 text-red-700'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        <input
          type="text"
          value={input}
          disabled={disabled || loading}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Autre question..."
          className="flex-1 min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
        />

        <button
          type="submit"
          disabled={disabled || loading || !input.trim()}
          aria-label="Envoyer"
          className="min-h-[46px] min-w-[46px] rounded-xl bg-teal-700 px-3.5 text-white hover:bg-teal-800 disabled:opacity-45 flex items-center justify-center"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
};
