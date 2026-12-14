import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AgencySettings,
  Agent,
  Client,
  NavSection,
  Property,
  PropertyCategory,
  PropertyStatus,
  Transaction,
  TransactionStatus,
} from './types';
import {
  INITIAL_AGENTS,
  INITIAL_CLIENTS,
  INITIAL_PROPERTIES,
  INITIAL_SETTINGS,
  INITIAL_TRANSACTIONS,
  MONTHLY_PERFORMANCE,
} from './data/initialData';
import { exportToCsv } from './utils/format';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { KpiStrip } from './components/KpiStrip';
import { InteractiveCharts } from './components/InteractiveCharts';
import { TransactionsTable } from './components/TransactionsTable';
import { PopularProperties } from './components/PopularProperties';
import { PropertiesView } from './components/PropertiesView';
import { SalesView } from './components/SalesView';
import { AgentsView, ClientsView } from './components/ClientsAgentsViews';
import { ReportsView, SettingsView } from './components/ReportsSettingsViews';
import {
  AdminAuthModal,
  AgentDetailModal,
  ClientDetailModal,
  NewAgentModal,
  NewClientModal,
  NewPropertyModal,
  NewSaleModal,
  PropertyDetailModal,
  TransactionDetailModal,
} from './components/Modals';

interface DashboardState {
  properties: Property[];
  transactions: Transaction[];
  clients: Client[];
  agents: Agent[];
  settings: AgencySettings;
}

