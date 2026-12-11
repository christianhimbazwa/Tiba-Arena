import React from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { MEDIA_CATALOG } from '../../utils/mediaRegistry';

interface PrintableGuideViewProps {
  onClose: () => void;
}

export const PrintableGuideView: React.FC<PrintableGuideViewProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-100 p-4 sm:p-8 print:static print:bg-white print:p-0">
      {/* Barre d'actions écran (masquée à l'impression) */}
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour au jeu</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white hover:bg-teal-800"
        >
          <Printer className="h-4 w-4" />
          <span>Imprimer / Enregistrer en PDF (A4)</span>
        </button>
      </div>

      {/* Feuille A4 compacte (1 page) */}
      <article className="mx-auto max-w-[210mm] rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none space-y-3 text-[11px] leading-snug">
        <header className="flex items-center justify-between border-b-2 border-teal-700 pb-2">
          <div>
            <h1 className="font-display text-lg font-extrabold text-teal-900">
              Tiba Arena — Guide Utilisateur (Format A4)
            </h1>
            <p className="text-[10px] font-semibold text-slate-600">
              Simulation clinique &amp; pharmaceutique · Médecine, Pharmacie, Soins infirmiers
            </p>
          </div>
          <div className="flex items-center gap-2">
            <img
              src={MEDIA_CATALOG.characters.player_femme.posterImage}
              alt="Soignante Tiba Arena"
              className="h-11 w-11 rounded-lg object-cover border border-slate-300"
            />
            <img
              src={MEDIA_CATALOG.environments.officine.posterImage}
              alt="Officine"
              className="h-11 w-16 rounded-lg object-cover border border-slate-300"
            />
          </div>
        </header>

        <div className="grid grid-cols-2 gap-3">
          <section className="rounded-lg border border-slate-200 p-2.5 space-y-1">
            <h2 className="font-bold text-teal-900 text-xs">1. Installation &amp; lancement</h2>
            <p>
              Ouvrez Tiba Arena dans Chrome, Edge ou Safari. Sur téléphone, touchez{' '}
              <strong>« Installer l’app »</strong> pour jouer hors connexion sur le terrain.
            </p>
          </section>

          <section className="rounded-lg border border-slate-200 p-2.5 space-y-1">
            <h2 className="font-bold text-teal-900 text-xs">2. Objectif du jeu</h2>
            <p>
              <strong>Survie 2D (4 min) :</strong> ramassez du matériel, diagnostiquez et soignez un
              maximum de patients avant la zone rouge. <strong>Cas cliniques :</strong> réussissez
              avec la jauge de sécurité maximale.
            </p>
          </section>
        </div>

        <section className="rounded-lg border border-slate-200 p-2.5 space-y-1">
          <h2 className="font-bold text-teal-900 text-xs">3. Commandes PC &amp; Téléphone</h2>
          <div className="grid grid-cols-2 gap-3">
            <p>
              <strong>PC :</strong> ZQSD ou flèches (bouger) · Shift (courir) · Souris + Clic / E /
              Espace (soigner) · 1 à 4 ou molette (objet) · H (laver mains) · C (porter) · R
              (ambulance).
            </p>
            <p>
              <strong>Téléphone :</strong> Joystick à gauche (bouger) · Gros bouton à droite
              (soigner/échanger) · Touchez les 4 cases en bas pour changer d’outil.
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 p-2.5 space-y-1.5">
          <h2 className="font-bold text-teal-900 text-xs">
            4. Premier cas pas à pas (Cas 1 — Officine)
          </h2>
          <ol className="list-decimal pl-4 space-y-0.5">
            <li>Touchez une question illustrée ou parlez au patient pour vérifier âge et allergies.</li>
            <li>Glissez la bonne boîte depuis l’étagère sur le comptoir et vérifiez la péremption.</li>
            <li>Réglez la dose avec le curseur, cochez les conseils puis validez votre choix.</li>
          </ol>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <section className="rounded-lg border border-slate-200 p-2.5 space-y-1">
            <h2 className="font-bold text-teal-900 text-xs">5. Conseils pour progresser</h2>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>Lavez-vous toujours les mains (icône goutte / H) avant un soin.</li>
              <li>Vérifiez température et constantes avant de donner un médicament.</li>
              <li>Consultez le <strong>Carnet de révision</strong> après chaque session.</li>
            </ul>
          </section>

          <section className="rounded-lg border border-slate-200 p-2.5 space-y-1">
            <h2 className="font-bold text-teal-900 text-xs">6. Dépannage rapide (FAQ)</h2>
            <ul className="space-y-0.5">
              <li>
                <strong>Ça ne se lance pas :</strong> rechargez la page ou videz le cache.
              </li>
              <li>
                <strong>Pas de son :</strong> activez le bouton haut-parleur en haut à droite.
              </li>
              <li>
                <strong>Jeu lent :</strong> ouvrez <strong>?</strong> puis activez{' '}
                <em>« Images fixes »</em>.
              </li>
            </ul>
          </section>
        </div>

        <section className="rounded-lg border border-teal-200 bg-teal-50/50 p-2.5 space-y-1">
          <h2 className="font-bold text-teal-950 text-xs">
            7. Section Enseignants &amp; Équipe pédagogique
          </h2>
          <p>
            <strong>Ajouter un cas :</strong> dupliquez un modèle dans{' '}
            <code>src/data/cases.json</code>. <strong>Remplacer une vidéo :</strong> déposez un
            WebM vertical (3–6 s, avec autorisation écrite signée de l’acteur volontaire) dans{' '}
            <code>public/media/</code> et mettez à jour <code>src/data/mediaCatalog.json</code>.{' '}
            <strong>Suivi étudiant :</strong> consultez l’onglet <em>Progrès</em>.
          </p>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[10px] text-slate-600">
          <span>
            <strong>À qui s’adresser :</strong> votre enseignant référent ou tuteur de stage.
          </span>
          <span>
            Crédits &amp; droits : scènes pédagogiques fictives · Autorisation écrite requise pour
            toute vidéo réelle.
          </span>
        </footer>
      </article>
    </div>
  );
};
