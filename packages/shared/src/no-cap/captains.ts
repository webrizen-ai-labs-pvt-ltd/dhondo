import { z } from 'zod';
import { areaSchema, idSchema, nameSchema, phoneSchema } from './users';

/**
 * A Captain's profile and its review by our team.
 *
 *   draft ──submit──▶ submitted ──approve──▶ approved ──suspend──▶ suspended
 *     ▲                  │  │                    ▲                     │
 *     └─ changes_requested ◀┘ └──reject──▶ rejected        reinstate ──┘
 *
 * Only approved Captains see jobs and send offers. While a profile is in
 * draft or changes_requested the Captain can edit everything; once it is
 * submitted it is locked until an admin decides; once approved, the ID part
 * stays locked but the rest can be kept up to date.
 */
export const CAPTAIN_STATUSES = [
  'draft',
  'submitted',
  'changes_requested',
  'approved',
  'rejected',
  'suspended',
] as const;
export type CaptainStatus = (typeof CAPTAIN_STATUSES)[number];

export const CAPTAIN_STATUS_LABELS: Record<CaptainStatus, string> = {
  draft: 'Not sent yet',
  submitted: 'Waiting for review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  rejected: 'Not approved',
  suspended: 'Suspended',
};

export const ID_TYPES = ['aadhaar', 'pan', 'voter', 'driving_licence'] as const;
export type IdType = (typeof ID_TYPES)[number];
export const ID_TYPE_LABELS: Record<IdType, string> = {
  aadhaar: 'Aadhaar card (masked)',
  pan: 'PAN card',
  voter: 'Voter ID',
  driving_licence: 'Driving licence',
};

export const LANGUAGES = [
  'Hindi',
  'English',
  'Bengali',
  'Marathi',
  'Telugu',
  'Tamil',
  'Gujarati',
  'Urdu',
  'Kannada',
  'Odia',
  'Malayalam',
  'Punjabi',
] as const;

export interface IdDocument {
  type: IdType;
  /** Only the last 4 characters are ever kept. */
  last4: string;
  /** Null once an admin has decided: the photos are deleted then. */
  frontFileId: string | null;
  selfieFileId: string | null;
}

export interface CaptainStatusEvent {
  status: CaptainStatus;
  at: string;
  /** Admin's note to the Captain, for changes_requested / rejected / suspended. */
  note: string | null;
  /** 'captain' or 'admin' */
  by: 'captain' | 'admin';
}

export interface Rating {
  /** 0 when there are no reviews yet. One decimal place. */
  average: number;
  count: number;
}

export interface CaptainProfile {
  userId: string;
  email: string;
  status: CaptainStatus;
  name: string | null;
  phone: string | null;
  photoFileId: string | null;
  bio: string | null;
  experienceYears: number | null;
  languages: string[];
  serviceIds: string[];
  cityId: string | null;
  area: string | null;
  idDocument: IdDocument | null;
  /** The latest admin note, shown at the top of the Captain's dashboard. */
  latestNote: string | null;
  history: CaptainStatusEvent[];
  rating: Rating;
  jobsDone: number;
  createdAt: string;
  submittedAt: string | null;
  approvedAt: string | null;
}

/** What the Captain fills in. Every field is optional so each step saves on its own. */
export const updateCaptainProfileBody = z.object({
  name: nameSchema.optional(),
  phone: phoneSchema.optional(),
  photoFileId: idSchema.optional(),
  bio: z.string().trim().min(20, 'Write at least a sentence or two (20 characters).').max(600, 'Keep it under 600 characters.').optional(),
  experienceYears: z.coerce.number().int().min(0, 'Enter 0 or more.').max(60, 'That seems too many.').optional(),
  languages: z.array(z.enum(LANGUAGES)).min(1, 'Pick at least one language.').max(LANGUAGES.length).optional(),
  serviceIds: z.array(idSchema).min(1, 'Pick at least one skill.').max(8, 'Pick up to 8 skills.').optional(),
  cityId: idSchema.optional(),
  area: areaSchema.optional(),
  idDocument: z
    .object({
      type: z.enum(ID_TYPES),
      last4: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[0-9A-Z]{4}$/, 'Enter the last 4 letters or digits of your ID.'),
      frontFileId: idSchema,
      selfieFileId: idSchema,
    })
    .optional(),
});
export type UpdateCaptainProfileBody = z.input<typeof updateCaptainProfileBody>;

