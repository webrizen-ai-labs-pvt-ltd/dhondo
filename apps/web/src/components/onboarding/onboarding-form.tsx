'use client';

import { ArrowRight, MarkerPin01 } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import {
  areaSchema,
  nameSchema,
  phoneSchema,
  type ActionResult,
  type CityInfo,
  type PublicUser,
  type UpdateMeBody,
} from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { Input } from '@dhondo/ui/base/input/input';
import { Select } from '@dhondo/ui/base/select/select';
import { FormAlert } from '@/components/form/form-alert';
import { formatPhone } from '@/lib/format';

type Field = 'name' | 'phone' | 'cityId' | 'area';

/** One short screen: name, mobile, city, area. */
export function OnboardingForm({
  user,
  cities,
  next,
  saveDetails,
}: {
  user: PublicUser;
  cities: CityInfo[];
  /** Where to go once saved (already checked to be a path on this site). */
  next: string;
  saveDetails: (input: UpdateMeBody) => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? '');
  const [phone, setPhone] = useState(user.phone ? formatPhone(user.phone) : '');
  const [cityId, setCityId] = useState<string | null>(user.cityId);
  const [area, setArea] = useState(user.area ?? '');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [savedNotLive, setSavedNotLive] = useState<CityInfo | null>(null);
  const [pending, startTransition] = useTransition();

  const city = cities.find((c) => c.id === cityId) ?? null;
  // Live cities first, then the ones coming soon.
  const items = [...cities]
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name))
    .map((c) => ({ id: c.id, label: c.name, supportingText: c.active ? c.state : 'Coming soon' }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    const checks = {
      name: nameSchema.safeParse(name),
      phone: phoneSchema.safeParse(phone),
      area: areaSchema.safeParse(area),
    };
    const found: Partial<Record<Field, string>> = {};
    for (const [field, check] of Object.entries(checks)) {
      if (!check.success) found[field as Field] = check.error.issues[0]!.message;
    }
    if (!cityId) found.cityId = 'Pick your city.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    startTransition(async () => {
      const result = await saveDetails({ name, phone, cityId: cityId!, area });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      if (city && !city.active) {
        setSavedNotLive(city);
        router.refresh();
        return;
      }
      router.push(next);
      router.refresh();
    });
  };

  if (savedNotLive) {
    return (
      <div className="surface-card rounded-3xl p-6 sm:p-8">
        <p className="eyebrow text-brand-secondary">Saved</p>
        <h2 className="headline text-display-xs text-primary mt-2">
          We're not in {savedNotLive.name} <em>just yet.</em>
        </h2>
        <p className="text-tertiary mt-3">
          Thanks for telling us where you are. Dhondo is opening city by city, and{' '}
          {savedNotLive.name} is on the list. We'll email you the day Captains there start taking
          requests.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button size="xl" color="primary" href="/">
            Back to home
          </Button>
          <Button size="xl" color="secondary" onClick={() => setSavedNotLive(null)}>
            Change city
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="surface-card flex flex-col gap-5 rounded-3xl p-5 sm:p-8"
    >
      <Input
        label="Your name"
        name="name"
        autoComplete="name"
        size="lg"
        value={name}
        onChange={setName}
        placeholder="What should Captains call you?"
        isInvalid={Boolean(errors.name)}
        hint={errors.name}
      />
      <Input
        label="Mobile number"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        size="lg"
        value={phone}
        onChange={setPhone}
        placeholder="98765 43210"
        isInvalid={Boolean(errors.phone)}
        hint={errors.phone ?? 'Only the Captain you book sees it, so they can call you.'}
      />
      <Select
        label="City"
        size="lg"
        placeholder="Pick your city"
        items={items}
        selectedKey={cityId}
        onSelectionChange={(key) => setCityId(key === null ? null : String(key))}
        isInvalid={Boolean(errors.cityId)}
        hint={errors.cityId}
      >
        {(item) => (
          <Select.Item id={item.id} label={item.label} supportingText={item.supportingText} />
        )}
      </Select>
      {city && !city.active && (
        <p className="bg-brand-50 text-brand-secondary ring-brand-200 rounded-xl px-4 py-3 text-sm ring-1 ring-inset">
          Dhondo isn't live in {city.name} yet. You can still save it, and we'll email you as soon
          as it is.
        </p>
      )}
      <Input
        label="Area or locality"
        name="area"
        autoComplete="address-level3"
        size="lg"
        icon={MarkerPin01}
        value={area}
        onChange={setArea}
        placeholder="e.g. Indiranagar, Sector 62"
        isInvalid={Boolean(errors.area)}
        hint={errors.area ?? 'Captains see this to know how far they have to come.'}
      />

      {message && <FormAlert>{message}</FormAlert>}

      <Button
        type="submit"
        size="xl"
        color="primary"
        isLoading={pending}
        iconTrailing={ArrowRight}
        className="mt-1 w-full"
      >
        Save and continue
      </Button>
    </form>
  );
}
