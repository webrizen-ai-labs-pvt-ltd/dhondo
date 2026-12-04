'use client';

import { Edit03, Plus } from '@untitledui/icons';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  SERVICE_ICONS,
  type CityInfo,
  type ServiceIcon as ServiceIconName,
  type ServiceInfo,
} from '@dhondo/shared';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { Button } from '@dhondo/ui/base/buttons/button';
import { Toggle } from '@dhondo/ui/base/toggle/toggle';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { SERVICE_ICON_COMPONENTS, ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { cx } from '@dhondo/ui/utils/cx';
import { saveCity, saveService } from '@/app/actions';
import { fieldClass } from '@/lib/format';

type Result = { ok: true } | { ok: false; message: string };

/** Runs a save, shows its error, and refreshes the page when it works. */
function useSave() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (save: () => Promise<Result>, onDone?: () => void) => {
    setError(null);
    startTransition(async () => {
      const result = await save();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onDone?.();
      router.refresh();
    });
  };
  return { pending, error, run };
}

function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-error-primary text-sm">
      {error}
    </p>
  );
}

// ---------- services ----------

export function ServicesEditor({ services }: { services: ServiceInfo[] }) {
  const [adding, setAdding] = useState(false);
  const sorted = [...services].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  const nextOrder = sorted.length ? Math.min(999, sorted[sorted.length - 1]!.order + 10) : 10;

  return (
    <div className="flex flex-col gap-3">
      {adding ? (
        <div className="bg-secondary/60 ring-secondary rounded-2xl p-4 ring-1">
          <ServiceForm initial={null} nextOrder={nextOrder} onClose={() => setAdding(false)} />
        </div>
      ) : (
        <div>
          <Button color="secondary" iconLeading={Plus} onPress={() => setAdding(true)}>
            Add a service
          </Button>
        </div>
      )}
      {sorted.length === 0 && !adding && <p className="text-tertiary text-sm">No services yet.</p>}
      <ul className="divide-secondary flex flex-col divide-y">
        {sorted.map((service) => (
          <ServiceRow key={service.id} service={service} />
        ))}
      </ul>
    </div>
  );
}

