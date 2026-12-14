import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  INITIAL_AGENTS,
  INITIAL_CLIENTS,
  INITIAL_PROPERTIES,
  INITIAL_SETTINGS,
  INITIAL_TRANSACTIONS,
} from './src/data/initialData.ts';
import type {
  AgencySettings,
  Agent,
  Client,
  Property,
  PropertyCategory,
  PropertyStatus,
  Transaction,
  TransactionStatus,
} from './src/types.ts';

interface AdminCredential {
  username: string;
  salt: string;
  passwordHash: string;
  claimedAt: string;
}

interface ServerStore {
  properties: Property[];
  transactions: Transaction[];
  clients: Client[];
  agents: Agent[];
  settings: AgencySettings;
  adminCredential: AdminCredential | null;
}

interface AuthRequest extends Request {
  adminUser?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Chemin de stockage invalide.');
}

const VALID_CATEGORIES = new Set<PropertyCategory>([
  'Villa',
  'Appartement',
  'Studio',
  'Terrain',
]);
const VALID_CITIES = new Set(['Casablanca', 'Marrakech', 'Rabat', 'Tanger']);
const VALID_PROP_STATUSES = new Set<PropertyStatus>([
  'Disponible',
  'Sous offre',
  'Vendu',
]);
const VALID_TX_STATUSES = new Set<TransactionStatus>([
  'Acte signé',
  'Compromis',
  'En négociation',
  'Annulée',
]);
const VALID_CLIENT_TYPES = new Set(['Acquéreur', 'Investisseur', 'Vendeur']);

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureStore(): ServerStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerStore>;
      if (
        Array.isArray(parsed.properties) &&
        Array.isArray(parsed.transactions) &&
        Array.isArray(parsed.clients) &&
        Array.isArray(parsed.agents) &&
        parsed.settings
      ) {
        return {
          properties: parsed.properties,
          transactions: parsed.transactions,
          clients: parsed.clients,
          agents: parsed.agents,
          settings: parsed.settings,
          adminCredential: parsed.adminCredential ?? null,
        };
      }
    } catch {
      // Re-seed if corrupted
    }
  }
  const initial: ServerStore = {
    properties: structuredClone(INITIAL_PROPERTIES),
    transactions: structuredClone(INITIAL_TRANSACTIONS),
    clients: structuredClone(INITIAL_CLIENTS),
    agents: structuredClone(INITIAL_AGENTS),
    settings: structuredClone(INITIAL_SETTINGS),
    adminCredential: null,
  };
  saveStore(initial);
  return initial;
}

function saveStore(store: ServerStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = path.resolve(DATA_DIR, `store.${process.pid}.tmp`);
  if (!tempPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Chemin temporaire invalide.');
  }
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

let store: ServerStore = ensureStore();

function sha256Equal(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyScryptPassword(
  password: string,
  salt: string,
  expectedHex: string
): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signSessionToken(username: string): string {
  const payload = {
    sub: username,
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): { username: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { sub?: string; role?: string; exp?: number };
    if (
      typeof parsed.sub !== 'string' ||
      parsed.role !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return { username: parsed.sub };
  } catch {
    return null;
  }
}

function extractBearerUser(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  const verified = verifySessionToken(token);
  return verified ? verified.username : null;
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  const username = extractBearerUser(req);
  if (!username) {
    res.status(401).json({ error: 'Authentification administrateur requise.' });
    return;
  }
  req.adminUser = username;
  next();
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanPositiveNumber(value: unknown): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num);
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  return `${local.slice(0, 2)}***@${domain}`;
}

function maskPhone(phone: string): string {
  if (phone.length < 6) return '***';
  return `${phone.slice(0, 6)} ** ** **`;
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (!envPass) return null;
  const envUser = process.env.ADMIN_USERNAME?.trim() || 'selly';
  return { username: envUser, password: envPass };
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    return false;
  }
  return entry.count >= 15;
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return;
  }
  entry.count += 1;
}

function clearAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  /* --- Auth Routes --- */
  app.get('/api/auth/status', (req, res) => {
    const envCreds = getEnvAdminCredentials();
    const configuredViaEnv = Boolean(envCreds);
    const needsSetup = !configuredViaEnv && !store.adminCredential;
    const authenticatedUser = extractBearerUser(req);
    res.json({
      configuredViaEnv,
      needsSetup,
      authenticated: Boolean(authenticatedUser),
      username: authenticatedUser,
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    const envCreds = getEnvAdminCredentials();
    if (envCreds || store.adminCredential) {
      res.status(403).json({
        error: 'Le compte administrateur est déjà configuré.',
      });
      return;
    }

    const username = cleanString(req.body?.username, 40);
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (username.length < 2 || password.length < 6 || password.length > 128) {
      res.status(400).json({
        error:
          "Identifiant (min. 2 caractères) et mot de passe (min. 6 caractères) requis.",
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPasswordScrypt(password, salt);

    store.adminCredential = {
      username,
      salt,
      passwordHash,
      claimedAt: new Date().toISOString(),
    };
    saveStore(store);

    const token = signSessionToken(username);
    res.status(201).json({
      token,
      user: { username, role: 'admin' },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(ip)) {
      res.status(429).json({
        error: 'Trop de tentatives. Réessayez dans quelques minutes.',
      });
      return;
    }

    const username = cleanString(req.body?.username, 40);
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const userOk = sha256Equal(
        username.toLowerCase(),
        envCreds.username.toLowerCase()
      );
      const passOk = sha256Equal(password, envCreds.password);
      if (!userOk || !passOk) {
        recordFailedAttempt(ip);
        res.status(401).json({ error: 'Identifiants administrateur invalides.' });
        return;
      }
      clearAttempts(ip);
      const token = signSessionToken(envCreds.username);
      res.json({ token, user: { username: envCreds.username, role: 'admin' } });
      return;
    }

    if (!store.adminCredential) {
      res.status(403).json({
        error: "Aucun administrateur configuré. Veuillez d'abord créer le compte.",
        needsSetup: true,
      });
      return;
    }

    const userOk = sha256Equal(
      username.toLowerCase(),
      store.adminCredential.username.toLowerCase()
    );
    const passOk = verifyScryptPassword(
      password,
      store.adminCredential.salt,
      store.adminCredential.passwordHash
    );

    if (!userOk || !passOk) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'Identifiants administrateur invalides.' });
      return;
    }

    clearAttempts(ip);
    const token = signSessionToken(store.adminCredential.username);
    res.json({
      token,
      user: { username: store.adminCredential.username, role: 'admin' },
    });
  });

  /* --- Dashboard Snapshot --- */
  app.get('/api/dashboard', (req, res) => {
    const isAdmin = Boolean(extractBearerUser(req));
    res.json({
      properties: store.properties,
      transactions: store.transactions,
      clients: isAdmin
        ? store.clients
        : store.clients.map((c) => ({
            ...c,
            email: maskEmail(c.email),
            phone: maskPhone(c.phone),
          })),
      agents: isAdmin
        ? store.agents
        : store.agents.map((a) => ({
            ...a,
            email: maskEmail(a.email),
            phone: maskPhone(a.phone),
          })),
      settings: store.settings,
    });
  });

  /* --- Properties CRUD --- */
  app.post('/api/properties', requireAdmin, (req, res) => {
    const title = cleanString(req.body?.title, 120);
    const category = req.body?.category as PropertyCategory;
    const city = req.body?.city as Property['city'];
    const district = cleanString(req.body?.district, 80);
    const priceMad = cleanPositiveNumber(req.body?.priceMad);
    const surfaceM2 = cleanPositiveNumber(req.body?.surfaceM2);
    const rooms =
      category === 'Terrain'
        ? undefined
        : cleanPositiveNumber(req.body?.rooms) ?? 1;
    const status = (req.body?.status ?? 'Disponible') as PropertyStatus;
    const agentId = cleanString(req.body?.agentId, 40);
    const description = cleanString(req.body?.description, 600);

    if (
      !title ||
      !VALID_CATEGORIES.has(category) ||
      !VALID_CITIES.has(city) ||
      !priceMad ||
      !surfaceM2 ||
      !VALID_PROP_STATUSES.has(status)
    ) {
      res.status(400).json({ error: 'Données du bien immobilier invalides.' });
      return;
    }

    const prefix = category.slice(0, 3).toUpperCase();
    const cityCode = city.slice(0, 3).toUpperCase();
    const rand = Math.floor(100 + Math.random() * 899);

    const created: Property = {
      id: `prop-${Date.now()}`,
      reference: `${prefix}-${cityCode}-${rand}`,
      title,
      category,
      city,
      district: district || 'Centre',
      priceMad,
      surfaceM2,
      rooms,
      status,
      views: 1,
      inquiries: 0,
      featured: true,
      agentId: store.agents.some((a) => a.id === agentId)
        ? agentId
        : store.agents[0]?.id ?? 'ag-1',
      createdAt: new Date().toISOString().slice(0, 10),
      description:
        description ||
        'Bien d’exception sélectionné par IMMO Luxe avec prestations haut de gamme.',
    };

    store.properties = [created, ...store.properties];
    store.agents = store.agents.map((a) =>
      a.id === created.agentId
        ? { ...a, activeListings: a.activeListings + 1 }
        : a
    );
    saveStore(store);
    res.status(201).json(created);
  });

  app.put('/api/properties/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 60);
    const idx = store.properties.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Bien introuvable.' });
      return;
    }

    const current = store.properties[idx];
    const title =
      req.body?.title !== undefined
        ? cleanString(req.body.title, 120)
        : current.title;
    const category = (req.body?.category ?? current.category) as PropertyCategory;
    const city = (req.body?.city ?? current.city) as Property['city'];
    const district =
      req.body?.district !== undefined
        ? cleanString(req.body.district, 80)
        : current.district;
    const priceMad =
      req.body?.priceMad !== undefined
        ? cleanPositiveNumber(req.body.priceMad)
        : current.priceMad;
    const surfaceM2 =
      req.body?.surfaceM2 !== undefined
        ? cleanPositiveNumber(req.body.surfaceM2)
        : current.surfaceM2;
    const status = (req.body?.status ?? current.status) as PropertyStatus;
    const agentId =
      req.body?.agentId !== undefined
        ? cleanString(req.body.agentId, 40)
        : current.agentId;
    const description =
      req.body?.description !== undefined
        ? cleanString(req.body.description, 600)
        : current.description;
    const rooms =
      category === 'Terrain'
        ? undefined
        : req.body?.rooms !== undefined
        ? cleanPositiveNumber(req.body.rooms) ?? 1
        : current.rooms;

    if (
      !title ||
      !VALID_CATEGORIES.has(category) ||
      !VALID_CITIES.has(city) ||
      !priceMad ||
      !surfaceM2 ||
      !VALID_PROP_STATUSES.has(status)
    ) {
      res.status(400).json({ error: 'Données de mise à jour invalides.' });
      return;
    }

    const updated: Property = {
      ...current,
      title,
      category,
      city,
      district: district || current.district,
      priceMad,
      surfaceM2,
      rooms,
      status,
      agentId: store.agents.some((a) => a.id === agentId)
        ? agentId
        : current.agentId,
      description,
    };

    store.properties[idx] = updated;
    saveStore(store);
    res.json(updated);
  });

  app.delete('/api/properties/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 60);
    const exists = store.properties.some((p) => p.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Bien introuvable.' });
      return;
    }
    store.properties = store.properties.filter((p) => p.id !== id);
    saveStore(store);
    res.json({ deletedId: id });
  });

  /* --- Transactions (Ventes) CRUD --- */
  app.post('/api/transactions', requireAdmin, (req, res) => {
    const propertyId = cleanString(req.body?.propertyId, 60);
    const clientId = cleanString(req.body?.clientId, 60);
    const agentId = cleanString(req.body?.agentId, 60);
    const amountMad = cleanPositiveNumber(req.body?.amountMad);
    const status = (req.body?.status ?? 'Acte signé') as TransactionStatus;

    const property = store.properties.find((p) => p.id === propertyId);
    const client = store.clients.find((c) => c.id === clientId);
    const agent = store.agents.find((a) => a.id === agentId);

    if (
      !property ||
      !client ||
      !agent ||
      !amountMad ||
      !VALID_TX_STATUSES.has(status)
    ) {
      res.status(400).json({ error: 'Données de transaction invalides.' });
      return;
    }

    const commissionRate = store.settings.defaultCommissionRate / 100;
    const commissionMad = Math.round(amountMad * commissionRate);
    const netProfitMad = Math.round(commissionMad * 0.8);
    const nextNum = 90 + store.transactions.length;

    const created: Transaction = {
      id: `tx-${Date.now()}`,
      reference: `VTE-2026-0${nextNum}`,
      propertyId: property.id,
      propertyTitle: property.title,
      category: property.category,
      city: property.city,
      clientId: client.id,
      clientName: client.fullName,
      agentId: agent.id,
      agentName: agent.fullName,
      amountMad,
      commissionMad,
      netProfitMad,
      date: new Date().toISOString().slice(0, 10),
      status,
    };

    const nextPropStatus: PropertyStatus =
      status === 'Acte signé'
        ? 'Vendu'
        : status === 'Annulée'
        ? 'Disponible'
        : 'Sous offre';

    store.transactions = [created, ...store.transactions];
    store.properties = store.properties.map((p) =>
      p.id === property.id ? { ...p, status: nextPropStatus } : p
    );
    if (status === 'Acte signé') {
      store.agents = store.agents.map((a) =>
        a.id === agent.id
          ? {
              ...a,
              closedDeals: a.closedDeals + 1,
              totalVolumeMad: a.totalVolumeMad + amountMad,
              commissionEarnedMad: a.commissionEarnedMad + commissionMad,
            }
          : a
      );
    }
    saveStore(store);
    res.status(201).json(created);
  });

  app.put('/api/transactions/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 60);
    const idx = store.transactions.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Transaction introuvable.' });
      return;
    }

    const current = store.transactions[idx];
    const status = (req.body?.status ?? current.status) as TransactionStatus;
    const amountMad =
      req.body?.amountMad !== undefined
        ? cleanPositiveNumber(req.body.amountMad)
        : current.amountMad;
    const clientId =
      req.body?.clientId !== undefined
        ? cleanString(req.body.clientId, 60)
        : current.clientId;
    const agentId =
      req.body?.agentId !== undefined
        ? cleanString(req.body.agentId, 60)
        : current.agentId;

    if (!VALID_TX_STATUSES.has(status) || !amountMad) {
      res.status(400).json({ error: 'Données de transaction invalides.' });
      return;
    }

    const client = store.clients.find((c) => c.id === clientId);
    const agent = store.agents.find((a) => a.id === agentId);
    const commissionRate = store.settings.defaultCommissionRate / 100;
    const commissionMad = Math.round(amountMad * commissionRate);
    const netProfitMad = Math.round(commissionMad * 0.8);

    const updated: Transaction = {
      ...current,
      status,
      amountMad,
      commissionMad,
      netProfitMad,
      clientId: client ? client.id : current.clientId,
      clientName: client ? client.fullName : current.clientName,
      agentId: agent ? agent.id : current.agentId,
      agentName: agent ? agent.fullName : current.agentName,
    };

    store.transactions[idx] = updated;
    saveStore(store);
    res.json(updated);
  });

  app.delete('/api/transactions/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 60);
    const exists = store.transactions.some((t) => t.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Transaction introuvable.' });
      return;
    }
    store.transactions = store.transactions.filter((t) => t.id !== id);
    saveStore(store);
    res.json({ deletedId: id });
  });

  /* --- Clients CRUD --- */
  app.post('/api/clients', requireAdmin, (req, res) => {
    const fullName = cleanString(req.body?.fullName, 100);
    const email = cleanString(req.body?.email, 120);
    const phone = cleanString(req.body?.phone, 40);
    const city = cleanString(req.body?.city, 60);
    const clientType = req.body?.clientType as Client['clientType'];
    const preferredCategory = req.body?.preferredCategory as PropertyCategory;
    const budgetMad = cleanPositiveNumber(req.body?.budgetMad);
    const assignedAgentId = cleanString(req.body?.assignedAgentId, 40);

    if (
      !fullName ||
      !email ||
      !phone ||
      !VALID_CLIENT_TYPES.has(clientType) ||
      !VALID_CATEGORIES.has(preferredCategory) ||
      !budgetMad
    ) {
      res.status(400).json({ error: 'Données client invalides.' });
      return;
    }

    const created: Client = {
      id: `cl-${Date.now()}`,
      fullName,
      email,
      phone,
      city: city || 'Casablanca',
      clientType,
      preferredCategory,
      budgetMad,
      assignedAgentId: store.agents.some((a) => a.id === assignedAgentId)
        ? assignedAgentId
        : store.agents[0]?.id ?? 'ag-1',
      lastContact: new Date().toISOString().slice(0, 10),
      activeRequests: 1,
    };

    store.clients = [created, ...store.clients];
    saveStore(store);
    res.status(201).json(created);
  });

  app.put('/api/clients/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 60);
    const idx = store.clients.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Client introuvable.' });
      return;
    }

    const current = store.clients[idx];
    const fullName =
      req.body?.fullName !== undefined
        ? cleanString(req.body.fullName, 100)
        : current.fullName;
    const email =
      req.body?.email !== undefined
        ? cleanString(req.body.email, 120)
        : current.email;
    const phone =
      req.body?.phone !== undefined
        ? cleanString(req.body.phone, 40)
        : current.phone;
    const city =
      req.body?.city !== undefined
        ? cleanString(req.body.city, 60)
        : current.city;
    const clientType = (req.body?.clientType ??
      current.clientType) as Client['clientType'];
    const preferredCategory = (req.body?.preferredCategory ??
      current.preferredCategory) as PropertyCategory;
    const budgetMad =
      req.body?.budgetMad !== undefined
        ? cleanPositiveNumber(req.body.budgetMad)
        : current.budgetMad;
    const assignedAgentId =
      req.body?.assignedAgentId !== undefined
        ? cleanString(req.body.assignedAgentId, 40)
        : current.assignedAgentId;

    if (
      !fullName ||
      !email ||
      !phone ||
      !VALID_CLIENT_TYPES.has(clientType) ||
      !VALID_CATEGORIES.has(preferredCategory) ||
      !budgetMad
    ) {
      res.status(400).json({ error: 'Données client invalides.' });
      return;
    }

    const updated: Client = {
      ...current,
      fullName,
      email,
      phone,
      city: city || current.city,
      clientType,
      preferredCategory,
      budgetMad,
      assignedAgentId: store.agents.some((a) => a.id === assignedAgentId)
        ? assignedAgentId
        : current.assignedAgentId,
    };

    store.clients[idx] = updated;
    saveStore(store);
    res.json(updated);
  });

  app.delete('/api/clients/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 60);
    const exists = store.clients.some((c) => c.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Client introuvable.' });
      return;
    }
    store.clients = store.clients.filter((c) => c.id !== id);
    saveStore(store);
    res.json({ deletedId: id });
  });

  /* --- Agents CRUD --- */
  app.post('/api/agents', requireAdmin, (req, res) => {
    const fullName = cleanString(req.body?.fullName, 100);
    const role = cleanString(req.body?.role, 100);
    const city = cleanString(req.body?.city, 60);
    const email = cleanString(req.body?.email, 120);
    const phone = cleanString(req.body?.phone, 40);

    if (!fullName || !role || !email || !phone) {
      res.status(400).json({ error: 'Données conseiller invalides.' });
      return;
    }

    const created: Agent = {
      id: `ag-${Date.now()}`,
      fullName,
      role,
      city: city || 'Casablanca',
      email,
      phone,
      activeListings: 0,
      closedDeals: 0,
      totalVolumeMad: 0,
      commissionEarnedMad: 0,
      conversionRate: 25,
    };

    store.agents = [...store.agents, created];
    saveStore(store);
    res.status(201).json(created);
  });

  app.put('/api/agents/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 60);
    const idx = store.agents.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Conseiller introuvable.' });
      return;
    }

    const current = store.agents[idx];
    const fullName =
      req.body?.fullName !== undefined
        ? cleanString(req.body.fullName, 100)
        : current.fullName;
    const role =
      req.body?.role !== undefined
        ? cleanString(req.body.role, 100)
        : current.role;
    const city =
      req.body?.city !== undefined
        ? cleanString(req.body.city, 60)
        : current.city;
    const email =
      req.body?.email !== undefined
        ? cleanString(req.body.email, 120)
        : current.email;
    const phone =
      req.body?.phone !== undefined
        ? cleanString(req.body.phone, 40)
        : current.phone;
    const conversionRate =
      req.body?.conversionRate !== undefined
        ? Math.min(100, Math.max(1, Number(req.body.conversionRate) || current.conversionRate))
        : current.conversionRate;

    if (!fullName || !role || !email || !phone) {
      res.status(400).json({ error: 'Données conseiller invalides.' });
      return;
    }

    const updated: Agent = {
      ...current,
      fullName,
      role,
      city: city || current.city,
      email,
      phone,
      conversionRate,
    };

    store.agents[idx] = updated;
    saveStore(store);
    res.json(updated);
  });

  app.delete('/api/agents/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 60);
    const exists = store.agents.some((a) => a.id === id);
    if (!exists) {
      res.status(404).json({ error: 'Conseiller introuvable.' });
      return;
    }
    if (store.agents.length <= 1) {
      res.status(400).json({
        error: "Impossible de supprimer le dernier conseiller de l'agence.",
      });
      return;
    }
    store.agents = store.agents.filter((a) => a.id !== id);
    saveStore(store);
    res.json({ deletedId: id });
  });

  /* --- Settings & Reset --- */
  app.put('/api/settings', requireAdmin, (req, res) => {
    const agencyName = cleanString(req.body?.agencyName, 80);
    const directorName = cleanString(req.body?.directorName, 80);
    const headquarters = cleanString(req.body?.headquarters, 150);
    const email = cleanString(req.body?.email, 120);
    const phone = cleanString(req.body?.phone, 40);
    const currencyLabel = req.body?.currencyLabel === 'DH' ? 'DH' : 'MAD';
    const defaultCommissionRate = Number(req.body?.defaultCommissionRate);
    const quarterlyTargetMad = cleanPositiveNumber(req.body?.quarterlyTargetMad);

    if (
      !agencyName ||
      !directorName ||
      !headquarters ||
      !email ||
      !phone ||
      !Number.isFinite(defaultCommissionRate) ||
      defaultCommissionRate < 1 ||
      defaultCommissionRate > 15 ||
      !quarterlyTargetMad
    ) {
      res.status(400).json({ error: 'Paramètres invalides.' });
      return;
    }

    store.settings = {
      ...store.settings,
      agencyName,
      directorName,
      headquarters,
      email,
      phone,
      currencyLabel,
      defaultCommissionRate,
      quarterlyTargetMad,
    };
    saveStore(store);
    res.json(store.settings);
  });

  app.post('/api/reset', requireAdmin, (_req, res) => {
    store = {
      properties: structuredClone(INITIAL_PROPERTIES),
      transactions: structuredClone(INITIAL_TRANSACTIONS),
      clients: structuredClone(INITIAL_CLIENTS),
      agents: structuredClone(INITIAL_AGENTS),
      settings: structuredClone(INITIAL_SETTINGS),
      adminCredential: store.adminCredential,
    };
    saveStore(store);
    res.json({
      properties: store.properties,
      transactions: store.transactions,
      clients: store.clients,
      agents: store.agents,
      settings: store.settings,
    });
  });

  /* --- Vite Middleware / Static Serving --- */
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IMMO Luxe server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start IMMO Luxe server:', err);
  process.exit(1);
});
