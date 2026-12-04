import {
  GridFSBucket,
  MongoClient,
  ObjectId as ObjectIdCtor,
  type Collection,
  type Db,
  type ObjectId,
} from 'mongodb';
import type {
  AppId,
  CaptainStatus,
  FileKind,
  IdType,
  JobStatus,
  JobWhen,
  OfferStatus,
  Role,
  ServiceIcon,
  UserStatus,
} from '@dhondo/shared';
import { env } from './env';

// ---------- documents ----------

export interface UserDoc {
  _id: ObjectId;
  email: string;
  name: string | null;
  /** Added after launch, so older documents may not have these: read with `?? null`. */
  phone?: string | null;
  cityId?: ObjectId | null;
  area?: string | null;
  roles: Role[];
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
  lastSignInAt: Date | null;
}

export interface SessionDoc {
  _id: ObjectId;
  userId: ObjectId;
  app: AppId;
  /** SHA3-256 of the session token. The token itself is never stored. */
  tokenHash: string;
  device: string | null;
  ip: string | null;
  createdAt: Date;
  lastUsedAt: Date;
  /** Mongo deletes the session once this passes (TTL index). */
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface OtpDoc {
  _id: ObjectId;
  email: string;
  app: AppId;
  /** HMAC-SHA3-256 of the code. The code itself is never stored. */
  codeHash: string;
  attempts: number;
  createdAt: Date;
  expiresAt: Date;
}

export interface RateLimitDoc {
  /** e.g. "code:email:asha@example.com" */
  _id: string;
  count: number;
  expiresAt: Date;
}

export interface ServiceDoc {
  _id: ObjectId;
  slug: string;
  name: string;
  hindi: string | null;
  icon: ServiceIcon;
  active: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CityDoc {
  _id: ObjectId;
  slug: string;
  name: string;
  state: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CaptainProfileDoc {
  /** Same as the Captain's user id: one profile per person. */
  _id: ObjectId;
  status: CaptainStatus;
  photoFileId: ObjectId | null;
  bio: string | null;
  experienceYears: number | null;
  languages: string[];
  serviceIds: ObjectId[];
  idDocument: {
    type: IdType;
    last4: string;
    frontFileId: ObjectId | null;
    selfieFileId: ObjectId | null;
  } | null;
  history: {
    status: CaptainStatus;
    at: Date;
    note: string | null;
    by: 'captain' | 'admin';
    actorId: ObjectId;
  }[];
  ratingSum: number;
  ratingCount: number;
  jobsDone: number;
  createdAt: Date;
  updatedAt: Date;
  submittedAt: Date | null;
  approvedAt: Date | null;
}

export interface JobDoc {
  _id: ObjectId;
  customerId: ObjectId;
  serviceId: ObjectId;
  cityId: ObjectId;
  area: string;
  title: string;
  details: string;
  when: JobWhen;
  photoFileIds: ObjectId[];
  /** 'expired' is never stored: an open job past expiresAt reads as expired. */
  status: Exclude<JobStatus, 'expired'>;
  captainId: ObjectId | null;
  acceptedOfferId: ObjectId | null;
  createdAt: Date;
  expiresAt: Date;
  bookedAt: Date | null;
  doneAt: Date | null;
  cancelledAt: Date | null;
  cancelledBy: 'customer' | 'captain' | 'admin' | null;
  cancelReason: string | null;
}

export interface OfferDoc {
  _id: ObjectId;
  jobId: ObjectId;
  captainId: ObjectId;
  visitFee: number;
  note: string;
  status: OfferStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewDoc {
  _id: ObjectId;
  jobId: ObjectId;
  captainId: ObjectId;
  customerId: ObjectId;
  rating: number;
  text: string;
  status: 'visible' | 'hidden';
  hiddenReason: string | null;
  hiddenBy: ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Stored on each GridFS file. */
export interface FileMeta {
  ownerId: ObjectId;
  kind: FileKind;
  contentType: string;
}

export interface Collections {
  users: Collection<UserDoc>;
  sessions: Collection<SessionDoc>;
  otps: Collection<OtpDoc>;
  rateLimits: Collection<RateLimitDoc>;
  services: Collection<ServiceDoc>;
  cities: Collection<CityDoc>;
  captainProfiles: Collection<CaptainProfileDoc>;
  jobs: Collection<JobDoc>;
  offers: Collection<OfferDoc>;
  reviews: Collection<ReviewDoc>;
  files: GridFSBucket;
}

// ---------- connection ----------

// Kept on globalThis so hot reload in dev reuses one connection. Bump the
// version when Collections changes, so a running dev server picks up new ones.
const COLLECTIONS_VERSION = 2;
const cache = globalThis as unknown as {
  dhondoMongo?: Promise<MongoClient>;
  dhondoReady?: Promise<Collections>;
  dhondoReadyVersion?: number;
};

export function mongoClient(): Promise<MongoClient> {
  cache.dhondoMongo ??= new MongoClient(env().MONGODB_URI, {
    appName: 'dhondo-api',
    maxPoolSize: 10,
  })
    .connect()
    .catch((error) => {
      // Don't keep a failed connection: a warm server would stay broken until it restarts.
      cache.dhondoMongo = undefined;
      throw error;
    });
  return cache.dhondoMongo;
}

export async function database(): Promise<Db> {
  return (await mongoClient()).db(env().MONGODB_DB);
}

/** Collections, with their indexes created the first time they are asked for. */
export function db(): Promise<Collections> {
  if (cache.dhondoReadyVersion !== COLLECTIONS_VERSION) {
    cache.dhondoReady = undefined;
    cache.dhondoReadyVersion = COLLECTIONS_VERSION;
  }
  cache.dhondoReady ??= (async () => {
    const d = await database();
    const collections: Collections = {
      users: d.collection<UserDoc>('users'),
      sessions: d.collection<SessionDoc>('sessions'),
      otps: d.collection<OtpDoc>('otps'),
      rateLimits: d.collection<RateLimitDoc>('rate-limits'),
      services: d.collection<ServiceDoc>('services'),
      cities: d.collection<CityDoc>('cities'),
      captainProfiles: d.collection<CaptainProfileDoc>('captain-profiles'),
      jobs: d.collection<JobDoc>('jobs'),
      offers: d.collection<OfferDoc>('offers'),
      reviews: d.collection<ReviewDoc>('reviews'),
      files: new GridFSBucket(d, { bucketName: 'files' }),
    };
    await createIndexes(collections);
    await seedCatalog(collections);
    return collections;
  })().catch((error) => {
    cache.dhondoReady = undefined;
    throw error;
  });
  return cache.dhondoReady;
}

async function createIndexes({
  users,
  sessions,
  otps,
  rateLimits,
  services,
  cities,
  captainProfiles,
  jobs,
  offers,
  reviews,
}: Collections) {
  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    users.createIndex({ roles: 1, createdAt: -1 }),
    sessions.createIndex({ tokenHash: 1 }, { unique: true }),
    sessions.createIndex({ userId: 1, revokedAt: 1 }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    otps.createIndex({ email: 1, app: 1 }, { unique: true }),
    otps.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    rateLimits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    services.createIndex({ slug: 1 }, { unique: true }),
    cities.createIndex({ slug: 1 }, { unique: true }),
    captainProfiles.createIndex({ status: 1, submittedAt: 1 }),
    jobs.createIndex({ customerId: 1, createdAt: -1 }),
    jobs.createIndex({ status: 1, cityId: 1, serviceId: 1, expiresAt: 1 }),
    jobs.createIndex({ captainId: 1, createdAt: -1 }),
    offers.createIndex({ jobId: 1, captainId: 1 }, { unique: true }),
    offers.createIndex({ captainId: 1, createdAt: -1 }),
    reviews.createIndex({ jobId: 1 }, { unique: true }),
    reviews.createIndex({ captainId: 1, status: 1, createdAt: -1 }),
  ]);
}

/**
 * A fresh database starts with the services shown on the website. Cities are
 * added by admins (the launch city is their call); after that, admins manage both lists.
 */
async function seedCatalog({ services }: Collections) {
  const now = new Date();
  if ((await services.estimatedDocumentCount()) === 0) {
    const defaults: [string, string, ServiceIcon][] = [
      ['Plumber', 'प्लंबर', 'droplets'],
      ['Electrician', 'बिजली मिस्त्री', 'zap'],
      ['AC repair', 'एसी मरम्मत', 'snowflake'],
      ['House help', 'घर का काम', 'home'],
      ['Appliance repair', 'मशीन मरम्मत', 'tool'],
      ['Tailor', 'दर्ज़ी', 'scissors'],
    ];
    await services
      .insertMany(
        defaults.map(([name, hindi, icon], i) => ({
          _id: new ObjectIdCtor(),
          slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          name,
          hindi,
          icon,
          active: true,
          order: (i + 1) * 10,
          createdAt: now,
          updatedAt: now,
        })),
        { ordered: false },
      )
      .catch(() => {}); // another instance seeded first
  }
}
