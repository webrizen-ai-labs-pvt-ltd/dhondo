'use client';

import { MarkerPin01, Send01, Trash01 } from '@untitledui/icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent, type ReactNode } from 'react';
import {
  JOB_WHEN,
  JOB_WHEN_LABELS,
  createJobBody,
  type ActionResult,
  type CreateJobBody,
  type FileInfo,
  type JobWhen,
  type ServiceInfo,
} from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { Input } from '@dhondo/ui/base/input/input';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { PhotoInput } from '@dhondo/ui/dhondo/photo-input';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { cx } from '@dhondo/ui/utils/cx';
import { FormAlert } from '@/components/form/form-alert';
import { TextArea } from '@/components/form/text-area';

const MAX_PHOTOS = 4;
type Field = 'serviceId' | 'title' | 'details' | 'when' | 'area' | 'photoFileIds';

/** Codes from POST /v1/jobs that the customer fixes on their details page. */
const FIX_DETAILS = new Set(['profile_incomplete', 'city_not_live', 'unknown_city']);

export function NewRequestForm({
  services,
  initialServiceId,
  defaultArea,
  cityName,
  createRequest,
  uploadPhoto,
}: {
  services: ServiceInfo[];
  initialServiceId: string | null;
  defaultArea: string;
  cityName: string;
  createRequest: (input: CreateJobBody) => Promise<ActionResult<{ id: string }>>;
  uploadPhoto: (form: FormData) => Promise<ActionResult<FileInfo>>;
}) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState<string | null>(initialServiceId);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [when, setWhen] = useState<JobWhen | null>(null);
  const [area, setArea] = useState(defaultArea);
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<{ message: string; code?: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFailure(null);
    const found: Partial<Record<Field, string>> = {};
    if (!serviceId) found.serviceId = 'Pick the kind of help you need.';
    if (!when) found.when = 'Pick when you need it.';
    const parsed = createJobBody.safeParse({
      serviceId: serviceId ?? undefined,
      title,
      details,
      when: when ?? undefined,
      area,
      photoFileIds: photos,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as Field;
        if (field && !found[field]) found[field] = issue.message;
      }
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Bring the first problem into view on small screens.
      const first = (['serviceId', 'title', 'details', 'when', 'area'] as const).find(
        (f) => found[f],
      );
      if (first)
        document
          .getElementById(`field-${first}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    startTransition(async () => {
      const result = await createRequest(parsed.data!);
      if (result.ok) {
        router.push(`/requests/${result.data.id}`);
        return;
      }
      setFailure({ message: result.message, code: result.code });
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <Section id="field-serviceId" step={1} title="What kind of help?" error={errors.serviceId}>
        <div
          role="radiogroup"
          aria-label="Service"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
        >
          {services.map((service) => {
            const selected = service.id === serviceId;
            return (
              <label
                key={service.id}
                className={cx(
                  'relative flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl bg-white/70 p-3 ring-1 transition ring-inset',
                  'has-[:focus-visible]:outline-focus-ring has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                  selected
                    ? 'ring-marigold-deep bg-white shadow-[0_8px_20px_-12px_rgb(224_160_32/0.8)] ring-2'
                    : 'ring-mist-line hover:ring-slate/40',
                )}
              >
                <input
                  type="radio"
                  name="service"
                  value={service.id}
                  checked={selected}
                  onChange={() => setServiceId(service.id)}
                  className="sr-only"
                />
                <IconTile size="sm" tone={selected ? 'ink' : 'light'}>
                  <ServiceIcon name={service.icon} />
                </IconTile>
                <span className="min-w-0">
                  <span className="text-primary block text-sm leading-tight font-semibold">
                    {service.name}
                  </span>
                  {service.hindi && (
                    <span lang="hi" className="text-tertiary block text-xs">
                      {service.hindi}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </Section>

      <Section step={2} title="Tell us about it">
        <div className="flex flex-col gap-5">
          <div id="field-title">
            <Input
              label="What needs doing?"
              name="title"
              size="lg"
              value={title}
              onChange={setTitle}
              maxLength={80}
              placeholder="e.g. Kitchen tap is leaking"
              isInvalid={Boolean(errors.title)}
              hint={errors.title ?? 'A few words. Captains see this first.'}
            />
          </div>
          <div id="field-details">
            <TextArea
              label="Anything else a Captain should know?"
              optional
              value={details}
              onChange={setDetails}
              maxLength={1000}
              placeholder="Brand or model, how long it's been happening, floor and lift, parking…"
              error={errors.details}
            />
          </div>
        </div>
      </Section>

      <Section id="field-when" step={3} title="When and where?" error={errors.when}>
        <div className="flex flex-col gap-5">
          <fieldset>
            <legend className="text-secondary mb-2 text-sm font-medium">
              When do you need it?
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {JOB_WHEN.map((option) => {
                const selected = option === when;
                return (
                  <label
                    key={option}
                    className={cx(
                      'flex min-h-12 cursor-pointer items-center justify-center rounded-xl px-3 text-center text-sm font-semibold ring-1 transition ring-inset',
                      'has-[:focus-visible]:outline-focus-ring has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                      selected
                        ? 'bg-ink text-paper ring-ink'
                        : 'text-secondary ring-mist-line hover:ring-slate/40 bg-white/70',
                    )}
                  >
                    <input
                      type="radio"
                      name="when"
                      value={option}
                      checked={selected}
                      onChange={() => setWhen(option)}
                      className="sr-only"
                    />
                    {JOB_WHEN_LABELS[option]}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div id="field-area">
            <Input
              label={`Area in ${cityName}`}
              name="area"
              size="lg"
              icon={MarkerPin01}
              value={area}
              onChange={setArea}
              isInvalid={Boolean(errors.area)}
              hint={errors.area ?? 'From your details. Change it if the job is somewhere else.'}
            />
          </div>
        </div>
      </Section>

      <Section step={4} title="Photos" optional error={errors.photoFileIds}>
        <p className="text-tertiary -mt-2 mb-4 text-sm">
          A photo or two helps Captains quote the right visit fee. Up to {MAX_PHOTOS}.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {photos.map((id, index) => (
            <div key={id} className="flex flex-col gap-1">
              <PhotoInput
                kind="job-photo"
                value={id}
                upload={uploadPhoto}
                capture="environment"
                label={`Photo ${index + 1}`}
                onChange={(file) => setPhotos((list) => list.map((p) => (p === id ? file.id : p)))}
              />
              <button
                type="button"
                onClick={() => setPhotos((list) => list.filter((p) => p !== id))}
                className="text-tertiary hover:text-error-primary inline-flex min-h-11 items-center gap-1.5 self-start text-sm"
              >
                <Trash01 className="size-4" aria-hidden /> Remove
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <PhotoInput
              key={`empty-${photos.length}`}
              kind="job-photo"
              value={null}
              upload={uploadPhoto}
              capture="environment"
              label={photos.length === 0 ? 'Add a photo' : 'Add another'}
              onChange={(file) => setPhotos((list) => [...list, file.id].slice(0, MAX_PHOTOS))}
            />
          )}
        </div>
      </Section>

      {failure && (
        <FormAlert>
          {failure.message}
          {failure.code && FIX_DETAILS.has(failure.code) && (
            <>
              {' '}
              <Link
                href="/onboarding?next=%2Frequests%2Fnew"
                className="font-semibold underline underline-offset-2"
              >
                Update your details
              </Link>
            </>
          )}
        </FormAlert>
      )}

      <div className="flex flex-col gap-3">
        <Button
          type="submit"
          size="xl"
          color="primary"
          isLoading={pending}
          iconTrailing={Send01}
          className="w-full sm:w-auto sm:self-start"
        >
          Post request
        </Button>
        <p className="text-tertiary text-sm">
          Captains near you send their visit fee. You pick one and pay them directly. Dhondo takes
          nothing.
        </p>
      </div>
    </form>
  );
}

function Section({
  id,
  step,
  title,
  optional,
  error,
  children,
}: {
  id?: string;
  step: number;
  title: string;
  optional?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="surface-card rounded-3xl p-5 sm:p-7">
      <h2 className="mb-4 flex items-center gap-3">
        <span
          aria-hidden
          className="bg-ink text-marigold flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
        >
          {step}
        </span>
        <span className="text-primary text-lg font-semibold">{title}</span>
        {optional && <span className="text-tertiary text-sm">(optional)</span>}
      </h2>
      {children}
      {error && (
        <p role="alert" className="text-error-primary mt-3 text-sm">
          {error}
        </p>
      )}
    </section>
  );
}
