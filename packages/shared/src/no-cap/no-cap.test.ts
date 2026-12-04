import { describe, expect, test } from 'bun:test';
import { slugify } from './catalog';
import {
  CAPTAIN_DECISIONS_FROM,
  captainDecisionBody,
  captainProfileGaps,
  updateCaptainProfileBody,
} from './captains';
import { createJobBody, offerBody } from './jobs';
import { moderateReviewBody, reviewBody } from './reviews';
import { isCustomerReady, phoneSchema, updateMeBody } from './users';

describe('phoneSchema', () => {
  test.each([
    ['9876543210', '9876543210'],
    ['+91 98765 43210', '9876543210'],
    ['098765-43210', '9876543210'],
    ['919876543210', '9876543210'],
    ['0091 9876543210', '9876543210'],
  ])('accepts %s', (input, expected) => {
    expect(phoneSchema.parse(input)).toBe(expected);
  });

  test.each(['12345', '5876543210', '98765432101', 'call me'])('rejects %s', (input) => {
    expect(phoneSchema.safeParse(input).success).toBe(false);
  });
});

describe('updateMeBody', () => {
  test('needs at least one field', () => {
    expect(updateMeBody.safeParse({}).success).toBe(false);
    expect(updateMeBody.safeParse({ name: 'Asha' }).success).toBe(true);
  });
});

test('isCustomerReady needs name, phone, city and area', () => {
  const ready = { name: 'Asha', phone: '9876543210', cityId: 'a'.repeat(24), area: 'Gomti Nagar' };
  expect(isCustomerReady(ready)).toBe(true);
  expect(isCustomerReady({ ...ready, area: null })).toBe(false);
});

describe('Captain profile', () => {
  const empty = {
    name: null,
    phone: null,
    photoFileId: null,
    bio: null,
    experienceYears: null,
    languages: [],
    serviceIds: [],
    cityId: null,
    area: null,
    idDocument: null,
  };

  test('an empty profile has a gap in every step', () => {
    const steps = new Set(captainProfileGaps(empty).map((g) => g.step));
    expect([...steps].sort()).toEqual(['about', 'area', 'id', 'skills']);
  });

  test('a complete profile has no gaps (0 years of experience counts)', () => {
    const full = {
      ...empty,
      name: 'Ravi',
      phone: '9876543210',
      photoFileId: 'a'.repeat(24),
      bio: 'Plumber for ten years, mostly homes.',
      experienceYears: 0,
      languages: ['Hindi'],
      serviceIds: ['b'.repeat(24)],
      cityId: 'c'.repeat(24),
      area: 'Aliganj',
      idDocument: { type: 'pan' as const, last4: '123F', frontFileId: 'd'.repeat(24), selfieFileId: 'e'.repeat(24) },
    };
    expect(captainProfileGaps(full)).toEqual([]);
  });

  test('ID last 4 is upper-cased and must be 4 letters or digits', () => {
    const doc = { type: 'pan', frontFileId: 'd'.repeat(24), selfieFileId: 'e'.repeat(24) };
    const ok = updateCaptainProfileBody.parse({ idDocument: { ...doc, last4: '12ab' } });
    expect(ok.idDocument?.last4).toBe('12AB');
    expect(updateCaptainProfileBody.safeParse({ idDocument: { ...doc, last4: '12' } }).success).toBe(false);
  });

  test('decisions other than approve/reinstate need a note', () => {
    expect(captainDecisionBody.safeParse({ decision: 'approve' }).success).toBe(true);
    expect(captainDecisionBody.safeParse({ decision: 'reject' }).success).toBe(false);
    expect(captainDecisionBody.safeParse({ decision: 'reject', note: 'ID photo is blurry.' }).success).toBe(true);
  });

  test('only submitted profiles can be approved; drafts take no decisions', () => {
    expect(CAPTAIN_DECISIONS_FROM.submitted).toContain('approve');
    expect(CAPTAIN_DECISIONS_FROM.draft).toEqual([]);
    for (const [status, decisions] of Object.entries(CAPTAIN_DECISIONS_FROM)) {
      if (status !== 'submitted') expect(decisions).not.toContain('approve');
    }
  });
});

describe('jobs and reviews', () => {
  test('a request needs a service, a title and an area', () => {
    const base = { serviceId: 'a'.repeat(24), title: 'Kitchen tap leaking', when: 'today', area: 'Aliganj' };
    expect(createJobBody.parse(base)).toMatchObject({ details: '', photoFileIds: [] });
    expect(createJobBody.safeParse({ ...base, title: 'Tap' }).success).toBe(false);
    expect(createJobBody.safeParse({ ...base, photoFileIds: Array(5).fill('a'.repeat(24)) }).success).toBe(false);
  });

  test('visit fees are whole rupees, not negative', () => {
    expect(offerBody.parse({ visitFee: '250' })).toEqual({ visitFee: 250, note: '' });
    expect(offerBody.safeParse({ visitFee: -1 }).success).toBe(false);
    expect(offerBody.safeParse({ visitFee: 99.5 }).success).toBe(false);
  });

  test('ratings are 1 to 5; hiding a review needs a reason', () => {
    expect(reviewBody.safeParse({ rating: 0 }).success).toBe(false);
    expect(reviewBody.safeParse({ rating: 5 }).success).toBe(true);
    expect(moderateReviewBody.safeParse({ status: 'hidden' }).success).toBe(false);
    expect(moderateReviewBody.safeParse({ status: 'hidden', reason: 'Has a phone number' }).success).toBe(true);
    expect(moderateReviewBody.safeParse({ status: 'visible' }).success).toBe(true);
  });
});

test('slugify', () => {
  expect(slugify('AC repair')).toBe('ac-repair');
  expect(slugify('  Pest-control & more ')).toBe('pest-control-more');
  expect(slugify('दर्ज़ी')).toBe('item');
});
