import React, { useState } from 'react';
import { Delete, Equal } from 'lucide-react';

interface DosageCalculatorProps {
  unite: string;
  onApplyValue: (value: string) => void;
}

export const DosageCalculator: React.FC<DosageCalculatorProps> = ({ unite, onApplyValue }) => {
  const [expression, setExpression] = useState<string>('');
  const [result, setResult] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleAppend = (char: string) => {
    setErrorMsg('');
    setExpression((prev) => {
      if (prev.length >= 24) return prev;
      return prev + char;
    });
  };

  const handleClear = () => {
    setExpression('');
    setResult('');
    setErrorMsg('');
  };

  const handleBackspace = () => {
    setErrorMsg('');
    setExpression((prev) => prev.slice(0, -1));
  };

  const evaluateExpression = (): string | null => {
    if (!expression.trim()) return null;
    try {
      const sanitized = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.');
      if (!/^[0-9+\-*/().\s]+$/.test(sanitized)) {
        setErrorMsg('Expression invalide');
        return null;
      }
      // Évaluation arithmétique sécurisée sur caractères numériques validés
      const fn = new Function(`"use strict"; return (${sanitized});`);
      const value = fn() as unknown;
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        setErrorMsg('Calcul impossible');
        return null;
      }
      const rounded = Math.round(value * 100) / 100;
      const formatted = String(rounded);
      setResult(formatted);
      return formatted;
    } catch {
      setErrorMsg('Vérifiez les opérateurs');
      return null;
    }
  };

  const handleApply = () => {
    const val = result || evaluateExpression();
    if (val) {
      onApplyValue(val);
    }
  };

  const keys = [
    '7', '8', '9', '÷',
    '4', '5', '6', '×',
    '1', '2', '3', '-',
    '0', '.', '(', '+',
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <span className="text-sm font-semibold text-slate-800">Calculatrice clinique</span>
        <span className="text-xs font-mono text-slate-500">Unité cible : {unite}</span>
      </div>

      {/* Écran */}
      <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-right">
        <div className="min-h-[20px] text-xs font-mono text-slate-500 truncate tabular-nums">
          {expression || '0'}
        </div>
        <div className="mt-0.5 min-h-[28px] text-xl font-semibold font-mono text-slate-900 tabular-nums">
          {errorMsg ? (
            <span className="text-sm font-sans text-red-600">{errorMsg}</span>
          ) : result ? (
            `= ${result}`
          ) : (
            <span className="text-slate-300">—</span>
          )}
        </div>
      </div>

      {/* Pavé tactile */}
      <div className="mt-3 grid grid-cols-4 gap-2">
        {keys.map((k) => {
          const isOp = ['÷', '×', '-', '+'].includes(k);
          return (
            <button
              key={k}
              type="button"
              onClick={() => handleAppend(k)}
              className={`min-h-[44px] rounded-lg border text-base font-mono font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                isOp
                  ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
              }`}
            >
              {k}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => handleAppend(')')}
          className="min-h-[44px] rounded-lg border border-slate-200 bg-white text-base font-mono font-medium text-slate-800 hover:bg-slate-100"
        >
          )
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          aria-label="Effacer le dernier caractère"
          className="min-h-[44px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
        >
          <Delete className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="min-h-[44px] rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          C
        </button>
        <button
          type="button"
          onClick={() => evaluateExpression()}
          aria-label="Calculer le résultat"
          className="min-h-[44px] flex items-center justify-center rounded-lg bg-teal-700 text-white hover:bg-teal-800"
        >
          <Equal className="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={handleApply}
        className="mt-3 w-full min-h-[44px] rounded-lg border border-teal-700 bg-white px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 transition-colors"
      >
        Reporter ce résultat dans ma réponse
      </button>
    </div>
  );
};
