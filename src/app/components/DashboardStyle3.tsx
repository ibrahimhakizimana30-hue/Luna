import { useEffect, useState } from 'react';
import {
  Send,
  MessageCircle,
  Video,
  Plus,
  Bitcoin,
  Smartphone,
  Euro,
  Eye,
  EyeOff,
  PiggyBank,
  Clock,
  ChevronRight,
  FileText,
  Shield,
  type LucideIcon,
} from 'lucide-react';
import { getBalance, isBackendEnabled } from '../backend';

// Écran d'accueil « Professionnel » : carte de solde bleu marine,
// quatre actions, contacts favoris et raccourcis.

type DashboardTab = 'transactions' | 'messages' | 'calls' | 'savings';

// Montant affiché en mode démo (données fictives sur le téléphone)
const DEMO_BALANCE = '3 892,50 €';

function useBalanceText(): string {
  const [text, setText] = useState(isBackendEnabled ? '…' : DEMO_BALANCE);

  useEffect(() => {
    if (!isBackendEnabled) return;
    getBalance()
      .then((balance) => setText(`${balance.toLocaleString('fr-FR')} FCFA`))
      .catch(() => setText('Indisponible'));
  }, []);

  return text;
}

function BalanceCard({ kycVerified }: { kycVerified: boolean }) {
  const balance = useBalanceText();
  const [hidden, setHidden] = useState(false);

  return (
    <div className="luna-balance-card rounded-2xl p-5 text-white shadow-lg space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-white/75">Solde disponible</p>
        <button
          onClick={() => setHidden(!hidden)}
          aria-label={hidden ? 'Afficher le solde' : 'Masquer le solde'}
          className="p-2 -mr-2 rounded-lg text-white/75 hover:bg-white/10 transition-colors"
        >
          {hidden ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
        </button>
      </div>
      <p className="text-3xl font-bold tracking-tight">{hidden ? '••••••' : balance}</p>
      <div className="flex items-center gap-2 pt-1">
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/15 text-white">
          {kycVerified ? 'Identité vérifiée' : 'Identité à vérifier'}
        </span>
        <span className="text-xs text-white/75">Compte principal</span>
      </div>
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  primary,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  primary?: boolean;
  onClick?: () => void;
}) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-2 text-sm font-semibold text-gray-900">
      <span
        className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform active:scale-95 ${
          primary ? 'bg-blue-600 text-white shadow-md' : 'bg-white border border-gray-200 text-blue-600'
        }`}
      >
        <Icon className="w-6 h-6" />
      </span>
      {label}
    </button>
  );
}

function ShortcutRow({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-medium text-gray-900 hover:bg-gray-50 transition-colors"
    >
      <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </span>
      <span className="flex-1">{label}</span>
      <ChevronRight className="w-4 h-4 text-gray-400" />
    </button>
  );
}

export function DashboardStyle3({
  onNavigate,
  kycVerified = false,
}: { onNavigate?: (tab: DashboardTab) => void; kycVerified?: boolean } = {}) {
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="space-y-6">
      <BalanceCard kycVerified={kycVerified} />

      {/* Actions principales */}
      <div className="grid grid-cols-4 gap-2">
        <ActionButton icon={Send} label="Envoyer" primary onClick={() => onNavigate?.('transactions')} />
        <ActionButton icon={MessageCircle} label="Messages" onClick={() => onNavigate?.('messages')} />
        <ActionButton icon={Video} label="Appels" onClick={() => onNavigate?.('calls')} />
        <ActionButton icon={Plus} label="Plus" onClick={() => setShowMore(!showMore)} />
      </div>

      {/* Menu « Plus » : conditions d'utilisation et confidentialité */}
      {showMore && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden divide-y divide-gray-100">
          {[
            { href: '/conditions.html', icon: FileText, label: "Conditions d'utilisation" },
            { href: '/confidentialite.html', icon: Shield, label: 'Confidentialité' },
          ].map(({ href, icon: Icon, label }) => (
            <a
              key={href}
              href={href}
              className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-900 hover:bg-gray-50 transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </span>
              <span className="flex-1">{label}</span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </a>
          ))}
        </div>
      )}

      {/* Méthodes de paiement (montants fictifs : mode démo uniquement) */}
      {!isBackendEnabled && (
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <h3 className="text-base font-bold text-gray-900 mb-3">Méthodes de paiement</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: Euro, label: 'Euro', amount: '3 892 €' },
              { icon: Bitcoin, label: 'Crypto', amount: '3 092 €' },
              { icon: Smartphone, label: 'Mobile Money', amount: '45 000 CFA' },
              { icon: Smartphone, label: 'Airtel Money', amount: '32 500 CFA' },
            ].map(({ icon: Icon, label, amount }) => (
              <div key={label} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{label}</p>
                  <p className="text-xs text-gray-600">{amount}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contacts favoris */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-gray-900">Contacts favoris</h3>
        <div className="flex gap-4">
          {['Marie', 'Jean', 'Sophie'].map((name) => (
            <div key={name} className="flex flex-col items-center gap-1.5 text-xs text-gray-700">
              <span className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center">
                {name.charAt(0)}
              </span>
              {name}
            </div>
          ))}
          <div className="flex flex-col items-center gap-1.5 text-xs text-gray-600">
            <span className="w-12 h-12 rounded-full border-2 border-dashed border-gray-300 text-gray-500 flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </span>
            Ajouter
          </div>
        </div>
      </div>

      {/* Raccourcis */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <h3 className="px-4 pt-4 pb-1 text-base font-bold text-gray-900">Raccourcis</h3>
        <div className="divide-y divide-gray-100">
          <ShortcutRow icon={Smartphone} label="Recharger avec Mobile Money" onClick={() => onNavigate?.('transactions')} />
          <ShortcutRow icon={PiggyBank} label="Mon épargne" onClick={() => onNavigate?.('savings')} />
          <ShortcutRow icon={Clock} label="Historique complet" onClick={() => onNavigate?.('transactions')} />
        </div>
      </div>
    </div>
  );
}
