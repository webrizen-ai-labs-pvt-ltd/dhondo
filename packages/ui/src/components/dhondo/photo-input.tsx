'use client';

import { Camera01, ImagePlus, RefreshCw01 } from '@untitledui/icons';
import { useId, useRef, useState } from 'react';
import type { ActionResult, FileInfo, FileKind } from '@dhondo/shared';
import { cx } from '../../utils/cx';

/**
 * Picks a photo (camera on phones), shrinks it in the browser so uploads stay
 * small on mobile data, uploads it through the app's server action, and
 * shows it. The app serves saved photos at /files/<id>.
 */
export function PhotoInput({
  kind,
  value,
  onChange,
  upload,
  label,
  hint,
  capture,
  shape = 'rect',
  className,
  disabled,
}: {
  kind: FileKind;
  /** The saved file's id, if there is one. */
  value: string | null;
  onChange: (file: FileInfo) => void;
  /** A server action that forwards the form (`file`, `kind`) to the api. */
  upload: (form: FormData) => Promise<ActionResult<FileInfo>>;
  label: string;
  hint?: string;
  /** "user" opens the front camera (selfies), "environment" the back one. */
  capture?: 'user' | 'environment';
  shape?: 'rect' | 'circle';
  className?: string;
  disabled?: boolean;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const src = preview ?? (value ? `/files/${value}` : null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Choose a photo.');
      return;
    }
    setBusy(true);
    const local = URL.createObjectURL(file);
    setPreview(local);
    try {
      const small = await shrink(file);
      const form = new FormData();
      form.set('kind', kind);
      form.set('file', small, 'photo.jpg');
      const result = await upload(form);
      if (result.ok) onChange(result.data);
      else {
        setError(result.message);
        setPreview(null);
      }
    } catch {
      setError("That photo didn't upload. Try again.");
      setPreview(null);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-secondary">
        {label}
      </label>
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => input.current?.click()}
        className={cx(
          'group relative flex items-center justify-center overflow-hidden bg-secondary ring-1 ring-secondary transition ring-inset outline-focus-ring hover:ring-fg-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
          shape === 'circle' ? 'size-28 rounded-full' : 'aspect-[4/3] w-full rounded-2xl',
        )}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 px-4 text-center text-sm text-tertiary">
            {capture ? <Camera01 className="size-6" aria-hidden /> : <ImagePlus className="size-6" aria-hidden />}
            {shape === 'rect' && <span>Tap to add a photo</span>}
          </span>
        )}
        {src && !busy && !disabled && (
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-xs text-paper opacity-0 backdrop-blur transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <RefreshCw01 className="size-3" aria-hidden /> Change
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-ink/40 text-sm text-paper backdrop-blur-sm">
            Uploading…
          </span>
        )}
      </button>
      <input
        ref={input}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        capture={capture}
        className="sr-only"
        disabled={disabled || busy}
        onChange={(event) => pick(event.target.files?.[0])}
      />
      {error ? (
        <p role="alert" className="text-sm text-error-primary">
          {error}
        </p>
      ) : (
        hint && <p className="text-sm text-tertiary">{hint}</p>
      )}
    </div>
  );
}

/** Resizes to at most 1600px on the long side and re-encodes as JPEG (~200–500 KB). */
async function shrink(file: File, max = 1600, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file; // the browser can't decode it; let the api judge
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), 'image/jpeg', quality));
}
