'use client';

import { ArrowRight, Check, InfoCircle, Lock01, Send01, ShieldTick } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent, type ReactNode } from 'react';
import {
  ID_TYPE_LABELS,
  ID_TYPES,
  LANGUAGES,
  updateCaptainProfileBody,
  type CaptainProfile,
  type Catalog,
  type IdType,
  type UpdateCaptainProfileBody,
} from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { Input } from '@dhondo/ui/base/input/input';
import { PhotoInput } from '@dhondo/ui/dhondo/photo-input';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { cx } from '@dhondo/ui/utils/cx';
import { saveProfile, submitProfile, uploadPhoto } from '@/app/actions';
import { Chip, FieldError, FormMessage, NativeSelect, TextArea } from './form-bits';

/**
 * The forms for each part of a Captain's profile. The onboarding wizard shows
 * one at a time and moves on after each save (`next`); the approved
 * Captain's profile page shows them together and stays put (no `next`).
 */

type StepId = 'about' | 'skills' | 'area' | 'id' | 'review';
type Message = { ok: boolean; text: string } | null;
type Field = keyof typeof updateCaptainProfileBody.shape;

/** The first problem with one field, checked with the same rules as the api. */
function problem(field: Field, value: unknown): string | null {
  const result = updateCaptainProfileBody.shape[field].safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Check this.');
}

function useSave(next?: StepId) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<Message>(null);

  const save = (change: UpdateCaptainProfileBody) =>
    startTransition(async () => {
      setMessage(null);
      const result = await saveProfile(change);
      if (!result.ok) {
        setMessage({ ok: false, text: result.message });
        return;
      }
      if (next) {
        router.push(`/onboarding?step=${next}`);
        window.scrollTo({ top: 0 });
      } else {
        setMessage({ ok: true, text: 'Saved.' });
        router.refresh();
      }
    });

  return { pending, message, setMessage, save };
}

