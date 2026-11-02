import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Ban, MessageCircle, Phone, Plus, Send, Trash2, Video } from 'lucide-react';
import { useCalls } from '../calls/CallProvider';
import { TrashPanel } from './TrashPanel';
import {
  deleteMessageForAll,
  getConversation,
  listConversations,
  onMessagesChanged,
  sendMessage,
  trashConversation,
  trashMessages,
  type ChatMessage,
  type Conversation,
} from '../backend';

function formatTime(iso: string): string {
  const date = new Date(iso);
  const today = new Date().toDateString() === date.toDateString();
  return today
    ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

// Discussion avec un contact
function Chat({ contact, onBack }: { contact: string; onBack: () => void }) {
  const calls = useCalls();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<ChatMessage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      setMessages(await getConversation(contact));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible');
      setMessages([]);
    }
  }, [contact]);

  useEffect(() => {
    void load();
    const stop = onMessagesChanged(() => void load());
    // Filet de sécurité si la connexion en direct est coupée
    const timer = setInterval(() => void load(), 20000);
    return () => {
      stop();
      clearInterval(timer);
    };
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    try {
      await sendMessage(contact, body);
      setText('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Envoi impossible');
    } finally {
      setSending(false);
    }
  };

  // Suppression d'un message : pour moi (corbeille) ou pour tous (définitif)
  const removeMessage = async (forAll: boolean) => {
    if (!selected || deleting) return;
    if (
      forAll &&
      !confirm(
        `Supprimer ce message pour vous et pour ${contact} ?\n\n` +
          'Le texte sera effacé définitivement, sans passer par la corbeille. ' +
          'Une notification déjà reçue peut encore en montrer le début.',
      )
    ) {
      return;
    }
    setDeleting(true);
    setError('');
    try {
      await (forAll ? deleteMessageForAll(selected.id) : trashMessages([selected.id]));
      setSelected(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Suppression impossible');
      setSelected(null);
    } finally {
      setDeleting(false);
    }
  };

  const removeConversation = async () => {
    if (!confirm(`Supprimer la conversation avec ${contact} ?\n\nElle restera 30 jours dans la corbeille.`)) return;
    setError('');
    try {
      await trashConversation(contact);
      onBack();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Suppression impossible');
    }
  };

  return (
    <div className="relative flex flex-col h-[60vh] min-h-[380px] border border-purple-200 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 p-3 border-b border-purple-100 bg-purple-50">
        <button onClick={onBack} aria-label="Retour aux conversations" className="p-1.5 rounded-full hover:bg-purple-100 text-purple-700">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <p className="flex-1 font-semibold text-purple-900 break-all">{contact}</p>
        {calls && (
          <>
            <button
              onClick={() => void calls.placeCall(contact, 'audio')}
              disabled={calls.inCall}
              aria-label={`Appeler ${contact}`}
              className="p-2 rounded-full text-green-700 hover:bg-green-50 disabled:opacity-40"
            >
              <Phone className="w-5 h-5" />
            </button>
            <button
              onClick={() => void calls.placeCall(contact, 'video')}
              disabled={calls.inCall}
              aria-label={`Appel vidéo ${contact}`}
              className="p-2 rounded-full text-purple-700 hover:bg-purple-50 disabled:opacity-40"
            >
              <Video className="w-5 h-5" />
            </button>
          </>
        )}
        {!!messages?.length && (
          <button
            onClick={() => void removeConversation()}
            aria-label="Supprimer la conversation"
            title="Supprimer la conversation"
            className="p-2 rounded-full text-red-600 hover:bg-red-50"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        )}
      </div>
      {calls?.lastError && <p className="px-3 py-2 text-sm text-red-700 bg-red-50 border-b border-red-200">{calls.lastError}</p>}

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages === null && <p className="text-sm text-gray-500">Chargement…</p>}
        {messages?.length === 0 && !error && (
          <p className="text-sm text-gray-500 text-center py-6">Écrivez votre premier message à {contact}.</p>
        )}
        {messages?.map((m) => (
          <div key={m.id} className={`flex ${m.from_me ? 'justify-end' : 'justify-start'}`}>
            <button
              type="button"
              onClick={() => setSelected(m)}
              aria-label="Options du message"
              className={`max-w-[80%] text-left rounded-2xl px-3 py-2 ${
                m.from_me ? 'bg-purple-600 text-white rounded-br-sm' : 'bg-gray-100 text-gray-900 rounded-bl-sm'
              } ${selected?.id === m.id ? 'ring-2 ring-offset-1 ring-purple-400' : ''}`}
            >
              {m.deleted ? (
                <p className="italic opacity-80 flex items-center gap-1.5">
                  <Ban className="w-4 h-4 flex-shrink-0" /> Message supprimé
                </p>
              ) : (
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
              )}
              <p className={`text-[11px] mt-0.5 text-right ${m.from_me ? 'text-white/75' : 'text-gray-500'}`}>
                {formatTime(m.created_at)}
                {m.from_me && !m.deleted && (m.read_at ? ' · Lu' : ' · Envoyé')}
              </p>
            </button>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {error && <p className="px-3 py-2 text-sm text-red-700 bg-red-50 border-t border-red-200">{error}</p>}

      <form
        className="flex gap-2 p-3 border-t border-purple-100"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          placeholder="Votre message…"
          aria-label="Votre message"
          className="flex-1 min-w-0 px-3 py-2 border-2 border-purple-200 rounded-lg focus:outline-none focus:border-purple-500 bg-transparent"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          aria-label="Envoyer"
          className="px-4 rounded-lg bg-purple-600 text-white disabled:opacity-50"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>

      {/* Options du message touché */}
      {selected && (
        <div className="absolute inset-0 z-10 bg-black/40 flex items-end" onClick={() => !deleting && setSelected(null)}>
          <div className="w-full bg-white rounded-t-2xl p-3 space-y-2" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Options du message">
            <p className="px-1 text-sm text-gray-600 truncate">
              {selected.deleted ? 'Message supprimé' : selected.body}
            </p>
            <button
              onClick={() => void removeMessage(false)}
              disabled={deleting}
              className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-red-50 text-red-700 font-semibold disabled:opacity-50"
            >
              <Trash2 className="w-5 h-5" /> Supprimer pour moi
            </button>
            {selected.from_me && !selected.deleted && (
              <button
                onClick={() => void removeMessage(true)}
                disabled={deleting}
                className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-red-50 text-red-700 font-semibold disabled:opacity-50"
              >
                <Ban className="w-5 h-5" /> Supprimer pour tous
              </button>
            )}
            <button
              onClick={() => setSelected(null)}
              disabled={deleting}
              className="w-full p-3 rounded-lg bg-gray-100 text-gray-800 font-semibold"
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Messagerie réelle entre utilisateurs de Luna
export function LunaMessages() {
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [openContact, setOpenContact] = useState<string | null>(null);
  const [newContact, setNewContact] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setConversations(await listConversations());
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible');
      setConversations([]);
    }
  }, []);

  useEffect(() => {
    if (openContact) return;
    void load();
    const stop = onMessagesChanged(() => void load());
    const timer = setInterval(() => void load(), 20000);
    return () => {
      stop();
      clearInterval(timer);
    };
  }, [openContact, load]);

  if (openContact) {
    return <Chat contact={openContact} onBack={() => setOpenContact(null)} />;
  }

  const startConversation = () => {
    const contact = newContact.trim();
    if (!contact) return;
    setOpenContact(contact.includes('@') ? contact.toLowerCase() : contact.replace(/[\s.-]/g, ''));
    setNewContact('');
    setShowNew(false);
  };

  return (
    <div className="space-y-4">
      {showTrash && <TrashPanel onClose={() => setShowTrash(false)} onChanged={() => void load()} />}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl font-bold text-purple-900">Messages</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTrash(true)}
            aria-label="Corbeille"
            title="Corbeille"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 border-purple-200 text-purple-700 font-semibold"
          >
            <Trash2 className="w-5 h-5" />
            <span className="hidden sm:inline">Corbeille</span>
          </button>
          <button
            onClick={() => setShowNew((v) => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 text-white font-semibold"
          >
            <Plus className="w-5 h-5" /> Nouveau
          </button>
        </div>
      </div>

      {showNew && (
        <form
          className="bg-purple-50 border border-purple-200 rounded-xl p-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            startConversation();
          }}
        >
          <label className="block text-sm font-semibold text-gray-700" htmlFor="luna-new-contact">
            Email ou numéro d'un utilisateur de Luna
          </label>
          <input
            id="luna-new-contact"
            value={newContact}
            onChange={(e) => setNewContact(e.target.value)}
            placeholder="ex. ami@gmail.com ou +242 06 123 4567"
            className="w-full px-3 py-2 border-2 border-purple-200 rounded-lg focus:outline-none focus:border-purple-500 bg-transparent"
          />
          <button type="submit" disabled={!newContact.trim()} className="w-full py-2 rounded-lg bg-purple-600 text-white font-semibold disabled:opacity-50">
            Écrire
          </button>
        </form>
      )}

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">{error}</div>}

      {conversations === null && <p className="text-sm text-gray-500">Chargement…</p>}
      {conversations?.length === 0 && !error && (
        <div className="text-center py-10 text-gray-500">
          <MessageCircle className="w-10 h-10 mx-auto mb-2 text-purple-300" />
          <p>Aucune conversation pour le moment.</p>
          <p className="text-sm">Appuyez sur « Nouveau » pour écrire à un utilisateur de Luna.</p>
        </div>
      )}

      <div className="divide-y divide-purple-100 border border-purple-200 rounded-xl overflow-hidden empty:hidden">
        {conversations?.map((c) => (
          <button
            key={c.contact}
            onClick={() => setOpenContact(c.contact)}
            className="w-full flex items-center gap-3 p-3 text-left hover:bg-purple-50 transition-colors"
          >
            <span className="w-11 h-11 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 text-white grid place-items-center font-bold flex-shrink-0">
              {c.contact.replace(/^\+/, '').charAt(0).toUpperCase()}
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex justify-between gap-2">
                <span className="font-semibold text-gray-900 truncate">{c.contact}</span>
                <span className="text-xs text-gray-500 flex-shrink-0">{formatTime(c.last_at)}</span>
              </span>
              <span className="flex justify-between gap-2">
                <span className={`text-sm truncate ${c.unread > 0 ? 'text-gray-900 font-semibold' : 'text-gray-600'}`}>
                  {c.last_from_me ? 'Vous : ' : ''}
                  {c.last_body ?? <span className="italic">Message supprimé</span>}
                </span>
                {c.unread > 0 && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-purple-600 text-white text-xs grid place-items-center flex-shrink-0">
                    {c.unread}
                  </span>
                )}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
