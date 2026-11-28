import { Suspense } from 'react';
import Link from 'next/link';
import MeetingCard from '@/components/MeetingCard';
import MeetingSearch from '@/components/MeetingSearch';
import Pagination from '@/components/Pagination';
import { getMeetings, getMeetingsTotalPages } from '@/lib/meetings-db';

interface MeetingsPageProps {
  searchParams: Promise<{ query?: string; page?: string }>;
}

async function MeetingResults({ searchParams }: MeetingsPageProps) {
  const { query = '', page = '1' } = await searchParams;
  const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);

  const [meetings, totalPages] = await Promise.all([
    getMeetings(undefined, query, currentPage),
    getMeetingsTotalPages(query),
  ]);

  return (
    <>
      {meetings.length === 0 ? (
        <p>No meetings found.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {meetings.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} />
          ))}
        </div>
      )}
      <Pagination totalPages={totalPages} />
    </>
  );
}

export default function MeetingsPage({ searchParams }: MeetingsPageProps) {
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">All meetings</h1>
        <Link
          href="/meetings/new"
          className="rounded bg-blue-900 px-4 py-2 text-white hover:bg-blue-800 print:hidden"
        >
          New meeting
        </Link>
      </div>
      <Suspense fallback={null}>
        <MeetingSearch />
      </Suspense>
      <Suspense
        fallback={
          <p role="status" className="text-gray-600">
            Loading meetings...
          </p>
        }
      >
        <MeetingResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
