import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  Image as ImageIcon,
  Move,
  PackageOpen,
  Play,
  Printer,
  ShieldCheck,
  Stethoscope,
  Volume2,
  X,
} from 'lucide-react';
import { MEDIA_CATALOG } from '../../utils/mediaRegistry';
import { PhotorealisticActorClip } from '../media/PhotorealisticActorClip';

interface InteractiveGuideModalProps {
  isOpen: boolean;
  helpMode: boolean;
  lowPowerStillMode: boolean;
  onClose: () => void;
  onToggleHelpMode: () => void;
  onToggleLowPowerStillMode: () => void;
  onReplayTutorial: () => void;
  onOpenPrintableGuide: () => void;
}

interface GuidePage {
  id: string;
  title: string;
  sentence: string;
  actionKey: string;
  characterKey?: string;
  icon: React.FC<{ className?: string }>;
}

const GUIDE_PAGES: GuidePage[] = [
  {
    id: 'move',
    title: '1. Se déplacer',
    sentence: 'Avance avec ZQSD, flèches ou joystick à gauche.',
    actionKey: 'walk',
    characterKey: 'player_femme',
    icon: Move,
  },
  {
    id: 'pickup',
    title: '2. Ramasser et choisir un objet',
    sentence: "Passe sur l'objet, choisis la case 1 à 4.",
    actionKey: 'crouch',
    icon: PackageOpen,
  },
  {
    id: 'care',
    title: '3. Soigner un patient',
    sentence: 'Approche-toi, examine le patient, donne le bon soin.',
    actionKey: 'pill',
    characterKey: 'player_homme',
    icon: Stethoscope,
  },
  {
    id: 'gauges',
    title: '4. Comprendre les jauges',
    sentence: 'La barre verte protège ta vie et ta sécurité.',
    actionKey: 'vitals',
    icon: HeartPulse,
  },
  {
    id: 'zone',
    title: '5. La zone qui rétrécit',
    sentence: 'Reste dans le cercle sûr, fuis la brume rouge.',
    actionKey: 'ambulance',
    icon: AlertTriangle,
  },
  {
    id: 'score',
    title: '6. Le score et les badges',
    sentence: 'Gagne des points, débloque tes badges et vise Top 1.',
    actionKey: 'healed_smile',
    characterKey: 'patient_femme_enceinte',
    icon: Award,
  },
  {
    id: 'notebook',
    title: '7. Le carnet de révision',
    sentence: 'Révise les erreurs passées dans ton carnet dédié.',
    actionKey: 'ors_drink',
    characterKey: 'patient_enfant_mere',
    icon: BookOpen,
  },
  {
    id: 'settings',
    title: '8. Régler le son et la langue',
    sentence: 'Active voix, sons et mode images fixes en haut.',
    actionKey: 'handwash',
    characterKey: 'tutor',
    icon: Volume2,
  },
];