function FormCard({
  title,
  intro,
  children,
  onSubmit,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  onSubmit?: (event: FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="surface-card rounded-3xl p-5 sm:p-8">
      <h2 className="headline text-display-xs text-primary">{title}</h2>
      {intro && <div className="text-md text-tertiary mt-2">{intro}</div>}
      <div className="mt-6 flex flex-col gap-6">{children}</div>
    </form>
  );
}

function SaveButton({
  pending,
  next,
  disabled,
}: {
  pending: boolean;
  next?: StepId;
  disabled?: boolean;
}) {
  return (
    <Button
      type="submit"
      size="xl"
      color="primary"
      isLoading={pending}
      isDisabled={disabled}
      iconTrailing={next ? ArrowRight : undefined}
      className="w-full sm:w-auto sm:self-start"
    >
      {next ? 'Save and continue' : 'Save changes'}
    </Button>
  );
}

function Locked({
  label,
  value,
  children,
}: {
  label: string;
  value: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="bg-secondary rounded-2xl p-4">
      <p className="text-secondary flex items-center gap-2 text-sm font-medium">
        <Lock01 className="text-fg-quaternary size-4" aria-hidden />
        {label}
      </p>
      <p className="text-md text-primary mt-1 font-semibold">{value}</p>
      {children && <p className="text-tertiary mt-2 text-sm">{children}</p>}
    </div>
  );
}

// ---------- About you ----------

export function AboutForm({ profile, next }: { profile: CaptainProfile; next?: StepId }) {
  const { pending, message, setMessage, save } = useSave(next);
  const [name, setName] = useState(profile.name ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [photoFileId, setPhotoFileId] = useState(profile.photoFileId);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [years, setYears] = useState(profile.experienceYears?.toString() ?? '');
  const [languages, setLanguages] = useState<string[]>(profile.languages);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const toggleLanguage = (lang: string) =>
    setLanguages((list) =>
      list.includes(lang) ? list.filter((l) => l !== lang) : [...list, lang],
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const change: UpdateCaptainProfileBody = {};
    const found: Partial<Record<Field, string>> = {};
    const add = <K extends Field>(
      field: K,
      value: UpdateCaptainProfileBody[K] | '' | undefined,
    ) => {
      if (value === '' || value === undefined || (Array.isArray(value) && value.length === 0))
        return;
      const issue = problem(field, value);
      if (issue) found[field] = issue;
      else change[field] = value;
    };
    add('name', name.trim());
    add('phone', phone.trim());
    add('photoFileId', photoFileId ?? undefined);
    add('bio', bio.trim());
    add('experienceYears', years.trim() === '' ? '' : Number(years));
    add('languages', languages as UpdateCaptainProfileBody['languages']);
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage({ ok: false, text: 'Fix the highlighted fields first.' });
      return;
    }
    if (!Object.keys(change).length) {
      setMessage({ ok: false, text: 'Fill in at least one thing to save.' });
      return;
    }
    save(change);
  };

  return (
    <FormCard
      title="About you"
      intro="Customers see this when you send them an offer. Keep it simple and true."
      onSubmit={submit}
    >
      <PhotoInput
        kind="avatar"
        shape="circle"
        value={photoFileId}
        onChange={(file) => setPhotoFileId(file.id)}
        upload={uploadPhoto}
        label="Profile photo"
        hint="A clear photo of your face. No sunglasses."
        capture="user"
      />
      <FieldError>{errors.photoFileId}</FieldError>
      <Input
        label="Your full name"
        size="lg"
        autoComplete="name"
        value={name}
        onChange={setName}
        isInvalid={Boolean(errors.name)}
        hint={errors.name}
      />
      <Input
        label="Mobile number"
        size="lg"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="98765 43210"
        value={phone}
        onChange={setPhone}
        isInvalid={Boolean(errors.phone)}
        hint={errors.phone ?? 'Only customers who book you see it.'}
      />
      <TextArea
        label="About your work"
        placeholder="For example: I fix taps, pipes and water tanks. 8 years in Andheri. I bring my own tools."
        value={bio}
        onChange={setBio}
        minLength={20}
        maxLength={600}
        error={errors.bio}
        hint="20 to 600 characters."
      />
      <Input
        label="Years of experience"
        size="lg"
        inputMode="numeric"
        value={years}
        onChange={(v) => setYears(v.replace(/\D/g, '').slice(0, 2))}
        isInvalid={Boolean(errors.experienceYears)}
        hint={errors.experienceYears}
        className="sm:max-w-48"
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="text-secondary text-sm font-medium">Languages you speak</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LANGUAGES.map((lang) => (
            <Chip
              key={lang}
              selected={languages.includes(lang)}
              onClick={() => toggleLanguage(lang)}
            >
              {languages.includes(lang) && <Check className="size-4" aria-hidden />}
              {lang}
            </Chip>
          ))}
        </div>
        <FieldError>{errors.languages}</FieldError>
      </fieldset>
      <FormMessage message={message} />
      <SaveButton pending={pending} next={next} />
    </FormCard>
  );
}

// ---------- Skills ----------

const MAX_SKILLS = 8;