function ServiceRow({ service }: { service: ServiceInfo }) {
  const [editing, setEditing] = useState(false);
  const { pending, error, run } = useSave();

  if (editing) {
    return (
      <li className="py-4">
        <ServiceForm
          initial={service}
          nextOrder={service.order}
          onClose={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-4 py-3">
      <IconTile size="sm">
        <ServiceIcon name={service.icon} />
      </IconTile>
      <div className="min-w-0 flex-1">
        <p className={cx('font-semibold', service.active ? 'text-primary' : 'text-tertiary')}>
          {service.name}
          {service.hindi && (
            <span lang="hi" className="text-tertiary ml-2 font-normal">
              {service.hindi}
            </span>
          )}
        </p>
        <p className="text-tertiary text-sm">Order {service.order}</p>
        <ErrorText error={error} />
      </div>
      <Toggle
        size="sm"
        label={service.active ? 'On' : 'Off'}
        isSelected={service.active}
        isDisabled={pending}
        aria-label={`Show ${service.name} to customers and new Captains`}
        onChange={(active) => run(() => saveService(service.id, { active }))}
      />
      <Button size="sm" color="tertiary" iconLeading={Edit03} onPress={() => setEditing(true)}>
        Edit
      </Button>
    </li>
  );
}

function ServiceForm({
  initial,
  nextOrder,
  onClose,
}: {
  initial: ServiceInfo | null;
  nextOrder: number;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [hindi, setHindi] = useState(initial?.hindi ?? '');
  const [icon, setIcon] = useState<ServiceIconName>(initial?.icon ?? 'tool');
  const [order, setOrder] = useState(String(initial?.order ?? nextOrder));
  const [active, setActive] = useState(initial?.active ?? true);
  const { pending, error, run } = useSave();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const body = { name, hindi: hindi.trim() || null, icon, order: Number(order), active };
        run(() => saveService(initial?.id ?? null, body), onClose);
      }}
    >
      <p className="text-primary font-semibold">
        {initial ? `Edit ${initial.name}` : 'New service'}
      </p>
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_8rem]">
        <label className="flex flex-col gap-1.5">
          <span className="text-secondary text-sm font-medium">Name</span>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            placeholder="e.g. AC repair"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-secondary text-sm font-medium">Hindi name (optional)</span>
          <input
            lang="hi"
            value={hindi}
            onChange={(e) => setHindi(e.target.value)}
            maxLength={40}
            placeholder="e.g. एसी रिपेयर"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-secondary text-sm font-medium">Order</span>
          <input
            type="number"
            min={0}
            max={999}
            value={order}
            onChange={(e) => setOrder(e.target.value)}
            className={fieldClass}
          />
        </label>
      </div>
      <p className="text-tertiary -mt-2 text-sm">
        Lower numbers come first in the list customers see.
      </p>

      <fieldset>
        <legend className="text-secondary text-sm font-medium">Icon</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {SERVICE_ICONS.map((name) => {
            const Icon = SERVICE_ICON_COMPONENTS[name];
            const selected = icon === name;
            return (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={name}
                aria-pressed={selected}
                onClick={() => setIcon(name)}
                className={cx(
                  'outline-focus-ring flex size-11 items-center justify-center rounded-xl ring-1 transition ring-inset focus-visible:outline-2',
                  selected
                    ? 'bg-ink text-marigold ring-ink'
                    : 'bg-primary text-fg-secondary ring-secondary hover:ring-primary',
                )}
              >
                <Icon className="size-5" aria-hidden />
              </button>
            );
          })}
        </div>
      </fieldset>

      <Toggle
        label="Show to customers and new Captains"
        hint="Switch off to hide it. Existing requests and Captain skills keep it."
        isSelected={active}
        onChange={setActive}
      />

      <ErrorText error={error} />
      <div className="flex gap-2">
        <Button type="submit" isLoading={pending} showTextWhileLoading>
          {initial ? 'Save' : 'Add service'}
        </Button>
        <Button color="secondary" onPress={onClose} isDisabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

// ---------- cities ----------

export function CitiesEditor({ cities }: { cities: CityInfo[] }) {
  const [adding, setAdding] = useState(cities.length === 0);
  const sorted = [...cities].sort(
    (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name),
  );

  return (
    <div className="flex flex-col gap-3">
      {adding ? (
        <div className="bg-secondary/60 ring-secondary rounded-2xl p-4 ring-1">
          <CityForm initial={null} onClose={() => setAdding(false)} canClose={cities.length > 0} />
        </div>
      ) : (
        <div>
          <Button color="secondary" iconLeading={Plus} onPress={() => setAdding(true)}>
            Add a city
          </Button>
        </div>
      )}
      <ul className="divide-secondary flex flex-col divide-y">
        {sorted.map((city) => (
          <CityRow key={city.id} city={city} />
        ))}
      </ul>
    </div>
  );
}

function CityRow({ city }: { city: CityInfo }) {
  const [editing, setEditing] = useState(false);
  const { pending, error, run } = useSave();

  if (editing) {
    return (
      <li className="py-4">
        <CityForm initial={city} onClose={() => setEditing(false)} canClose />
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className={cx('font-semibold', city.active ? 'text-primary' : 'text-tertiary')}>
          {city.name}
          <span className="text-tertiary ml-2 font-normal">{city.state}</span>
        </p>
        <Badge type="pill-color" size="sm" color={city.active ? 'success' : 'gray'}>
          {city.active ? 'Live' : 'Coming soon'}
        </Badge>
        <ErrorText error={error} />
      </div>
      <Toggle
        size="sm"
        label={city.active ? 'Live' : 'Off'}
        isSelected={city.active}
        isDisabled={pending}
        aria-label={`${city.name} takes requests`}
        onChange={(active) => run(() => saveCity(city.id, { active }))}
      />
      <Button size="sm" color="tertiary" iconLeading={Edit03} onPress={() => setEditing(true)}>
        Edit
      </Button>
    </li>
  );
}

function CityForm({
  initial,
  onClose,
  canClose,
}: {
  initial: CityInfo | null;
  onClose: () => void;
  canClose: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [state, setState] = useState(initial?.state ?? '');
  const [active, setActive] = useState(initial?.active ?? false);
  const { pending, error, run } = useSave();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveCity(initial?.id ?? null, { name, state, active }), onClose);
      }}
    >
      <p className="text-primary font-semibold">{initial ? `Edit ${initial.name}` : 'New city'}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-secondary text-sm font-medium">City</span>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Lucknow"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-secondary text-sm font-medium">State</span>
          <input
            required
            value={state}
            onChange={(e) => setState(e.target.value)}
            maxLength={60}
            placeholder="e.g. Uttar Pradesh"
            className={fieldClass}
          />
        </label>
      </div>
      <Toggle
        label="Live: take requests here"
        hint="Off means customers see it as coming soon and can't post requests there yet."
        isSelected={active}
        onChange={setActive}
      />
      <ErrorText error={error} />
      <div className="flex gap-2">
        <Button type="submit" isLoading={pending} showTextWhileLoading>
          {initial ? 'Save' : 'Add city'}
        </Button>
        {canClose && (
          <Button color="secondary" onPress={onClose} isDisabled={pending}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
