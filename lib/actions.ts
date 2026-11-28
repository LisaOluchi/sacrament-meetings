'use server';

import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';
import {
  addMeeting,
  deleteMeeting as deleteMeetingRecord,
  updateMeeting as updateMeetingRecord,
  type MeetingInput,
} from './meetings-db';
import type { SacramentMeeting, SpeakerItem } from './types';

export type State = {
  message: string | null;
  errors: Record<string, string[]>;
  values?: Record<string, string>;
};

const MEETING_TYPES = ['testimony', 'regular', 'stake', 'general', 'special'] as const;

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const HYMN_MESSAGE = 'Enter a hymn number from 1 to 1000.';

const hymnNumber = z.coerce
  .number({ message: HYMN_MESSAGE })
  .int(HYMN_MESSAGE)
  .min(1, HYMN_MESSAGE)
  .max(1000, HYMN_MESSAGE);

const requiredText = (message: string) =>
  z.string().trim().min(1, message).max(255, 'Keep this under 255 characters.');

const longText = z.string().max(2000, 'Keep this under 2000 characters.');

const MeetingFormSchema = z.object({
  date: z.string().refine(isRealDate, 'Enter a valid date.'),
  meetingType: z.enum(MEETING_TYPES, { message: 'Choose a meeting type.' }),
  presiding: requiredText('Enter who is presiding.'),
  conducting: requiredText('Enter who is conducting.'),
  announcements: longText,
  openingHymnNumber: hymnNumber,
  openingHymnTitle: requiredText('Enter the opening hymn title.'),
  openingPrayer: requiredText('Enter who is giving the opening prayer.'),
  wardBusiness: longText,
  stakeBusiness: z.boolean(),
  sacramentHymnNumber: hymnNumber,
  sacramentHymnTitle: requiredText('Enter the sacrament hymn title.'),
  speakers: longText,
  musicalNumbers: longText,
  closingHymnNumber: hymnNumber,
  closingHymnTitle: requiredText('Enter the closing hymn title.'),
  closingPrayer: requiredText('Enter who is giving the closing prayer.'),
});

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? '');
}

function readForm(formData: FormData) {
  return {
    date: text(formData, 'date'),
    meetingType: text(formData, 'meetingType'),
    presiding: text(formData, 'presiding'),
    conducting: text(formData, 'conducting'),
    announcements: text(formData, 'announcements'),
    openingHymnNumber: text(formData, 'openingHymnNumber'),
    openingHymnTitle: text(formData, 'openingHymnTitle'),
    openingPrayer: text(formData, 'openingPrayer'),
    wardBusiness: text(formData, 'wardBusiness'),
    stakeBusiness: formData.get('stakeBusiness') === 'on',
    sacramentHymnNumber: text(formData, 'sacramentHymnNumber'),
    sacramentHymnTitle: text(formData, 'sacramentHymnTitle'),
    speakers: text(formData, 'speakers'),
    musicalNumbers: text(formData, 'musicalNumbers'),
    closingHymnNumber: text(formData, 'closingHymnNumber'),
    closingHymnTitle: text(formData, 'closingHymnTitle'),
    closingPrayer: text(formData, 'closingPrayer'),
  };
}

function toValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string' && !key.startsWith('$ACTION')) {
      values[key] = value;
    }
  }
  return values;
}

function parseLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function parsePeople(
  value: string,
  type: SpeakerItem['type'],
  field: string,
  errors: Record<string, string[]>,
): SpeakerItem[] {
  const items: SpeakerItem[] = [];
  parseLines(value).forEach((line, index) => {
    const [name, ...rest] = line.split('|');
    const topic = rest.join('|').trim();
    if (!name.trim() || !topic) {
      (errors[field] ??= []).push(`Line ${index + 1}: write it as Name | Topic.`);
      return;
    }
    items.push({ name: name.trim(), topic, type });
  });
  return items;
}

function validate(formData: FormData): { data: MeetingInput } | { state: State } {
  const raw = readForm(formData);
  const result = MeetingFormSchema.safeParse(raw);
  const errors: Record<string, string[]> = {};

  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      (errors[key] ??= []).push(issue.message);
    }
  }

  const speakers = parsePeople(raw.speakers, 'speaker', 'speakers', errors);
  const music = parsePeople(raw.musicalNumbers, 'musical-number', 'musicalNumbers', errors);

  if (!result.success || Object.keys(errors).length > 0) {
    return {
      state: {
        message: 'Please fix the errors below.',
        errors,
        values: toValues(formData),
      },
    };
  }

  const d = result.data;
  return {
    data: {
      date: d.date,
      meetingType: d.meetingType,
      presiding: d.presiding,
      conducting: d.conducting,
      announcements: parseLines(d.announcements),
      openingHymn: { number: d.openingHymnNumber, title: d.openingHymnTitle },
      openingPrayer: d.openingPrayer,
      wardBusiness: parseLines(d.wardBusiness).map((description) => ({ description })),
      stakeBusiness: d.stakeBusiness,
      sacramentHymn: { number: d.sacramentHymnNumber, title: d.sacramentHymnTitle },
      speakers: [...speakers, ...music],
      closingHymn: { number: d.closingHymnNumber, title: d.closingHymnTitle },
      closingPrayer: d.closingPrayer,
    },
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  );
}

function duplicateDateState(formData: FormData): State {
  return {
    message: 'Please fix the errors below.',
    errors: { date: ['A meeting is already planned for that date.'] },
    values: toValues(formData),
  };
}

export async function createMeeting(
  prevState: State,
  formData: FormData,
): Promise<State> {
  const outcome = validate(formData);
  if ('state' in outcome) {
    return outcome.state;
  }

  try {
    await addMeeting(outcome.data);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return duplicateDateState(formData);
    }
    console.error('createMeeting failed:', error);
    throw new Error('Could not create the meeting. Please try again.');
  }

  revalidatePath('/meetings');
  redirect('/meetings');
}

export async function updateMeeting(
  id: number,
  prevState: State,
  formData: FormData,
): Promise<State> {
  const outcome = validate(formData);
  if ('state' in outcome) {
    return outcome.state;
  }

  let updated: SacramentMeeting | undefined;
  try {
    updated = await updateMeetingRecord(id, outcome.data);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return duplicateDateState(formData);
    }
    console.error('updateMeeting failed:', error);
    throw new Error('Could not update the meeting. Please try again.');
  }

  if (!updated) {
    notFound();
  }

  revalidatePath('/meetings');
  revalidatePath(`/meetings/${id}`);
  redirect('/meetings');
}

export async function deleteMeeting(id: number): Promise<void> {
  try {
    await deleteMeetingRecord(id);
  } catch (error) {
    console.error('deleteMeeting failed:', error);
    throw new Error('Could not delete the meeting. Please try again.');
  }

  revalidatePath('/meetings');
  redirect('/meetings');
}
