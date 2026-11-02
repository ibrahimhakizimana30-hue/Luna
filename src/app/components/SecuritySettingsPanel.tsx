import { Lock, ShieldCheck, X } from 'lucide-react';
import { AUTO_LOCK_OPTIONS } from '../security/autoLock';

// Réglages du verrouillage : verrouiller tout de suite et choisir le délai automatique
export function SecuritySettingsPanel({
  delayMs,
  onChangeDelay,
  onLockNow,
  onClose,
}: {
  delayMs: number;
  onChangeDelay: (ms: number) => void;
  onLockNow: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center md:p-4" onClick={onClose}>
      <div
        className="bg-white w-full md:max-w-md rounded-t-2xl md:rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Verrouillage"
      >
        <div className="flex items-center gap-3 p-4 border-b border-purple-100">
          <ShieldCheck className="w-6 h-6 text-purple-600" />
          <h2 className="flex-1 text-lg font-bold text-purple-900">Verrouillage</h2>
          <button onClick={onClose} aria-label="Fermer" className="p-2 rounded-full hover:bg-purple-50 text-purple-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <button
            onClick={onLockNow}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold bg-purple-600 text-white"
          >
            <Lock className="w-5 h-5" />
            Verrouiller maintenant
          </button>

          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Verrouiller Luna automatiquement :</p>
            <div className="divide-y divide-purple-100 border border-purple-200 rounded-xl">
              {AUTO_LOCK_OPTIONS.map((option) => (
                <label key={option.ms} className="flex items-center gap-3 p-3 cursor-pointer">
                  <span className="flex-1 font-semibold text-gray-900">{option.label}</span>
                  <input
                    type="radio"
                    name="autolock"
                    checked={delayMs === option.ms}
                    onChange={() => onChangeDelay(option.ms)}
                    className="w-5 h-5 accent-purple-600"
                  />
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Le délai compte quand vous quittez Luna et quand Luna reste ouvert sans être touché
              (1 minute au minimum dans ce cas). Pendant un appel, Luna ne se verrouille pas tout seul.
              Pour déverrouiller : votre code PIN ou votre empreinte.
            </p>
          </div>

          <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 text-sm text-gray-700">
            <p className="font-semibold text-purple-900 mb-1">Protégez aussi votre téléphone</p>
            <p>
              Dans les Paramètres du téléphone, cherchez « Verrouillage de l'écran » (loupe en haut) et
              choisissez un code PIN à 6 chiffres. Activez aussi « Localiser mon appareil ».
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