export const InteractiveGuideModal: React.FC<InteractiveGuideModalProps> = ({
  isOpen,
  helpMode,
  lowPowerStillMode,
  onClose,
  onToggleHelpMode,
  onToggleLowPowerStillMode,
  onReplayTutorial,
  onOpenPrintableGuide,
}) => {
  const [tab, setTab] = useState<'guide' | 'credits' | 'teachers'>('guide');
  const [pageIdx, setPageIdx] = useState<number>(0);

  if (!isOpen) return null;

  const page = GUIDE_PAGES[pageIdx];
  const PageIcon = page.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Guide visuel Tiba Arena"
    >
      <div className="w-full max-w-2xl rounded-2xl border-2 border-slate-900 bg-white overflow-hidden shadow-xl my-auto">
        {/* En-tête */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2 font-display font-bold text-slate-900">
            <HelpCircle className="h-5 w-5 text-teal-700" />
            <span>Guide visuel</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le guide"
            className="h-9 w-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Onglets */}
        <div className="flex border-b border-slate-200 bg-white px-4 sm:px-6 gap-2 pt-2">
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`px-3 py-2 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              tab === 'guide'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Guide (8 pages)
          </button>
          <button
            type="button"
            onClick={() => setTab('credits')}
            className={`px-3 py-2 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              tab === 'credits'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Crédits & Éthique
          </button>
          <button
            type="button"
            onClick={() => setTab('teachers')}
            className={`px-3 py-2 text-xs sm:text-sm font-bold border-b-2 transition-colors ${
              tab === 'teachers'
                ? 'border-teal-700 text-teal-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Enseignants
          </button>
        </div>

        {/* Contenu */}
        <div className="p-4 sm:p-6 space-y-4">
          {tab === 'guide' && (
            <>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm sm:text-base">
                  <PageIcon className="h-5 w-5 text-teal-700 shrink-0" />
                  <span>{page.title}</span>
                </div>
                <span className="font-mono tabular-nums">
                  {pageIdx + 1} / {GUIDE_PAGES.length}
                </span>
              </div>

              <PhotorealisticActorClip
                actionKey={page.actionKey}
                characterKey={page.characterKey}
                stillOnly={lowPowerStillMode}
                captionOverride={page.sentence}
                className="h-52 sm:h-64"
              />

              <p className="text-center text-sm sm:text-base font-bold text-slate-900">
                {page.sentence}
              </p>

              {/* Pagination 8 pages */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
                  disabled={pageIdx === 0}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-xs sm:text-sm font-bold text-slate-800 disabled:opacity-40 flex items-center gap-1.5"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Précédent</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {GUIDE_PAGES.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPageIdx(idx)}
                      aria-label={p.title}
                      className={`h-2.5 rounded-full transition-all ${
                        idx === pageIdx ? 'w-6 bg-teal-700' : 'w-2.5 bg-slate-300'
                      }`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setPageIdx((i) => Math.min(GUIDE_PAGES.length - 1, i + 1))}
                  disabled={pageIdx === GUIDE_PAGES.length - 1}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-4 text-xs sm:text-sm font-bold text-white disabled:opacity-40 flex items-center gap-1.5"
                >
                  <span>Suivant</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Actions rapides du guide */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplayTutorial();
                  }}
                  className="min-h-[44px] rounded-xl border-2 border-slate-900 bg-amber-400 px-3.5 text-xs sm:text-sm font-extrabold text-slate-900 hover:bg-amber-300 flex items-center justify-center gap-2"
                >
                  <Play className="h-4 w-4 fill-slate-900" />
                  <span>Revoir le tutoriel (60 s)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPrintableGuide();
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-50 flex items-center justify-center gap-2"
                >
                  <Printer className="h-4 w-4 text-teal-700" />
                  <span>Guide imprimable A4 (PDF)</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleHelpMode}
                  className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-bold flex items-center justify-center gap-2 ${
                    helpMode
                      ? 'border-amber-500 bg-amber-50 text-amber-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <Eye className="h-4 w-4" />
                  <span>Mode Aide : {helpMode ? 'Activé' : 'Désactivé'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleLowPowerStillMode}
                  className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-bold flex items-center justify-center gap-2 ${
                    lowPowerStillMode
                      ? 'border-teal-600 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>Images fixes : {lowPowerStillMode ? 'Activé' : 'Auto'}</span>
                </button>
              </div>
            </>
          )}

          {tab === 'credits' && (
            <div className="space-y-3 text-sm text-slate-700">
              <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-teal-950">
                  <ShieldCheck className="h-4 w-4 text-teal-700" />
                  <span>Éthique, consentement et droits à l’image</span>
                </div>
                <p className="text-xs leading-relaxed text-teal-900">
                  {MEDIA_CATALOG.metadata.ethicsAndConsent.consentRequired}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <p className="font-bold text-slate-900 text-xs">Représentation et confidentialité</p>
                <p className="text-xs leading-relaxed text-slate-700">
                  {MEDIA_CATALOG.metadata.ethicsAndConsent.editorialNote}
                </p>
                <p className="text-xs text-slate-600">
                  Représentation respectueuse et variée : femmes et hommes soignants, enfants,
                  femmes enceintes, personnes âgées, étudiants et commerçants.
                </p>
              </div>
            </div>
          )}

          {tab === 'teachers' && (
            <div className="space-y-3 text-xs leading-relaxed text-slate-700">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <GraduationCap className="h-4 w-4 text-teal-700" />
                <span>Section Enseignants</span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                <p className="font-bold text-slate-900">1. Ajouter un cas clinique</p>
                <p>
                  Éditez le fichier <code>src/data/cases.json</code> en dupliquant un bloc de cas
                  (mode, patient, constantes, indices, choix et explication OMS).
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                <p className="font-bold text-slate-900">2. Remplacer une vidéo d’acteur volontaire</p>
                <p>
                  Déposez votre clip vertical WebM (3 à 6 s, fond neutre, autorisation écrite signée)
                  dans <code>public/media/</code> puis mettez à jour le chemin dans{' '}
                  <code>src/data/mediaCatalog.json</code> sans modifier le code.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                <p className="font-bold text-slate-900">3. Suivre les résultats d’un étudiant</p>
                <p>
                  Ouvrez l’onglet <strong>Progrès</strong> pour consulter le niveau, le score moyen
                  sur 4 compétences, les erreurs fréquentes et le mode Enseignant.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
