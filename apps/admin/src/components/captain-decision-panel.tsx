'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { CaptainDecision } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { Checkbox } from '@dhondo/ui/base/checkbox/checkbox';
import { cx } from '@dhondo/ui/utils/cx';
import { decideCaptain } from '@/app/actions';
import { fieldClass } from '@/lib/format';

const DECISIONS: Record<
  CaptainDecision,
  {
    label: string;
    done: string;
    explain: string;
    button: string;
    color: 'primary' | 'secondary' | 'primary-destructive';
  }
> = {
  approve: {
    label: 'Approve',
    done: 'Approved.',
    explain: 'They start seeing requests in their city right away. Their ID photos are deleted.',
    button: 'Approve Captain',
    color: 'primary',
  },
  request_changes: {
    label: 'Request changes',
    done: 'Sent back for changes.',
    explain: 'Sends the profile back so they can fix it and send it again.',
    button: 'Send back for changes',
    color: 'secondary',
  },
  reject: {
    label: 'Reject',
    done: 'Rejected.',
    explain:
      'They will not be a Captain. Any open offers are withdrawn and their ID photos are deleted.',
    button: 'Reject Captain',
    color: 'primary-destructive',
  },
  suspend: {
    label: 'Suspend',
    done: 'Suspended.',
    explain: 'Pauses them: they stop seeing requests and their open offers are withdrawn.',
    button: 'Suspend Captain',
    color: 'primary-destructive',
  },
  reinstate: {
    label: 'Reinstate',
    done: 'Reinstated.',
    explain: 'Makes their profile live again so they see requests.',
    button: 'Reinstate Captain',
    color: 'primary',
  },
};

const NEEDS_NOTE: CaptainDecision[] = ['request_changes', 'reject', 'suspend'];
const NEEDS_CONFIRM: CaptainDecision[] = ['reject', 'suspend'];

const CHECKLIST = [
  'The face in the profile photo matches the selfie',
  'The name on the profile matches the ID',
  'The ID is masked where it should be, and easy to read',
  'The bio is sensible and about their work',
];

export function CaptainDecisionPanel({
  captainId,
  captainName,
  decisions,
  showChecklist,
}: {
  captainId: string;
  captainName: string;
  decisions: CaptainDecision[];
  showChecklist: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [choice, setChoice] = useState<CaptainDecision | null>(
    decisions.length === 1 ? decisions[0]! : null,
  );
  const [note, setNote] = useState('');
  const [checked, setChecked] = useState<boolean[]>(CHECKLIST.map(() => false));
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (decisions.length === 0) {
    return (
      <p className="text-tertiary text-sm">
        Nothing to decide yet: the Captain hasn't sent their profile for review.
      </p>
    );
  }

  const needsNote = choice !== null && NEEDS_NOTE.includes(choice);
  const allChecked = checked.every(Boolean);

  const submit = () => {
    if (!choice) return;
    setError(null);
    if (needsNote && note.trim().length < 5) {
      setError('Write a short note for the Captain explaining why (at least 5 characters).');
      return;
    }
    if (NEEDS_CONFIRM.includes(choice)) {
      const verb = choice === 'reject' ? 'Reject' : 'Suspend';
      if (!window.confirm(`${verb} ${captainName}? They'll get an email with your note.`)) return;
    }
    startTransition(async () => {
      const result = await decideCaptain(captainId, {
        decision: choice,
        note: note.trim() || undefined,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setDone(`${DECISIONS[choice].done} ${captainName} has been emailed.`);
      if (showChecklist && result.data.nextId) {
        router.push(`/captains/${result.data.nextId}`);
      } else if (showChecklist) {
        router.push('/captains');
      } else {
        setChoice(null);
        setNote('');
        router.refresh();
      }
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {showChecklist && (
        <fieldset>
          <legend className="text-primary text-sm font-semibold">Before you decide</legend>
          <p className="text-tertiary text-sm">A guide for you; it isn't saved.</p>
          <div className="mt-3 flex flex-col gap-2.5">
            {CHECKLIST.map((item, i) => (
              <Checkbox
                key={item}
                label={item}
                isSelected={checked[i]}
                onChange={(value) =>
                  setChecked((prev) => prev.map((v, j) => (j === i ? value : v)))
                }
              />
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="text-primary text-sm font-semibold">Decision</legend>
        <div className="mt-2 flex flex-col gap-2">
          {decisions.map((decision) => {
            const active = choice === decision;
            return (
              <button
                key={decision}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setChoice(decision);
                  setError(null);
                }}
                className={cx(
                  'outline-focus-ring rounded-xl p-3 text-left ring-1 transition ring-inset focus-visible:outline-2',
                  active
                    ? 'bg-marigold/10 ring-marigold ring-2'
                    : 'bg-primary ring-secondary hover:ring-primary',
                )}
              >
                <span className="text-primary block text-sm font-semibold">
                  {DECISIONS[decision].label}
                </span>
                <span className="text-tertiary mt-0.5 block text-sm">
                  {DECISIONS[decision].explain}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {choice && (
        <label className="flex flex-col gap-1.5">
          <span className="text-primary text-sm font-semibold">
            Note to the Captain{needsNote ? '' : ' (optional)'}
          </span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
            maxLength={1000}
            placeholder={
              choice === 'request_changes'
                ? 'e.g. Your selfie is blurry. Please take a new one in good light.'
                : choice === 'approve' || choice === 'reinstate'
                  ? 'e.g. Welcome aboard!'
                  : 'Explain why, plainly and kindly.'
            }
            className={fieldClass}
          />
          <span className="text-tertiary text-sm">
            We email this to {captainName} and show it at the top of their Captain app.
          </span>
        </label>
      )}

      {choice === 'approve' && showChecklist && !allChecked && (
        <p className="text-warning-primary text-sm">
          You haven't ticked everything in the checklist yet.
        </p>
      )}
      {error && (
        <p role="alert" className="text-error-primary text-sm">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="text-success-primary text-sm">
          {done}
        </p>
      )}

      <Button
        size="lg"
        color={choice ? DECISIONS[choice].color : 'primary'}
        isDisabled={!choice || pending}
        isLoading={pending}
        showTextWhileLoading
        onPress={submit}
      >
        {choice ? DECISIONS[choice].button : 'Pick a decision'}
      </Button>
    </div>
  );
}
