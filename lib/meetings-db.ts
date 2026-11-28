import { neon } from '@neondatabase/serverless';
import type {
  Hymn,
  MeetingType,
  SacramentMeeting,
  SpeakerItem,
  WardBusinessItem,
} from './types';

export const PAGE_SIZE = 5;

export type MeetingInput = Omit<SacramentMeeting, 'id'>;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

interface MeetingRow {
  id: number;
  date: string;
  meeting_type: MeetingType;
  presiding: string;
  conducting: string;
  announcements: string[] | null;
  opening_hymn: Hymn;
  opening_prayer: string;
  ward_business: WardBusinessItem[] | null;
  stake_business: boolean;
  sacrament_hymn: Hymn;
  speakers: SpeakerItem[] | null;
  closing_hymn: Hymn;
  closing_prayer: string;
}

function getSql() {
  const url =
    process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.STORAGE_URL;
  if (!url) {
    throw new Error('Database connection string is not set');
  }
  return neon(url);
}

function isValidId(id: number): boolean {
  return Number.isInteger(id) && id >= 1 && id <= 2147483647;
}

function toMeeting(row: MeetingRow): SacramentMeeting {
  return {
    id: row.id,
    date: row.date,
    meetingType: row.meeting_type,
    presiding: row.presiding,
    conducting: row.conducting,
    announcements: row.announcements ?? [],
    openingHymn: row.opening_hymn,
    openingPrayer: row.opening_prayer,
    wardBusiness: row.ward_business ?? [],
    stakeBusiness: row.stake_business,
    sacramentHymn: row.sacrament_hymn,
    speakers: row.speakers ?? [],
    closingHymn: row.closing_hymn,
    closingPrayer: row.closing_prayer,
  };
}

export async function getMeetings(
  date?: string,
  query = '',
  page?: number,
): Promise<SacramentMeeting[]> {
  if (date && !DATE_PATTERN.test(date)) {
    return [];
  }
  const sql = getSql();
  const dateFilter = date ?? '';
  const term = query.trim();
  const limit = page ? PAGE_SIZE : 1000;
  const offset = page ? (page - 1) * PAGE_SIZE : 0;

  const rows = (await sql`
    SELECT id, to_char(date, 'YYYY-MM-DD') AS date, meeting_type, presiding,
           conducting, announcements, opening_hymn, opening_prayer, ward_business,
           stake_business, sacrament_hymn, speakers, closing_hymn, closing_prayer
    FROM meetings
    WHERE (${term}::text = ''
           OR presiding ILIKE '%' || ${term}::text || '%'
           OR conducting ILIKE '%' || ${term}::text || '%'
           OR meeting_type ILIKE '%' || ${term}::text || '%'
           OR speakers::text ILIKE '%' || ${term}::text || '%')
      AND (${dateFilter}::text = ''
           OR date = NULLIF(${dateFilter}::text, '')::date)
    ORDER BY meetings.date DESC
    LIMIT ${limit} OFFSET ${offset}
  `) as unknown as MeetingRow[];

  return rows.map(toMeeting);
}

export async function getMeetingsTotalPages(query = ''): Promise<number> {
  const sql = getSql();
  const term = query.trim();

  const rows = (await sql`
    SELECT COUNT(*)::int AS count
    FROM meetings
    WHERE (${term}::text = ''
           OR presiding ILIKE '%' || ${term}::text || '%'
           OR conducting ILIKE '%' || ${term}::text || '%'
           OR meeting_type ILIKE '%' || ${term}::text || '%'
           OR speakers::text ILIKE '%' || ${term}::text || '%')
  `) as unknown as { count: number }[];

  return Math.max(1, Math.ceil((rows[0]?.count ?? 0) / PAGE_SIZE));
}

export async function getMeetingById(
  id: number,
): Promise<SacramentMeeting | undefined> {
  if (!isValidId(id)) {
    return undefined;
  }
  const sql = getSql();

  const rows = (await sql`
    SELECT id, to_char(date, 'YYYY-MM-DD') AS date, meeting_type, presiding,
           conducting, announcements, opening_hymn, opening_prayer, ward_business,
           stake_business, sacrament_hymn, speakers, closing_hymn, closing_prayer
    FROM meetings
    WHERE id = ${id}
  `) as unknown as MeetingRow[];

  return rows[0] ? toMeeting(rows[0]) : undefined;
}

export async function addMeeting(meeting: MeetingInput): Promise<SacramentMeeting> {
  const sql = getSql();

  const rows = (await sql`
    INSERT INTO meetings (
      date, meeting_type, presiding, conducting, announcements, opening_hymn,
      opening_prayer, ward_business, stake_business, sacrament_hymn, speakers,
      closing_hymn, closing_prayer
    ) VALUES (
      ${meeting.date}::date,
      ${meeting.meetingType},
      ${meeting.presiding},
      ${meeting.conducting},
      ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(meeting.announcements ?? [])}::jsonb)),
      ${JSON.stringify(meeting.openingHymn)}::jsonb,
      ${meeting.openingPrayer},
      ${JSON.stringify(meeting.wardBusiness)}::jsonb,
      ${meeting.stakeBusiness},
      ${JSON.stringify(meeting.sacramentHymn)}::jsonb,
      ${JSON.stringify(meeting.speakers)}::jsonb,
      ${JSON.stringify(meeting.closingHymn)}::jsonb,
      ${meeting.closingPrayer}
    )
    RETURNING id
  `) as unknown as { id: number }[];

  const created = await getMeetingById(rows[0].id);
  if (!created) {
    throw new Error('The meeting was not created');
  }
  return created;
}

export async function updateMeeting(
  id: number,
  meeting: MeetingInput,
): Promise<SacramentMeeting | undefined> {
  if (!isValidId(id)) {
    return undefined;
  }
  const sql = getSql();

  const rows = (await sql`
    UPDATE meetings SET
      date = ${meeting.date}::date,
      meeting_type = ${meeting.meetingType},
      presiding = ${meeting.presiding},
      conducting = ${meeting.conducting},
      announcements = ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(meeting.announcements ?? [])}::jsonb)),
      opening_hymn = ${JSON.stringify(meeting.openingHymn)}::jsonb,
      opening_prayer = ${meeting.openingPrayer},
      ward_business = ${JSON.stringify(meeting.wardBusiness)}::jsonb,
      stake_business = ${meeting.stakeBusiness},
      sacrament_hymn = ${JSON.stringify(meeting.sacramentHymn)}::jsonb,
      speakers = ${JSON.stringify(meeting.speakers)}::jsonb,
      closing_hymn = ${JSON.stringify(meeting.closingHymn)}::jsonb,
      closing_prayer = ${meeting.closingPrayer}
    WHERE id = ${id}
    RETURNING id
  `) as unknown as { id: number }[];

  return rows[0] ? getMeetingById(rows[0].id) : undefined;
}

export async function deleteMeeting(id: number): Promise<boolean> {
  if (!isValidId(id)) {
    return false;
  }
  const sql = getSql();

  const rows = (await sql`
    DELETE FROM meetings WHERE id = ${id} RETURNING id
  `) as unknown as { id: number }[];

  return rows.length > 0;
}