export default function App() {
  const [state, setState] = useState<DashboardState>({
    properties: INITIAL_PROPERTIES,
    transactions: INITIAL_TRANSACTIONS,
    clients: INITIAL_CLIENTS,
    agents: INITIAL_AGENTS,
    settings: INITIAL_SETTINGS,
  });

  // Admin auth state held strictly in JS/React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Property filters
  const [propCategoryFilter, setPropCategoryFilter] = useState<
    'Tous' | PropertyCategory
  >('Tous');
  const [propCityFilter, setPropCityFilter] = useState('Toutes');
  const [propStatusFilter, setPropStatusFilter] = useState<
    'Tous' | PropertyStatus
  >('Tous');

  // Modals
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);

  const [showNewPropertyModal, setShowNewPropertyModal] = useState(false);
  const [showNewSaleModal, setShowNewSaleModal] = useState(false);
  const [salePreselectProp, setSalePreselectProp] = useState<Property | null>(
    null
  );
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [showNewAgentModal, setShowNewAgentModal] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  const fetchDashboardData = useCallback(async (token: string | null) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const [statusRes, dashRes] = await Promise.all([
        fetch('/api/auth/status', { headers }),
        fetch('/api/dashboard', { headers }),
      ]);

      if (statusRes.ok) {
        const statusData = (await statusRes.json()) as {
          needsSetup?: boolean;
          authenticated?: boolean;
          username?: string | null;
        };
        setNeedsAdminSetup(Boolean(statusData.needsSetup));
        if (!statusData.authenticated && token) {
          setAuthToken(null);
          setAdminUsername(null);
        }
      }

      if (dashRes.ok) {
        const dashData = (await dashRes.json()) as DashboardState;
        setState(dashData);
      }
    } catch {
      // Keep current state if server temporarily unavailable
    }
  }, []);

  useEffect(() => {
    void fetchDashboardData(authToken);
  }, [authToken, fetchDashboardData]);

  const apiMutate = useCallback(
    async <T,>(
      url: string,
      method: 'POST' | 'PUT' | 'DELETE',
      body?: unknown
    ): Promise<T | null> => {
      if (!authToken) {
        setShowAuthModal(true);
        return null;
      }
      try {
        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const data = (await res.json()) as T & { error?: string };
        if (res.status === 401) {
          setAuthToken(null);
          setAdminUsername(null);
          setShowAuthModal(true);
          showToast('Session expirée. Veuillez vous reconnecter.');
          return null;
        }
        if (!res.ok) {
          showToast(data.error ?? 'Opération refusée par le serveur.');
          return null;
        }
        return data;
      } catch {
        showToast('Erreur de communication avec le serveur.');
        return null;
      }
    },
    [authToken, showToast]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredProperties = useMemo(() => {
    return state.properties.filter((p) => {
      if (
        propCategoryFilter !== 'Tous' &&
        p.category !== propCategoryFilter
      ) {
        return false;
      }
      if (propCityFilter !== 'Toutes' && p.city !== propCityFilter) {
        return false;
      }
      if (propStatusFilter !== 'Tous' && p.status !== propStatusFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        p.title.toLowerCase().includes(normalizedQuery) ||
        p.city.toLowerCase().includes(normalizedQuery) ||
        p.district.toLowerCase().includes(normalizedQuery) ||
        p.category.toLowerCase().includes(normalizedQuery) ||
        p.reference.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [
    state.properties,
    propCategoryFilter,
    propCityFilter,
    propStatusFilter,
    normalizedQuery,
  ]);

  const filteredTransactions = useMemo(() => {
    if (!normalizedQuery) return state.transactions;
    return state.transactions.filter(
      (t) =>
        t.propertyTitle.toLowerCase().includes(normalizedQuery) ||
        t.clientName.toLowerCase().includes(normalizedQuery) ||
        t.agentName.toLowerCase().includes(normalizedQuery) ||
        t.city.toLowerCase().includes(normalizedQuery) ||
        t.reference.toLowerCase().includes(normalizedQuery)
    );
  }, [state.transactions, normalizedQuery]);

  const filteredClients = useMemo(() => {
    if (!normalizedQuery) return state.clients;
    return state.clients.filter(
      (c) =>
        c.fullName.toLowerCase().includes(normalizedQuery) ||
        c.city.toLowerCase().includes(normalizedQuery) ||
        c.email.toLowerCase().includes(normalizedQuery) ||
        c.preferredCategory.toLowerCase().includes(normalizedQuery)
    );
  }, [state.clients, normalizedQuery]);

  const filteredAgents = useMemo(() => {
    if (!normalizedQuery) return state.agents;
    return state.agents.filter(
      (a) =>
        a.fullName.toLowerCase().includes(normalizedQuery) ||
        a.city.toLowerCase().includes(normalizedQuery) ||
        a.role.toLowerCase().includes(normalizedQuery)
    );
  }, [state.agents, normalizedQuery]);

  const kpiMetrics = useMemo(() => {
    const activeDeals = state.transactions.filter(
      (t) => t.status === 'Acte signé' || t.status === 'Compromis'
    );
    const txVolume = activeDeals.reduce((acc, t) => acc + t.amountMad, 0);
    const txProfit = activeDeals.reduce((acc, t) => acc + t.netProfitMad, 0);

    const baseVolume = 242_200_000;
    const baseProfit = 12_110_000;
    const baseSalesCount = 54;

    return {
      totalRevenueMad: baseVolume + txVolume,
      totalSalesCount: baseSalesCount + activeDeals.length,
      activeClientsCount: state.clients.length + 36,
      netProfitMad: baseProfit + txProfit,
    };
  }, [state.transactions, state.clients.length]);

  const handleFilterCategoryFromChart = (category: PropertyCategory) => {
    setPropCategoryFilter(category);
    setActiveSection('properties');
  };

  const requireAdminOrRun = (action: () => void) => {
    if (!authToken) {
      setShowAuthModal(true);
      return;
    }
    action();
  };

  const handleTopBarPrimaryAction = () => {
    switch (activeSection) {
      case 'dashboard':
      case 'sales':
        requireAdminOrRun(() => {
          setSalePreselectProp(null);
          setShowNewSaleModal(true);
        });
        break;
      case 'properties':
        requireAdminOrRun(() => setShowNewPropertyModal(true));
        break;
      case 'clients':
        requireAdminOrRun(() => setShowNewClientModal(true));
        break;
      case 'agents':
        requireAdminOrRun(() => setShowNewAgentModal(true));
        break;
      case 'reports':
        exportToCsv(
          'immo-luxe-transactions-2026.csv',
          state.transactions.map((t) => ({
            Reference: t.reference,
            Bien: t.propertyTitle,
            Typologie: t.category,
            Ville: t.city,
            Client: t.clientName,
            Agent: t.agentName,
            Date: t.date,
            Statut: t.status,
            [`Montant_${state.settings.currencyLabel}`]: t.amountMad,
            [`Commission_${state.settings.currencyLabel}`]: t.commissionMad,
          }))
        );
        break;
      case 'settings':
        setActiveSection('dashboard');
        break;
    }
  };

  /* --- CRUD Handlers --- */
  const handleCreateProperty = async (
    payload: Omit<
      Property,
      'id' | 'views' | 'inquiries' | 'createdAt' | 'reference'
    >
  ): Promise<boolean> => {
    const created = await apiMutate<Property>('/api/properties', 'POST', payload);
    if (!created) return false;
    await fetchDashboardData(authToken);
    showToast('Bien immobilier ajouté.');
    return true;
  };

  const handleUpdateProperty = async (
    id: string,
    payload: Partial<Property>
  ): Promise<boolean> => {
    const updated = await apiMutate<Property>(
      `/api/properties/${id}`,
      'PUT',
      payload
    );
    if (!updated) return false;
    await fetchDashboardData(authToken);
    setSelectedProperty(updated);
    showToast('Bien immobilier mis à jour.');
    return true;
  };

  const handleDeleteProperty = async (id: string): Promise<boolean> => {
    const res = await apiMutate<{ deletedId: string }>(
      `/api/properties/${id}`,
      'DELETE'
    );
    if (!res) return false;
    await fetchDashboardData(authToken);
    showToast('Bien immobilier supprimé.');
    return true;
  };

  const handleCreateSale = async (payload: {
    propertyId: string;
    clientId: string;
    agentId: string;
    amountMad: number;
    status: TransactionStatus;
  }): Promise<boolean> => {
    const created = await apiMutate<Transaction>(
      '/api/transactions',
      'POST',
      payload
    );
    if (!created) return false;
    await fetchDashboardData(authToken);
    showToast('Transaction enregistrée.');
    return true;
  };

  const handleUpdateTransaction = async (
    id: string,
    payload: {
      status: TransactionStatus;
      amountMad: number;
      clientId: string;
      agentId: string;
    }
  ): Promise<boolean> => {
    const updated = await apiMutate<Transaction>(
      `/api/transactions/${id}`,
      'PUT',
      payload
    );
    if (!updated) return false;
    await fetchDashboardData(authToken);
    setSelectedTransaction(updated);
    showToast('Transaction mise à jour.');
    return true;
  };

  const handleDeleteTransaction = async (id: string): Promise<boolean> => {
    const res = await apiMutate<{ deletedId: string }>(
      `/api/transactions/${id}`,
      'DELETE'
    );
    if (!res) return false;
    await fetchDashboardData(authToken);
    showToast('Transaction supprimée.');
    return true;
  };

  const handleCreateClient = async (
    payload: Omit<Client, 'id' | 'lastContact' | 'activeRequests'>
  ): Promise<boolean> => {
    const created = await apiMutate<Client>('/api/clients', 'POST', payload);
    if (!created) return false;
    await fetchDashboardData(authToken);
    showToast('Dossier client créé.');
    return true;
  };

  const handleUpdateClient = async (
    id: string,
    payload: Partial<Client>
  ): Promise<boolean> => {
    const updated = await apiMutate<Client>(
      `/api/clients/${id}`,
      'PUT',
      payload
    );
    if (!updated) return false;
    await fetchDashboardData(authToken);
    setSelectedClient(updated);
    showToast('Dossier client mis à jour.');
    return true;
  };

  const handleDeleteClient = async (id: string): Promise<boolean> => {
    const res = await apiMutate<{ deletedId: string }>(
      `/api/clients/${id}`,
      'DELETE'
    );
    if (!res) return false;
    await fetchDashboardData(authToken);
    showToast('Dossier client supprimé.');
    return true;
  };

  const handleCreateAgent = async (
    payload: Omit<
      Agent,
      | 'id'
      | 'activeListings'
      | 'closedDeals'
      | 'totalVolumeMad'
      | 'commissionEarnedMad'
      | 'conversionRate'
    >
  ): Promise<boolean> => {
    const created = await apiMutate<Agent>('/api/agents', 'POST', payload);
    if (!created) return false;
    await fetchDashboardData(authToken);
    showToast('Conseiller ajouté.');
    return true;
  };

  const handleUpdateAgent = async (
    id: string,
    payload: Partial<Agent>
  ): Promise<boolean> => {
    const updated = await apiMutate<Agent>(`/api/agents/${id}`, 'PUT', payload);
    if (!updated) return false;
    await fetchDashboardData(authToken);
    setSelectedAgent(updated);
    showToast('Conseiller mis à jour.');
    return true;
  };

  const handleDeleteAgent = async (id: string): Promise<boolean> => {
    const res = await apiMutate<{ deletedId: string }>(
      `/api/agents/${id}`,
      'DELETE'
    );
    if (!res) return false;
    await fetchDashboardData(authToken);
    showToast('Conseiller supprimé.');
    return true;
  };

  const handleSaveSettings = async (
    next: AgencySettings
  ): Promise<boolean> => {
    const updated = await apiMutate<AgencySettings>(
      '/api/settings',
      'PUT',
      next
    );
    if (!updated) return false;
    await fetchDashboardData(authToken);
    showToast('Paramètres enregistrés.');
    return true;
  };

  const handleResetDemoData = async (): Promise<boolean> => {
    const reset = await apiMutate<DashboardState>('/api/reset', 'POST');
    if (!reset) return false;
    setState(reset);
    showToast('Données de démonstration réinitialisées.');
    return true;
  };

  const currencyLabel = state.settings.currencyLabel;
  const isAdmin = Boolean(authToken);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0B1D36]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        agencyName={state.settings.agencyName}
        directorName={state.settings.directorName}
        adminUsername={adminUsername}
        onOpenAuthModal={() => setShowAuthModal(true)}
        onLogout={() => {
          setAuthToken(null);
          setAdminUsername(null);
          showToast('Session administrateur fermée.');
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={handleTopBarPrimaryAction}
        />

        <main className="mx-auto w-full max-w-[1380px] flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          {!isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600">
              <span>
                Mode consultation actif. Connectez-vous en tant qu’administrateur pour créer, modifier ou supprimer des données.
              </span>
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="font-semibold text-[#0B1D36] underline underline-offset-4 hover:text-[#A47E1B]"
              >
                {needsAdminSetup
                  ? 'Configurer le compte administrateur'
                  : 'Connexion Administrateur'}
              </button>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1D36] sm:text-3xl">
                    Pilotage commercial & patrimoine
                  </h2>
                  <p className="text-sm text-slate-500">
                    Vue consolidée des mandats villas, appartements, studios et terrains au Maroc
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>
                    {state.properties.filter((p) => p.status === 'Disponible').length}{' '}
                    biens disponibles
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Devise : {currencyLabel}</span>
                </div>
              </div>

              <KpiStrip
                totalRevenueMad={kpiMetrics.totalRevenueMad}
                totalSalesCount={kpiMetrics.totalSalesCount}
                activeClientsCount={kpiMetrics.activeClientsCount}
                netProfitMad={kpiMetrics.netProfitMad}
                currencyLabel={currencyLabel}
                quarterlyTargetMad={state.settings.quarterlyTargetMad}
              />

              <InteractiveCharts
                monthlyData={MONTHLY_PERFORMANCE}
                properties={state.properties}
                currencyLabel={currencyLabel}
                onFilterByCategory={handleFilterCategoryFromChart}
              />

              <TransactionsTable
                transactions={filteredTransactions}
                currencyLabel={currencyLabel}
                limit={5}
                onViewAll={() => setActiveSection('sales')}
                onSelectTransaction={setSelectedTransaction}
              />

              <PopularProperties
                properties={filteredProperties}
                currencyLabel={currencyLabel}
                onViewAll={() => {
                  setPropCategoryFilter('Tous');
                  setActiveSection('properties');
                }}
                onSelectProperty={setSelectedProperty}
              />
            </>
          )}

          {activeSection === 'properties' && (
            <PropertiesView
              properties={filteredProperties}
              agents={state.agents}
              currencyLabel={currencyLabel}
              selectedCategory={propCategoryFilter}
              onSelectCategory={setPropCategoryFilter}
              selectedCity={propCityFilter}
              onSelectCity={setPropCityFilter}
              selectedStatus={propStatusFilter}
              onSelectStatus={setPropStatusFilter}
              onOpenNewProperty={() =>
                requireAdminOrRun(() => setShowNewPropertyModal(true))
              }
              onSelectProperty={setSelectedProperty}
            />
          )}

          {activeSection === 'sales' && (
            <SalesView
              transactions={filteredTransactions}
              currencyLabel={currencyLabel}
              onSelectTransaction={setSelectedTransaction}
            />
          )}

          {activeSection === 'clients' && (
            <ClientsView
              clients={filteredClients}
              agents={state.agents}
              currencyLabel={currencyLabel}
              onSelectClient={setSelectedClient}
            />
          )}

          {activeSection === 'agents' && (
            <AgentsView
              agents={filteredAgents}
              currencyLabel={currencyLabel}
              onSelectAgent={setSelectedAgent}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView
              properties={state.properties}
              transactions={state.transactions}
              monthlyData={MONTHLY_PERFORMANCE}
              currencyLabel={currencyLabel}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={state.settings}
              isAdmin={isAdmin}
              onSaveSettings={handleSaveSettings}
              onResetDemoData={handleResetDemoData}
              onRequireAuth={() => setShowAuthModal(true)}
            />
          )}
        </main>
      </div>

      {/* Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 rounded-lg border border-[#C69C2B]/40 bg-[#0B1D36] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      {showAuthModal && (
        <AdminAuthModal
          needsSetup={needsAdminSetup}
          onClose={() => setShowAuthModal(false)}
          onSuccess={(token, user) => {
            setAuthToken(token);
            setAdminUsername(user);
            setNeedsAdminSetup(false);
            showToast(`Connecté en tant que ${user}.`);
          }}
        />
      )}

      {selectedProperty && (
        <PropertyDetailModal
          property={selectedProperty}
          agents={state.agents}
          isAdmin={isAdmin}
          currencyLabel={currencyLabel}
          onClose={() => setSelectedProperty(null)}
          onUpdate={handleUpdateProperty}
          onDelete={handleDeleteProperty}
          onSellProperty={(prop) => {
            setSalePreselectProp(prop);
            setShowNewSaleModal(true);
          }}
          onRequireAuth={() => setShowAuthModal(true)}
        />
      )}

      {selectedTransaction && (
        <TransactionDetailModal
          transaction={selectedTransaction}
          clients={state.clients}
          agents={state.agents}
          isAdmin={isAdmin}
          currencyLabel={currencyLabel}
          onClose={() => setSelectedTransaction(null)}
          onUpdate={handleUpdateTransaction}
          onDelete={handleDeleteTransaction}
          onRequireAuth={() => setShowAuthModal(true)}
        />
      )}

      {selectedClient && (
        <ClientDetailModal
          client={selectedClient}
          agents={state.agents}
          isAdmin={isAdmin}
          currencyLabel={currencyLabel}
          onClose={() => setSelectedClient(null)}
          onUpdate={handleUpdateClient}
          onDelete={handleDeleteClient}
          onRequireAuth={() => setShowAuthModal(true)}
        />
      )}

      {selectedAgent && (
        <AgentDetailModal
          agent={selectedAgent}
          isAdmin={isAdmin}
          onClose={() => setSelectedAgent(null)}
          onUpdate={handleUpdateAgent}
          onDelete={handleDeleteAgent}
          onRequireAuth={() => setShowAuthModal(true)}
        />
      )}

      {showNewPropertyModal && (
        <NewPropertyModal
          agents={state.agents}
          currencyLabel={currencyLabel}
          onClose={() => setShowNewPropertyModal(false)}
          onCreate={handleCreateProperty}
        />
      )}

      {showNewSaleModal && (
        <NewSaleModal
          properties={state.properties}
          clients={state.clients}
          agents={state.agents}
          defaultCommissionRate={state.settings.defaultCommissionRate}
          currencyLabel={currencyLabel}
          preselectedProperty={salePreselectProp}
          onClose={() => {
            setShowNewSaleModal(false);
            setSalePreselectProp(null);
          }}
          onCreateSale={handleCreateSale}
        />
      )}

      {showNewClientModal && (
        <NewClientModal
          agents={state.agents}
          currencyLabel={currencyLabel}
          onClose={() => setShowNewClientModal(false)}
          onCreateClient={handleCreateClient}
        />
      )}

      {showNewAgentModal && (
        <NewAgentModal
          onClose={() => setShowNewAgentModal(false)}
          onCreateAgent={handleCreateAgent}
        />
      )}
    </div>
  );
}
