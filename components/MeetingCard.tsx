import Link from 'next/link';
import type { SacramentMeeting } from '@/lib/types';
import { formatMeetingDate, meetingTypeLabel } from '@/lib/format';
import { deleteMeeting } from '@/lib/actions';
import DeleteMeetingButton from './DeleteMeetingButton';

interface MeetingCardProps {
  meeting: SacramentMeeting;
}

export default function MeetingCard({ meeting }: MeetingCardProps) {
  const speakerCount = meeting.speakers.filter((item) => item.type === 'speaker').length;
  const dateText = formatMeetingDate(meeting.date);

  return (
    <article className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">
        <Link href={`/meetings/${meeting.id}`} className="hover:underline">
          <time dateTime={meeting.date}>{dateText}</time>
        </Link>
      </h2>
      <p className="text-sm text-gray-600">{meetingTypeLabel(meeting.meetingType)}</p>
      <p className="mt-2 text-sm">Conducting: {meeting.conducting}</p>
      <p className="text-sm">Speakers: {speakerCount}</p>
      <div className="mt-4 flex items-center gap-3 print:hidden">
        <Link
          href={`/meetings/${meeting.id}/edit`}
          aria-label={`Edit the meeting on ${dateText}`}
          className="rounded border border-blue-900 px-3 py-1 text-blue-900 hover:bg-blue-50"
        >
          Edit
        </Link>
        <form action={deleteMeeting.bind(null, meeting.id)}>
          <DeleteMeetingButton label={`Delete the meeting on ${dateText}`} />
        </form>
      </div>
    </article>
  );
}
