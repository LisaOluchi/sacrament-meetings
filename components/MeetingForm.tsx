'use client';

import { useActionState } from 'react';
import type { State } from '@/lib/actions';
import type { MeetingType, SacramentMeeting } from '@/lib/types';

interface MeetingFormProps {
  action: (prevState: State, formData: FormData) => Promise<State>;
  meeting?: SacramentMeeting;
  submitLabel: string;
}

const initialState: State = { message: null, errors: {} };

const MEETING_TYPE_OPTIONS: { value: MeetingType; label: string }[] = [
  { value: 'regular', label: 'Regular' },
  { value: 'testimony', label: 'Fast and testimony' },
  { value: 'stake', label: 'Stake (no sacrament)' },
  { value: 'general', label: 'General (no sacrament)' },
  { value: 'special', label: 'Special' },
];

const inputClass = 'mt-1 w-full rounded border border-gray-400 px-3 py-2';

function Errors({ id, errors }: { id: string; errors?: string[] }) {
  return (
    <div id={`${id}-error`} aria-live="polite" className="mt-1 text-sm text-red-700">
      {errors?.map((message) => <p key={message}>{message}</p>)}
    </div>
  );
}

interface FieldProps {
  id: string;
  label: string;
  defaultValue: string;
  errors?: string[];
  hint?: string;
}

function describedBy(id: string, hint?: string): string {
  return hint ? `${id}-hint ${id}-error` : `${id}-error`;
}

function TextField({
  id,
  label,
  defaultValue,
  errors,
  hint,
  type = 'text',
}: FieldProps & { type?: 'text' | 'date' | 'number' }) {
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-gray-600">
          {hint}
        </p>
      ) : null}
      <input
        id={id}
        name={id}
        type={type}
        defaultValue={defaultValue}
        aria-describedby={describedBy(id, hint)}
        aria-invalid={errors && errors.length > 0 ? true : undefined}
        className={inputClass}
      />
      <Errors id={id} errors={errors} />
    </div>
  );
}

function TextArea({ id, label, defaultValue, errors, hint }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-gray-600">
          {hint}
        </p>
      ) : null}
      <textarea
        id={id}
        name={id}
        rows={4}
        defaultValue={defaultValue}
        aria-describedby={describedBy(id, hint)}
        aria-invalid={errors && errors.length > 0 ? true : undefined}
        className={inputClass}
      />
      <Errors id={id} errors={errors} />
    </div>
  );
}

export default function MeetingForm({ action, meeting, submitLabel }: MeetingFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  const initial: Record<string, string> = {
    date: meeting?.date ?? '',
    meetingType: meeting?.meetingType ?? 'regular',
    presiding: meeting?.presiding ?? '',
    conducting: meeting?.conducting ?? '',
    announcements: (meeting?.announcements ?? []).join('\n'),
    openingHymnNumber: meeting ? String(meeting.openingHymn.number) : '',
    openingHymnTitle: meeting?.openingHymn.title ?? '',
    openingPrayer: meeting?.openingPrayer ?? '',
    wardBusiness: (meeting?.wardBusiness ?? []).map((item) => item.description).join('\n'),
    sacramentHymnNumber: meeting ? String(meeting.sacramentHymn.number) : '',
    sacramentHymnTitle: meeting?.sacramentHymn.title ?? '',
    speakers: (meeting?.speakers ?? [])
      .filter((item) => item.type === 'speaker')
      .map((item) => `${item.name} | ${item.topic}`)
      .join('\n'),
    musicalNumbers: (meeting?.speakers ?? [])
      .filter((item) => item.type === 'musical-number')
      .map((item) => `${item.name} | ${item.topic}`)
      .join('\n'),
    closingHymnNumber: meeting ? String(meeting.closingHymn.number) : '',
    closingHymnTitle: meeting?.closingHymn.title ?? '',
    closingPrayer: meeting?.closingPrayer ?? '',
  };

  const value = (id: string): string => state.values?.[id] ?? initial[id] ?? '';
  const errorsFor = (id: string): string[] | undefined => state.errors[id];
  const stakeChecked = state.values
    ? state.values.stakeBusiness === 'on'
    : (meeting?.stakeBusiness ?? false);

  return (
    <form action={formAction} noValidate className="max-w-2xl space-y-5">
      <div aria-live="polite">
        {state.message ? (
          <p className="rounded bg-red-50 px-3 py-2 text-red-800">{state.message}</p>
        ) : null}
      </div>

      <TextField id="date" label="Meeting date" type="date" defaultValue={value('date')} errors={errorsFor('date')} />

      <div>
        <label htmlFor="meetingType" className="block font-semibold">
          Meeting type
        </label>
        <select
          id="meetingType"
          name="meetingType"
          defaultValue={value('meetingType')}
          aria-describedby="meetingType-error"
          aria-invalid={errorsFor('meetingType') ? true : undefined}
          className={inputClass}
        >
          {MEETING_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Errors id="meetingType" errors={errorsFor('meetingType')} />
      </div>

      <TextField id="presiding" label="Presiding" defaultValue={value('presiding')} errors={errorsFor('presiding')} />
      <TextField id="conducting" label="Conducting" defaultValue={value('conducting')} errors={errorsFor('conducting')} />

      <TextArea id="announcements" label="Announcements" hint="One announcement per line. Optional." defaultValue={value('announcements')} errors={errorsFor('announcements')} />

      <TextField id="openingHymnNumber" label="Opening hymn number" type="number" defaultValue={value('openingHymnNumber')} errors={errorsFor('openingHymnNumber')} />
      <TextField id="openingHymnTitle" label="Opening hymn title" defaultValue={value('openingHymnTitle')} errors={errorsFor('openingHymnTitle')} />
      <TextField id="openingPrayer" label="Opening prayer" defaultValue={value('openingPrayer')} errors={errorsFor('openingPrayer')} />

      <TextArea id="wardBusiness" label="Ward business" hint="One item per line. Optional." defaultValue={value('wardBusiness')} errors={errorsFor('wardBusiness')} />

      <div>
        <input
          id="stakeBusiness"
          name="stakeBusiness"
          type="checkbox"
          defaultChecked={stakeChecked}
          className="mr-2"
        />
        <label htmlFor="stakeBusiness" className="font-semibold">
          Stake business
        </label>
      </div>

      <TextField id="sacramentHymnNumber" label="Sacrament hymn number" type="number" defaultValue={value('sacramentHymnNumber')} errors={errorsFor('sacramentHymnNumber')} />
      <TextField id="sacramentHymnTitle" label="Sacrament hymn title" defaultValue={value('sacramentHymnTitle')} errors={errorsFor('sacramentHymnTitle')} />

      <TextArea id="speakers" label="Speakers" hint="One per line, written as Name | Topic. Optional." defaultValue={value('speakers')} errors={errorsFor('speakers')} />
      <TextArea id="musicalNumbers" label="Musical numbers" hint="One per line, written as Name | Piece. Optional." defaultValue={value('musicalNumbers')} errors={errorsFor('musicalNumbers')} />

      <TextField id="closingHymnNumber" label="Closing hymn number" type="number" defaultValue={value('closingHymnNumber')} errors={errorsFor('closingHymnNumber')} />
      <TextField id="closingHymnTitle" label="Closing hymn title" defaultValue={value('closingHymnTitle')} errors={errorsFor('closingHymnTitle')} />
      <TextField id="closingPrayer" label="Closing prayer" defaultValue={value('closingPrayer')} errors={errorsFor('closingPrayer')} />

      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-blue-900 px-5 py-2 text-white hover:bg-blue-800 disabled:opacity-60"
      >
        {isPending ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}