/** Fields a Captain may still change after approval. */
export const CAPTAIN_EDITABLE_WHEN_APPROVED = [
  'name',
  'phone',
  'photoFileId',
  'bio',
  'experienceYears',
  'languages',
  'serviceIds',
  'area',
] as const;

export const isCaptainEditable = (status: CaptainStatus) =>
  status === 'draft' || status === 'changes_requested';

export interface ProfileGap {
  step: 'about' | 'skills' | 'area' | 'id';
  message: string;
}

/** What is still missing before a profile can be sent for review. Shared by the api and the app. */
export function captainProfileGaps(p: Pick<
  CaptainProfile,
  'name' | 'phone' | 'photoFileId' | 'bio' | 'experienceYears' | 'languages' | 'serviceIds' | 'cityId' | 'area' | 'idDocument'
>): ProfileGap[] {
  const gaps: ProfileGap[] = [];
  if (!p.name) gaps.push({ step: 'about', message: 'Add your name.' });
  if (!p.phone) gaps.push({ step: 'about', message: 'Add your mobile number.' });
  if (!p.photoFileId) gaps.push({ step: 'about', message: 'Add a profile photo.' });
  if (!p.bio) gaps.push({ step: 'about', message: 'Tell customers a little about your work.' });
  if (p.experienceYears === null) gaps.push({ step: 'about', message: 'Add your years of experience.' });
  if (p.languages.length === 0) gaps.push({ step: 'about', message: 'Pick the languages you speak.' });
  if (p.serviceIds.length === 0) gaps.push({ step: 'skills', message: 'Pick at least one skill.' });
  if (!p.cityId) gaps.push({ step: 'area', message: 'Pick your city.' });
  if (!p.area) gaps.push({ step: 'area', message: 'Add the area you work in.' });
  if (!p.idDocument) gaps.push({ step: 'id', message: 'Upload your ID and a selfie.' });
  return gaps;
}

export const CAPTAIN_DECISIONS = ['approve', 'request_changes', 'reject', 'suspend', 'reinstate'] as const;
export type CaptainDecision = (typeof CAPTAIN_DECISIONS)[number];

export const captainDecisionBody = z
  .object({
    decision: z.enum(CAPTAIN_DECISIONS),
    note: z.string().trim().max(1000, 'Keep it under 1000 characters.').optional(),
  })
  .refine((b) => b.decision === 'approve' || b.decision === 'reinstate' || (b.note?.length ?? 0) >= 5, {
    error: 'Write a short note for the Captain explaining why.',
    path: ['note'],
  });
export type CaptainDecisionBody = z.infer<typeof captainDecisionBody>;

/** Which decisions an admin can take from each status. */
export const CAPTAIN_DECISIONS_FROM: Record<CaptainStatus, CaptainDecision[]> = {
  draft: [],
  submitted: ['approve', 'request_changes', 'reject'],
  changes_requested: ['reject'],
  approved: ['suspend'],
  rejected: ['request_changes'],
  suspended: ['reinstate', 'reject'],
};

export const listCaptainsQuery = z.object({
  status: z.enum(CAPTAIN_STATUSES).default('submitted'),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type ListCaptainsQuery = z.infer<typeof listCaptainsQuery>;

/** A Captain as customers see them on an offer or a booked job. */
export interface CaptainCard {
  userId: string;
  name: string;
  photoFileId: string | null;
  experienceYears: number | null;
  languages: string[];
  rating: Rating;
  jobsDone: number;
  /** Only once the job is booked with this Captain. */
  phone: string | null;
}
