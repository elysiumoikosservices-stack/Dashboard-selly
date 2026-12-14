import React, { useEffect, useState } from 'react';
import { X, Trash2, Pencil, Lock, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import {
  Agent,
  Client,
  Property,
  PropertyCategory,
  PropertyStatus,
  Transaction,
  TransactionStatus,
} from '../types';
import { formatDateFR, formatMAD } from '../utils/format';
import { PropertyCardVisual } from './PropertyCardVisual';
import { StatusIndicator } from './TransactionsTable';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  onClose,
  children,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071326]/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-[#0B1D36]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0B1D36]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

/* --- Admin Authentication & First-Run Setup Modal --- */
interface AdminAuthModalProps {
  needsSetup: boolean;
  onClose: () => void;
  onSuccess: (token: string, username: string) => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  needsSetup,
  onClose,
  onSuccess,
}) => {
  const [localNeedsSetup, setLocalNeedsSetup] = useState(needsSetup);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { needsSetup?: boolean } | null) => {
        if (active && data && typeof data.needsSetup === 'boolean') {
          setLocalNeedsSetup(data.needsSetup);
        }
      })
      .catch(() => {
        // Ignore transient status refresh errors
      });
    return () => {
      active = false;
    };
  }, []);

  const attemptLogin = async (cleanUser: string, rawPassword: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUser, password: rawPassword }),
    });
    const data = (await res.json()) as {
      token?: string;
      user?: { username: string };
      error?: string;
    };
    if (!res.ok || !data.token || !data.user) {
      setError(data.error ?? 'Échec de la connexion administrateur.');
      return false;
    }
    onSuccess(data.token, data.user.username);
    onClose();
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (localNeedsSetup && password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanUser = username.trim();
      if (localNeedsSetup) {
        const res = await fetch('/api/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUser, password }),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: { username: string };
          error?: string;
        };
        if (res.status === 403) {
          setLocalNeedsSetup(false);
          await attemptLogin(cleanUser, password);
          return;
        }
        if (!res.ok || !data.token || !data.user) {
          setError(data.error ?? 'Échec de la configuration administrateur.');
          return;
        }
        onSuccess(data.token, data.user.username);
        onClose();
        return;
      }

      await attemptLogin(cleanUser, password);
    } catch {
      setError('Impossible de joindre le serveur IMMO Luxe.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title={
        localNeedsSetup
          ? 'Configuration initiale de l’administrateur'
          : 'Connexion Administrateur'
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3.5 text-xs text-slate-600">
          {localNeedsSetup ? (
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#A47E1B]"
              aria-hidden="true"
            />
          ) : (
            <Lock
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0B1D36]"
              aria-hidden="true"
            />
          )}
          <p className="leading-relaxed">
            {localNeedsSetup
              ? 'Aucun compte administrateur n’est encore actif sur ce serveur. Définissez votre identifiant et votre mot de passe pour verrouiller les opérations CRUD du tableau de bord.'
              : 'Connectez-vous avec votre compte administrateur pour créer, modifier ou supprimer des biens, ventes, clients et agents.'}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <label className="block text-xs font-medium text-slate-700">
          Identifiant administrateur
          <input
            type="text"
            required
            autoComplete="username"
            placeholder="Ex : selly"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Mot de passe
          <div className="relative mt-1.5">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={localNeedsSetup ? 6 : 1}
              autoComplete={localNeedsSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 pr-10 pl-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? 'Masquer le mot de passe'
                  : 'Afficher le mot de passe'
              }
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-[#0B1D36]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </label>

        {localNeedsSetup && (
          <label className="block text-xs font-medium text-slate-700">
            Confirmer le mot de passe
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
            />
          </label>
        )}

        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A] disabled:opacity-60"
          >
            {submitting
              ? 'Vérification...'
              : localNeedsSetup
              ? 'Activer le compte Admin'
              : 'Se connecter'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- Property Detail & Edit Modal --- */
interface PropertyDetailModalProps {
  property: Property;
  agents: Agent[];
  isAdmin: boolean;
  currencyLabel: 'MAD' | 'DH';
  onClose: () => void;
  onUpdate: (id: string, payload: Partial<Property>) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onSellProperty: (property: Property) => void;
  onRequireAuth: () => void;
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  property,
  agents,
  isAdmin,
  currencyLabel,
  onClose,
  onUpdate,
  onDelete,
  onSellProperty,
  onRequireAuth,
}) => {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(property.title);
  const [category, setCategory] = useState<PropertyCategory>(property.category);
  const [city, setCity] = useState<Property['city']>(property.city);
  const [district, setDistrict] = useState(property.district);
  const [priceMad, setPriceMad] = useState(String(property.priceMad));
  const [surfaceM2, setSurfaceM2] = useState(String(property.surfaceM2));
  const [rooms, setRooms] = useState(String(property.rooms ?? 1));
  const [status, setStatus] = useState<PropertyStatus>(property.status);
  const [agentId, setAgentId] = useState(property.agentId);
  const [description, setDescription] = useState(property.description);

  const agentName =
    agents.find((a) => a.id === property.agentId)?.fullName ?? 'Non assigné';

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onRequireAuth();
      return;
    }
    const ok = await onUpdate(property.id, {
      title: title.trim(),
      category,
      city,
      district: district.trim(),
      priceMad: Math.max(100000, Number(priceMad) || property.priceMad),
      surfaceM2: Math.max(20, Number(surfaceM2) || property.surfaceM2),
      rooms: category === 'Terrain' ? undefined : Math.max(1, Number(rooms) || 1),
      status,
      agentId,
      description: description.trim(),
    });
    if (ok) setEditing(false);
  };

  return (
    <ModalShell title={editing ? `Modifier · ${property.reference}` : property.title} onClose={onClose}>
      {editing ? (
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <label className="block text-xs font-medium text-slate-700">
            Titre du bien
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36]"
            />
          </label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-700">
              Typologie
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
              >
                <option value="Villa">Villa</option>
                <option value="Appartement">Appartement</option>
                <option value="Studio">Studio</option>
                <option value="Terrain">Terrain</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Ville
              <select
                value={city}
                onChange={(e) => setCity(e.target.value as Property['city'])}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
              >
                <option value="Casablanca">Casablanca</option>
                <option value="Marrakech">Marrakech</option>
                <option value="Rabat">Rabat</option>
                <option value="Tanger">Tanger</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Quartier
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36]"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Prix ({currencyLabel})
              <input
                type="number"
                required
                min="100000"
                step="50000"
                value={priceMad}
                onChange={(e) => setPriceMad(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Surface (m²)
              <input
                type="number"
                required
                min="20"
                value={surfaceM2}
                onChange={(e) => setSurfaceM2(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
              />
            </label>
            {category !== 'Terrain' && (
              <label className="block text-xs font-medium text-slate-700">
                Pièces
                <input
                  type="number"
                  min="1"
                  value={rooms}
                  onChange={(e) => setRooms(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
                />
              </label>
            )}
            <label className="block text-xs font-medium text-slate-700">
              Statut
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
              >
                <option value="Disponible">Disponible</option>
                <option value="Sous offre">Sous offre</option>
                <option value="Vendu">Vendu</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Conseiller
              <select
                value={agentId}
                onChange={(e) => setAgentId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.fullName}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-xs font-medium text-slate-700">
            Description
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-sm text-[#0B1D36]"
            />
          </label>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A]"
            >
              Enregistrer
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="overflow-hidden rounded-lg border border-slate-100">
            <PropertyCardVisual
              imageUrl={property.imageUrl}
              title={property.title}
              category={property.category}
              className="h-56 w-full"
            />
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <p className="font-mono text-xs text-slate-400">
                {property.reference}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {property.category} · {property.district}, {property.city}
              </p>
            </div>
            <p className="font-mono text-xl font-semibold text-[#0B1D36] tabular-nums">
              {formatMAD(property.priceMad, currencyLabel)}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-slate-600">
            {property.description}
          </p>

          <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-4">
            <div>
              <span className="text-slate-400">Surface</span>
              <p className="mt-1 font-mono font-semibold text-[#0B1D36] tabular-nums">
                {property.surfaceM2} m²
              </p>
            </div>
            <div>
              <span className="text-slate-400">Vues / Demandes</span>
              <p className="mt-1 font-mono font-semibold text-[#0B1D36] tabular-nums">
                {property.views} / {property.inquiries}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Conseiller</span>
              <p className="mt-1 font-medium text-[#0B1D36]">{agentName}</p>
            </div>
            <div>
              <span className="text-slate-400">Statut</span>
              <p className="mt-1 font-medium text-[#0B1D36]">
                {property.status}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!isAdmin) {
                    onRequireAuth();
                    return;
                  }
                  const ok = await onDelete(property.id);
                  if (ok) onClose();
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Supprimer
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isAdmin) {
                    onRequireAuth();
                    return;
                  }
                  setEditing(true);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-xs font-medium text-[#0B1D36] hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Modifier
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Fermer
              </button>
              {property.status !== 'Vendu' && (
                <button
                  type="button"
                  onClick={() => {
                    if (!isAdmin) {
                      onRequireAuth();
                      return;
                    }
                    onClose();
                    onSellProperty(property);
                  }}
                  className="h-10 rounded-lg bg-[#0B1D36] px-4 text-xs font-medium text-white hover:bg-[#132A4A]"
                >
                  Enregistrer une vente
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
};

/* --- Transaction Detail, Edit & Delete Modal --- */
interface TransactionDetailModalProps {
  transaction: Transaction;
  clients: Client[];
  agents: Agent[];
  isAdmin: boolean;
  currencyLabel: 'MAD' | 'DH';
  onClose: () => void;
  onUpdate: (
    id: string,
    payload: {
      status: TransactionStatus;
      amountMad: number;
      clientId: string;
      agentId: string;
    }
  ) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onRequireAuth: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  clients,
  agents,
  isAdmin,
  currencyLabel,
  onClose,
  onUpdate,
  onDelete,
  onRequireAuth,
}) => {
  const [status, setStatus] = useState<TransactionStatus>(transaction.status);
  const [amountMad, setAmountMad] = useState(String(transaction.amountMad));
  const [clientId, setClientId] = useState(transaction.clientId);
  const [agentId, setAgentId] = useState(transaction.agentId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onRequireAuth();
      return;
    }
    const ok = await onUpdate(transaction.id, {
      status,
      amountMad: Math.max(100000, Number(amountMad) || transaction.amountMad),
      clientId,
      agentId,
    });
    if (ok) onClose();
  };

  return (
    <ModalShell
      title={`Transaction ${transaction.reference}`}
      onClose={onClose}
    >
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1D36]">
              {transaction.propertyTitle}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {transaction.category} · {transaction.city} ·{' '}
              {formatDateFR(transaction.date)}
            </p>
          </div>
          <StatusIndicator status={transaction.status} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700">
            Client acquéreur
            <select
              value={clientId}
              disabled={!isAdmin}
              onChange={(e) => setClientId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Conseiller responsable
            <select
              value={agentId}
              disabled={!isAdmin}
              onChange={(e) => setAgentId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Montant ({currencyLabel})
            <input
              type="number"
              min="100000"
              step="50000"
              disabled={!isAdmin}
              value={amountMad}
              onChange={(e) => setAmountMad(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Statut juridique
            <select
              value={status}
              disabled={!isAdmin}
              onChange={(e) => setStatus(e.target.value as TransactionStatus)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            >
              <option value="En négociation">En négociation</option>
              <option value="Compromis">Compromis</option>
              <option value="Acte signé">Acte signé</option>
              <option value="Annulée">Annulée</option>
            </select>
          </label>
        </div>

        <div className="rounded-lg bg-slate-50 p-3.5 text-xs text-slate-600">
          Honoraires :{' '}
          <strong className="font-mono text-[#A47E1B]">
            {formatMAD(transaction.commissionMad, currencyLabel)}
          </strong>{' '}
          · Bénéfice net :{' '}
          <strong className="font-mono text-[#0B1D36]">
            {formatMAD(transaction.netProfitMad, currencyLabel)}
          </strong>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={async () => {
              if (!isAdmin) {
                onRequireAuth();
                return;
              }
              const ok = await onDelete(transaction.id);
              if (ok) onClose();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Supprimer
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Fermer
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A]"
            >
              {isAdmin ? 'Mettre à jour' : 'Connexion Admin pour modifier'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- Client Detail / Edit / Delete Modal --- */
interface ClientDetailModalProps {
  client: Client;
  agents: Agent[];
  isAdmin: boolean;
  currencyLabel: 'MAD' | 'DH';
  onClose: () => void;
  onUpdate: (id: string, payload: Partial<Client>) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onRequireAuth: () => void;
}

export const ClientDetailModal: React.FC<ClientDetailModalProps> = ({
  client,
  agents,
  isAdmin,
  currencyLabel,
  onClose,
  onUpdate,
  onDelete,
  onRequireAuth,
}) => {
  const [fullName, setFullName] = useState(client.fullName);
  const [email, setEmail] = useState(client.email);
  const [phone, setPhone] = useState(client.phone);
  const [city, setCity] = useState(client.city);
  const [clientType, setClientType] = useState(client.clientType);
  const [preferredCategory, setPreferredCategory] = useState(
    client.preferredCategory
  );
  const [budgetMad, setBudgetMad] = useState(String(client.budgetMad));
  const [assignedAgentId, setAssignedAgentId] = useState(
    client.assignedAgentId
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onRequireAuth();
      return;
    }
    const ok = await onUpdate(client.id, {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city,
      clientType,
      preferredCategory,
      budgetMad: Math.max(200000, Number(budgetMad) || client.budgetMad),
      assignedAgentId,
    });
    if (ok) onClose();
  };

  return (
    <ModalShell title={`Dossier client · ${client.fullName}`} onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
            Nom complet
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Email
            <input
              type="email"
              required
              disabled={!isAdmin}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Téléphone
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Profil
            <select
              value={clientType}
              disabled={!isAdmin}
              onChange={(e) =>
                setClientType(e.target.value as Client['clientType'])
              }
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            >
              <option value="Acquéreur">Acquéreur</option>
              <option value="Investisseur">Investisseur</option>
              <option value="Vendeur">Vendeur</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Typologie recherchée
            <select
              value={preferredCategory}
              disabled={!isAdmin}
              onChange={(e) =>
                setPreferredCategory(e.target.value as PropertyCategory)
              }
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            >
              <option value="Villa">Villa</option>
              <option value="Appartement">Appartement</option>
              <option value="Studio">Studio</option>
              <option value="Terrain">Terrain</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Ville
            <select
              value={city}
              disabled={!isAdmin}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            >
              <option value="Casablanca">Casablanca</option>
              <option value="Marrakech">Marrakech</option>
              <option value="Rabat">Rabat</option>
              <option value="Tanger">Tanger</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Budget cible ({currencyLabel})
            <input
              type="number"
              required
              min="200000"
              step="100000"
              disabled={!isAdmin}
              value={budgetMad}
              onChange={(e) => setBudgetMad(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>
        </div>

        <label className="block text-xs font-medium text-slate-700">
          Conseiller assigné
          <select
            value={assignedAgentId}
            disabled={!isAdmin}
            onChange={(e) => setAssignedAgentId(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.fullName}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={async () => {
              if (!isAdmin) {
                onRequireAuth();
                return;
              }
              const ok = await onDelete(client.id);
              if (ok) onClose();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Supprimer
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Fermer
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A]"
            >
              {isAdmin ? 'Enregistrer' : 'Connexion Admin pour modifier'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- Agent Detail / Edit / Delete Modal --- */
interface AgentDetailModalProps {
  agent: Agent;
  isAdmin: boolean;
  onClose: () => void;
  onUpdate: (id: string, payload: Partial<Agent>) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onRequireAuth: () => void;
}

export const AgentDetailModal: React.FC<AgentDetailModalProps> = ({
  agent,
  isAdmin,
  onClose,
  onUpdate,
  onDelete,
  onRequireAuth,
}) => {
  const [fullName, setFullName] = useState(agent.fullName);
  const [role, setRole] = useState(agent.role);
  const [city, setCity] = useState(agent.city);
  const [email, setEmail] = useState(agent.email);
  const [phone, setPhone] = useState(agent.phone);
  const [conversionRate, setConversionRate] = useState(
    String(agent.conversionRate)
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onRequireAuth();
      return;
    }
    const ok = await onUpdate(agent.id, {
      fullName: fullName.trim(),
      role: role.trim(),
      city,
      email: email.trim(),
      phone: phone.trim(),
      conversionRate: Math.min(
        100,
        Math.max(1, Number(conversionRate) || agent.conversionRate)
      ),
    });
    if (ok) onClose();
  };

  return (
    <ModalShell title={`Conseiller · ${agent.fullName}`} onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-4">
        <label className="block text-xs font-medium text-slate-700">
          Nom complet
          <input
            type="text"
            required
            disabled={!isAdmin}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700">
            Fonction
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Bureau
            <select
              value={city}
              disabled={!isAdmin}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            >
              <option value="Casablanca">Casablanca</option>
              <option value="Marrakech">Marrakech</option>
              <option value="Rabat">Rabat</option>
              <option value="Tanger">Tanger</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Email
            <input
              type="email"
              required
              disabled={!isAdmin}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            Téléphone
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
            Taux de conversion (%)
            <input
              type="number"
              min="1"
              max="100"
              disabled={!isAdmin}
              value={conversionRate}
              onChange={(e) => setConversionRate(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36] disabled:bg-slate-50"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={async () => {
              if (!isAdmin) {
                onRequireAuth();
                return;
              }
              const ok = await onDelete(agent.id);
              if (ok) onClose();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Supprimer
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Fermer
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A]"
            >
              {isAdmin ? 'Enregistrer' : 'Connexion Admin pour modifier'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- New Property Modal --- */
interface NewPropertyModalProps {
  agents: Agent[];
  currencyLabel: 'MAD' | 'DH';
  onClose: () => void;
  onCreate: (
    property: Omit<Property, 'id' | 'views' | 'inquiries' | 'createdAt' | 'reference'>
  ) => Promise<boolean>;
}

export const NewPropertyModal: React.FC<NewPropertyModalProps> = ({
  agents,
  currencyLabel,
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PropertyCategory>('Villa');
  const [city, setCity] = useState<'Casablanca' | 'Marrakech' | 'Rabat' | 'Tanger'>('Casablanca');
  const [district, setDistrict] = useState('');
  const [priceMad, setPriceMad] = useState('8500000');
  const [surfaceM2, setSurfaceM2] = useState('320');
  const [rooms, setRooms] = useState('4');
  const [agentId, setAgentId] = useState(agents[0]?.id ?? 'ag-1');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onCreate({
      title: title.trim(),
      category,
      city,
      district: district.trim() || 'Centre',
      priceMad: Math.max(100000, Number(priceMad) || 0),
      surfaceM2: Math.max(20, Number(surfaceM2) || 0),
      rooms: category === 'Terrain' ? undefined : Math.max(1, Number(rooms) || 1),
      status: 'Disponible',
      featured: true,
      agentId,
      description:
        description.trim() ||
        'Bien d’exception sélectionné par IMMO Luxe avec prestations haut de gamme.',
    });
    if (ok) onClose();
  };

  return (
    <ModalShell title="Ajouter un bien immobilier" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-xs font-medium text-slate-700">
          Titre du bien
          <input
            type="text"
            required
            placeholder="Ex : Villa Contemporaine Ain Diab"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36] focus:border-[#0B1D36] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700">
            Typologie
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PropertyCategory)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              <option value="Villa">Villa</option>
              <option value="Appartement">Appartement</option>
              <option value="Studio">Studio</option>
              <option value="Terrain">Terrain</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Ville
            <select
              value={city}
              onChange={(e) =>
                setCity(
                  e.target.value as
                    | 'Casablanca'
                    | 'Marrakech'
                    | 'Rabat'
                    | 'Tanger'
                )
              }
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              <option value="Casablanca">Casablanca</option>
              <option value="Marrakech">Marrakech</option>
              <option value="Rabat">Rabat</option>
              <option value="Tanger">Tanger</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Quartier
            <input
              type="text"
              required
              placeholder="Ex : Anfa, Palmeraie, Souissi"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36]"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Prix de mise en vente ({currencyLabel})
            <input
              type="number"
              required
              min="100000"
              step="50000"
              value={priceMad}
              onChange={(e) => setPriceMad(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Surface (m²)
            <input
              type="number"
              required
              min="20"
              value={surfaceM2}
              onChange={(e) => setSurfaceM2(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
            />
          </label>

          {category !== 'Terrain' ? (
            <label className="block text-xs font-medium text-slate-700">
              Nombre de pièces
              <input
                type="number"
                min="1"
                value={rooms}
                onChange={(e) => setRooms(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
              />
            </label>
          ) : (
            <label className="block text-xs font-medium text-slate-700">
              Conseiller en charge
              <select
                value={agentId}
                onChange={(e) => setAgentId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.fullName}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {category !== 'Terrain' && (
          <label className="block text-xs font-medium text-slate-700">
            Conseiller en charge
            <select
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="block text-xs font-medium text-slate-700">
          Description
          <textarea
            rows={3}
            placeholder="Atouts architecturaux, exposition, prestations..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-sm text-[#0B1D36]"
          />
        </label>

        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A]"
          >
            Publier le bien
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- New Sale Modal --- */
interface NewSaleModalProps {
  properties: Property[];
  clients: Client[];
  agents: Agent[];
  defaultCommissionRate: number;
  currencyLabel: 'MAD' | 'DH';
  preselectedProperty?: Property | null;
  onClose: () => void;
  onCreateSale: (payload: {
    propertyId: string;
    clientId: string;
    agentId: string;
    amountMad: number;
    status: TransactionStatus;
  }) => Promise<boolean>;
}

export const NewSaleModal: React.FC<NewSaleModalProps> = ({
  properties,
  clients,
  agents,
  defaultCommissionRate,
  currencyLabel,
  preselectedProperty,
  onClose,
  onCreateSale,
}) => {
  const availableProps = properties.filter((p) => p.status !== 'Vendu');
  const initialProp = preselectedProperty ?? availableProps[0] ?? properties[0];

  const [propertyId, setPropertyId] = useState(initialProp?.id ?? '');
  const [clientId, setClientId] = useState(clients[0]?.id ?? '');
  const [agentId, setAgentId] = useState(
    initialProp?.agentId ?? agents[0]?.id ?? ''
  );
  const [amountMad, setAmountMad] = useState(
    String(initialProp?.priceMad ?? 5000000)
  );
  const [status, setStatus] = useState<TransactionStatus>('Acte signé');

  const numericAmount = Math.max(0, Number(amountMad) || 0);
  const estCommission = Math.round(
    numericAmount * (defaultCommissionRate / 100)
  );

  const handlePropertyChange = (id: string) => {
    setPropertyId(id);
    const prop = properties.find((p) => p.id === id);
    if (prop) {
      setAmountMad(String(prop.priceMad));
      setAgentId(prop.agentId);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId || !clientId || !agentId) return;
    const ok = await onCreateSale({
      propertyId,
      clientId,
      agentId,
      amountMad: numericAmount,
      status,
    });
    if (ok) onClose();
  };

  return (
    <ModalShell title="Enregistrer une transaction" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-xs font-medium text-slate-700">
          Bien concerné
          <select
            value={propertyId}
            onChange={(e) => handlePropertyChange(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
          >
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.reference} · {p.title} ({p.city})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700">
            Client acquéreur
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Agent responsable
            <select
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Montant final ({currencyLabel})
            <input
              type="number"
              required
              min="100000"
              step="50000"
              value={amountMad}
              onChange={(e) => setAmountMad(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Statut de la vente
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TransactionStatus)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              <option value="Acte signé">Acte signé</option>
              <option value="Compromis">Compromis</option>
              <option value="En négociation">En négociation</option>
            </select>
          </label>
        </div>

        <div className="rounded-lg bg-slate-50 p-3.5 text-xs text-slate-600">
          Honoraires calculés ({defaultCommissionRate}%) :{' '}
          <strong className="font-mono text-[#A47E1B]">
            {formatMAD(estCommission, currencyLabel)}
          </strong>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A]"
          >
            Valider la vente
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- New Client Modal --- */
interface NewClientModalProps {
  agents: Agent[];
  currencyLabel: 'MAD' | 'DH';
  onClose: () => void;
  onCreateClient: (
    client: Omit<Client, 'id' | 'lastContact' | 'activeRequests'>
  ) => Promise<boolean>;
}

export const NewClientModal: React.FC<NewClientModalProps> = ({
  agents,
  currencyLabel,
  onClose,
  onCreateClient,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+212 6 ');
  const [city, setCity] = useState('Casablanca');
  const [clientType, setClientType] = useState<'Acquéreur' | 'Investisseur' | 'Vendeur'>('Acquéreur');
  const [preferredCategory, setPreferredCategory] = useState<PropertyCategory>('Villa');
  const [budgetMad, setBudgetMad] = useState('12000000');
  const [assignedAgentId, setAssignedAgentId] = useState(agents[0]?.id ?? 'ag-1');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onCreateClient({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city,
      clientType,
      preferredCategory,
      budgetMad: Math.max(200000, Number(budgetMad) || 0),
      assignedAgentId,
    });
    if (ok) onClose();
  };

  return (
    <ModalShell title="Nouveau dossier client" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
            Nom complet
            <input
              type="text"
              required
              placeholder="Ex : Omar Benjelloun"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36]"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36]"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Téléphone
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Profil
            <select
              value={clientType}
              onChange={(e) =>
                setClientType(
                  e.target.value as 'Acquéreur' | 'Investisseur' | 'Vendeur'
                )
              }
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              <option value="Acquéreur">Acquéreur</option>
              <option value="Investisseur">Investisseur</option>
              <option value="Vendeur">Vendeur</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Bien recherché
            <select
              value={preferredCategory}
              onChange={(e) =>
                setPreferredCategory(e.target.value as PropertyCategory)
              }
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              <option value="Villa">Villa</option>
              <option value="Appartement">Appartement</option>
              <option value="Studio">Studio</option>
              <option value="Terrain">Terrain</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Ville
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              <option value="Casablanca">Casablanca</option>
              <option value="Marrakech">Marrakech</option>
              <option value="Rabat">Rabat</option>
              <option value="Tanger">Tanger</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Budget cible ({currencyLabel})
            <input
              type="number"
              required
              min="200000"
              step="100000"
              value={budgetMad}
              onChange={(e) => setBudgetMad(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
            />
          </label>
        </div>

        <label className="block text-xs font-medium text-slate-700">
          Conseiller assigné
          <select
            value={assignedAgentId}
            onChange={(e) => setAssignedAgentId(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.fullName}
              </option>
            ))}
          </select>
        </label>

        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A]"
          >
            Créer le dossier
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- New Agent Modal --- */
interface NewAgentModalProps {
  onClose: () => void;
  onCreateAgent: (
    agent: Omit<
      Agent,
      | 'id'
      | 'activeListings'
      | 'closedDeals'
      | 'totalVolumeMad'
      | 'commissionEarnedMad'
      | 'conversionRate'
    >
  ) => Promise<boolean>;
}

export const NewAgentModal: React.FC<NewAgentModalProps> = ({
  onClose,
  onCreateAgent,
}) => {
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Conseiller Immobilier Prestige');
  const [city, setCity] = useState('Casablanca');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+212 6 ');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onCreateAgent({
      fullName: fullName.trim(),
      role: role.trim(),
      city,
      email: email.trim(),
      phone: phone.trim(),
    });
    if (ok) onClose();
  };

  return (
    <ModalShell title="Ajouter un conseiller immobilier" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-xs font-medium text-slate-700">
          Nom complet
          <input
            type="text"
            required
            placeholder="Ex : Hamza Lahlou"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36]"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-slate-700">
            Fonction / Spécialité
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36]"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Bureau
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#0B1D36]"
            >
              <option value="Casablanca">Casablanca</option>
              <option value="Marrakech">Marrakech</option>
              <option value="Rabat">Rabat</option>
              <option value="Tanger">Tanger</option>
            </select>
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Email professionnel
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-[#0B1D36]"
            />
          </label>

          <label className="block text-xs font-medium text-slate-700">
            Téléphone
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm text-[#0B1D36]"
            />
          </label>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="h-10 rounded-lg bg-[#0B1D36] px-5 text-xs font-medium text-white hover:bg-[#132A4A]"
          >
            Ajouter le conseiller
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