export function SkillsForm({
  profile,
  catalog,
  next,
}: {
  profile: CaptainProfile;
  catalog: Catalog;
  next?: StepId;
}) {
  const { pending, message, setMessage, save } = useSave(next);
  const services = [...catalog.services].sort((a, b) => a.order - b.order);
  const known = new Set(services.map((s) => s.id));
  const [picked, setPicked] = useState<string[]>(profile.serviceIds.filter((id) => known.has(id)));

  const toggle = (id: string) => {
    setMessage(null);
    setPicked((list) => {
      if (list.includes(id)) return list.filter((x) => x !== id);
      if (list.length >= MAX_SKILLS) {
        setMessage({ ok: false, text: `You can pick up to ${MAX_SKILLS} skills.` });
        return list;
      }
      return [...list, id];
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!picked.length) {
      setMessage({ ok: false, text: 'Pick at least one skill.' });
      return;
    }
    save({ serviceIds: picked });
  };

  return (
    <FormCard
      title="Your skills"
      intro={`Pick the work you do well. You'll only see requests for these. Up to ${MAX_SKILLS}.`}
      onSubmit={submit}
    >
      <p className="text-secondary text-sm font-medium">
        {picked.length} of {MAX_SKILLS} picked
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {services.map((service) => {
          const on = picked.includes(service.id);
          return (
            <li key={service.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(service.id)}
                className={cx(
                  'outline-focus-ring relative flex min-h-28 w-full flex-col items-start gap-3 rounded-2xl p-4 text-left ring-1 transition ring-inset focus-visible:outline-2 focus-visible:outline-offset-2',
                  on
                    ? 'bg-ink text-paper ring-ink'
                    : 'bg-primary text-primary ring-primary hover:bg-primary_hover',
                )}
              >
                <span
                  aria-hidden
                  className={cx(
                    'flex size-10 items-center justify-center rounded-xl *:size-5',
                    on ? 'text-marigold bg-white/10' : 'icon-tile',
                  )}
                >
                  <ServiceIcon name={service.icon} />
                </span>
                <span className="text-sm leading-tight font-semibold">
                  {service.name}
                  {service.hindi && (
                    <span
                      className={cx(
                        'font-devanagari mt-0.5 block font-normal',
                        on ? 'text-paper/70' : 'text-tertiary',
                      )}
                    >
                      {service.hindi}
                    </span>
                  )}
                </span>
                {on && (
                  <span className="bg-marigold text-ink absolute top-3 right-3 flex size-6 items-center justify-center rounded-full">
                    <Check className="size-4" aria-hidden />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <FormMessage message={message} />
      <SaveButton pending={pending} next={next} />
    </FormCard>
  );
}

// ---------- Where you work ----------

export function AreaForm({
  profile,
  catalog,
  next,
  cityLocked = false,
}: {
  profile: CaptainProfile;
  catalog: Catalog;
  next?: StepId;
  cityLocked?: boolean;
}) {
  const { pending, message, setMessage, save } = useSave(next);
  const [cityId, setCityId] = useState(profile.cityId ?? '');
  const [area, setArea] = useState(profile.area ?? '');
  const [errors, setErrors] = useState<{ cityId?: string; area?: string }>({});
  const cities = [...catalog.cities].sort(
    (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name),
  );
  const city = catalog.cities.find((c) => c.id === profile.cityId);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found: typeof errors = {};
    if (!cityLocked && !cityId) found.cityId = 'Pick your city.';
    const areaIssue = problem('area', area.trim());
    if (areaIssue) found.area = areaIssue;
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage({ ok: false, text: 'Fix the highlighted fields first.' });
      return;
    }
    save(cityLocked ? { area: area.trim() } : { cityId, area: area.trim() });
  };

  return (
    <FormCard
      title="Where you work"
      intro="You'll get requests from customers in your city. Your area helps them see you're close by."
      onSubmit={submit}
    >
      {cityLocked ? (
        <Locked label="City" value={city ? `${city.name}, ${city.state}` : 'Not set'}>
          Our team checked your city, so it can't be changed here. Reply to any of our emails to
          move city.
        </Locked>
      ) : (
        <NativeSelect
          label="City"
          placeholder="Pick your city"
          value={cityId}
          onChange={setCityId}
          error={errors.cityId}
          hint={
            cities.some((c) => !c.active)
              ? "Cities marked 'coming soon' don't have customers yet. You can still join and be ready."
              : undefined
          }
          options={cities.map((c) => ({
            value: c.id,
            label: `${c.name}, ${c.state}${c.active ? '' : ' (coming soon)'}`,
          }))}
        />
      )}
      <Input
        label="Your area or locality"
        size="lg"
        placeholder="For example: Andheri East"
        autoComplete="address-level3"
        value={area}
        onChange={setArea}
        isInvalid={Boolean(errors.area)}
        hint={errors.area}
      />
      <FormMessage message={message} />
      <SaveButton pending={pending} next={next} />
    </FormCard>
  );
}

// ---------- ID check ----------

export function IdForm({ profile, next }: { profile: CaptainProfile; next?: StepId }) {
  const { pending, message, setMessage, save } = useSave(next);
  const doc = profile.idDocument;
  const [type, setType] = useState<IdType | ''>(doc?.type ?? '');
  const [last4, setLast4] = useState(doc?.last4 ?? '');
  const [front, setFront] = useState<string | null>(doc?.frontFileId ?? null);
  const [selfie, setSelfie] = useState<string | null>(doc?.selfieFileId ?? null);
  const [errors, setErrors] = useState<{
    type?: string;
    last4?: string;
    front?: string;
    selfie?: string;
  }>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found: typeof errors = {};
    if (!type) found.type = 'Pick the ID you have.';
    if (!/^[0-9A-Z]{4}$/.test(last4.trim().toUpperCase()))
      found.last4 = 'Enter the last 4 letters or digits of your ID.';
    if (!front) found.front = 'Add a photo of your ID.';
    if (!selfie) found.selfie = 'Add a selfie.';
    setErrors(found);
    if (Object.keys(found).length || !type || !front || !selfie) {
      setMessage({ ok: false, text: 'We need all four things to check your ID.' });
      return;
    }
    save({
      idDocument: {
        type,
        last4: last4.trim().toUpperCase(),
        frontFileId: front,
        selfieFileId: selfie,
      },
    });
  };

  return (
    <FormCard
      title="ID check"
      intro="Customers let you into their homes, so our team checks that every Captain is who they say they are."
      onSubmit={submit}
    >
      <div className="bg-secondary text-secondary flex gap-3 rounded-2xl p-4 text-sm">
        <ShieldTick className="text-fg-brand-primary mt-0.5 size-5 shrink-0" aria-hidden />
        <ul className="flex list-disc flex-col gap-1.5 pl-4">
          <li>Only our team sees these photos. Customers never do.</li>
          <li>We keep only the last 4 characters of your ID number.</li>
          <li>We delete both photos as soon as our team has decided.</li>
          <li>
            <strong className="text-primary font-semibold">Aadhaar?</strong> Cover the first 8
            digits (with paper or your finger) or use a masked Aadhaar from the UIDAI website.
          </li>
        </ul>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-secondary text-sm font-medium">Which ID do you have?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ID_TYPES.map((t) => (
            <Chip key={t} selected={type === t} onClick={() => setType(t)}>
              {type === t && <Check className="size-4" aria-hidden />}
              {ID_TYPE_LABELS[t]}
            </Chip>
          ))}
        </div>
        <FieldError>{errors.type}</FieldError>
      </fieldset>

      <Input
        label="Last 4 characters of the ID number"
        size="lg"
        maxLength={4}
        autoComplete="off"
        value={last4}
        onChange={(v) =>
          setLast4(
            v
              .toUpperCase()
              .replace(/[^0-9A-Z]/g, '')
              .slice(0, 4),
          )
        }
        isInvalid={Boolean(errors.last4)}
        hint={errors.last4 ?? 'For example: 4821'}
        className="sm:max-w-48"
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <PhotoInput
            kind="id-front"
            capture="environment"
            value={front}
            onChange={(file) => setFront(file.id)}
            upload={uploadPhoto}
            label="Photo of your ID (front)"
            hint="All four corners in the photo, no glare."
          />
          <FieldError>{errors.front}</FieldError>
        </div>
        <div className="flex flex-col gap-2">
          <PhotoInput
            kind="id-selfie"
            capture="user"
            value={selfie}
            onChange={(file) => setSelfie(file.id)}
            upload={uploadPhoto}
            label="A selfie"
            hint="Your face, in good light, so we can match it to the ID."
          />
          <FieldError>{errors.selfie}</FieldError>
        </div>
      </div>

      <FormMessage message={message} />
      <SaveButton pending={pending} next={next} />
    </FormCard>
  );
}

/** For approved Captains: the ID part can't change any more. */
export function IdLocked({ profile }: { profile: CaptainProfile }) {
  const doc = profile.idDocument;
  return (
    <section className="surface-card rounded-3xl p-5 sm:p-8">
      <h2 className="headline text-display-xs text-primary">ID check</h2>
      <div className="mt-6">
        <Locked
          label="Checked by our team"
          value={doc ? `${ID_TYPE_LABELS[doc.type]} ending ${doc.last4}` : 'Checked'}
        >
          Your ID was checked when you were approved, and the photos were deleted. It can't be
          changed here.
        </Locked>
      </div>
    </section>
  );
}

// ---------- Send for review ----------

export function SendForReview({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<Message>(null);

  const send = () =>
    startTransition(async () => {
      setMessage(null);
      const result = await submitProfile();
      if (!result.ok) {
        setMessage({ ok: false, text: result.message });
        return;
      }
      router.push('/');
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-3">
      <FormMessage message={message} />
      <Button
        size="xl"
        color="primary"
        iconTrailing={Send01}
        isLoading={pending}
        isDisabled={disabled}
        onClick={send}
        className="w-full sm:w-auto sm:self-start"
      >
        Send for review
      </Button>
      <p className="text-tertiary flex items-start gap-2 text-sm">
        <InfoCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
        Once sent, you can't edit until our team replies. That's usually within two working days.
      </p>
    </div>
  );
}
