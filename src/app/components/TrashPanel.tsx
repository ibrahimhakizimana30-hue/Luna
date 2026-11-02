import { useCallback, useEffect, useState } from 'react';
import { MessageCircle, Phone, RotateCcw, Trash2, X } from 'lucide-react';
import { emptyTrash, listTrash, purgeTrash, restoreTrash, type TrashItem } from '../backend';

function plural(n: number, word: string): string {
  return `${n} ${word}${n > 1 ? 's' : ''}`;
}

function title(item: TrashItem): string {
  const who = item.contact ?? 'plusieurs contacts';
  switch (item.kind) {
    case 'conversation':
      return `Conversation avec ${who}`;
    case 'message':
      return `${plural(item.item_count, 'message')} · ${who}`;
    case 'call':
      return `${plural(item.item_count, 'appel')} · ${who}`;
    case 'calls':
      return 'Historique des appels';
  }
}

function details(item: TrashItem): string {
  const deleted = new Date(item.deleted_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  const daysLeft = Math.max(0, Math.ceil((Date.parse(item.expires_at) - Date.now()) / 86_400_000));
  const count = item.kind === 'conversation' ? `${plural(item.item_count, 'message')} · ` : item.kind === 'calls' ? `${plural(item.item_count, 'appel')} · ` : '';
  return `${count}Supprimé le ${deleted} · effacé ${daysLeft <= 1 ? 'demain' : `dans ${daysLeft} jours`}`;
}

// Corbeille : les messages et appels supprimés restent 30 jours, puis sont effacés
export function TrashPanel({ onClose, onChanged }: { onClose: () => void; onChanged: () => void }) {
  const [items, setItems] = useState<TrashItem[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await listTrash());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible');
      setItems([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (key: string, action: () => Promise<unknown>) => {
    setBusy(key);
    setError('');
    try {
      await action();
      await load();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action impossible');
    } finally {
      setBusy(null);
    }
  };

  const purge = (item: TrashItem) => {
    if (!confirm(`Supprimer définitivement « ${title(item)} » ?\n\nVous ne pourrez plus le restaurer.`)) return;
    void run(item.id, () => purgeTrash(item.id));
  };

  const emptyAll = () => {
    if (!confirm('Vider la corbeille ?\n\nTout son contenu sera supprimé définitivement.')) return;
    void run('all', emptyTrash);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center md:p-4" onClick={onClose}>
      <div
        className="bg-white w-full md:max-w-md rounded-t-2xl md:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Corbeille"
      >
        <div className="flex items-center gap-3 p-4 border-b border-purple-100">
          <Trash2 className="w-6 h-6 text-purple-600" />
          <h2 className="flex-1 text-lg font-bold text-purple-900">Corbeille</h2>
          <button onClick={onClose} aria-label="Fermer" className="p-2 rounded-full hover:bg-purple-50 text-purple-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto">
          <p className="text-sm text-gray-600">
            Les messages et appels supprimés restent ici 30 jours. Ensuite, ils sont effacés définitivement.
          </p>

          {error && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">{error}</div>}
          {items === null && <p className="text-sm text-gray-500">Chargement…</p>}
          {items?.length === 0 && !error && (
            <div className="text-center py-8 text-gray-500">
              <Trash2 className="w-10 h-10 mx-auto mb-2 text-purple-300" />
              <p>La corbeille est vide.</p>
            </div>
          )}

          {items?.map((item) => {
            const Icon = item.kind === 'call' || item.kind === 'calls' ? Phone : MessageCircle;
            return (
              <div key={item.id} className="border border-purple-200 rounded-xl p-3 space-y-2">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-full bg-purple-100 text-purple-700 flex-shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 break-words">{title(item)}</p>
                    {item.preview && <p className="text-sm text-gray-600 truncate">{item.preview}</p>}
                    <p className="text-xs text-gray-500">{details(item)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => void run(item.id, () => restoreTrash(item.id))}
                    disabled={busy !== null}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-purple-600 text-white text-sm font-semibold disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" /> Restaurer
                  </button>
                  <button
                    onClick={() => purge(item)}
                    disabled={busy !== null}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg border-2 border-red-200 text-red-700 text-sm font-semibold disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" /> Supprimer
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {!!items?.length && (
          <div className="p-4 border-t border-purple-100 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              onClick={emptyAll}
              disabled={busy !== null}
              className="w-full py-3 rounded-lg border-2 border-red-200 text-red-700 font-semibold disabled:opacity-50"
            >
              {busy === 'all' ? 'Patientez…' : 'Vider la corbeille'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
