export type NavSection =
  | 'dashboard'
  | 'properties'
  | 'sales'
  | 'clients'
  | 'agents'
  | 'reports'
  | 'settings';

export type PropertyCategory = 'Villa' | 'Appartement' | 'Studio' | 'Terrain';

export type PropertyStatus = 'Disponible' | 'Sous offre' | 'Vendu';

export type TransactionStatus =
  | 'Acte signé'
  | 'Compromis'
  | 'En négociation'
  | 'Annulée';

export interface Property {
  id: string;
  reference: string;
  title: string;
  category: PropertyCategory;
  city: 'Casablanca' | 'Marrakech' | 'Rabat' | 'Tanger';
  district: string;
  priceMad: number;
  surfaceM2: number;
  rooms?: number;
  status: PropertyStatus;
  views: number;
  inquiries: number;
  featured: boolean;
  imageUrl?: string;
  agentId: string;
  createdAt: string;
  description: string;
}

export interface Transaction {
  id: string;
  reference: string;
  propertyId: string;
  propertyTitle: string;
  category: PropertyCategory;
  city: string;
  clientId: string;
  clientName: string;
  agentId: string;
  agentName: string;
  amountMad: number;
  commissionMad: number;
  netProfitMad: number;
  date: string;
  status: TransactionStatus;
}

export interface Client {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  clientType: 'Acquéreur' | 'Investisseur' | 'Vendeur';
  preferredCategory: PropertyCategory;
  budgetMad: number;
  assignedAgentId: string;
  lastContact: string;
  activeRequests: number;
}

export interface Agent {
  id: string;
  fullName: string;
  role: string;
  city: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  activeListings: number;
  closedDeals: number;
  totalVolumeMad: number;
  commissionEarnedMad: number;
  conversionRate: number;
}

export interface MonthlyPerformance {
  month: string;
  shortMonth: string;
  revenueMad: number;
  profitMad: number;
  salesCount: number;
  villasMad: number;
  appartementsMad: number;
  studiosMad: number;
  terrainsMad: number;
}

export interface AgencySettings {
  agencyName: string;
  directorName: string;
  headquarters: string;
  email: string;
  phone: string;
  defaultCommissionRate: number;
  currencyLabel: 'MAD' | 'DH';
  taxRatePercent: number;
  quarterlyTargetMad: number;
}
