'use client';

import { useEffect } from 'react';
import Link from 'next/link';

interface MeetingsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function MeetingsError({ error, reset }: MeetingsErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert">
      <h1 className="mb-4 text-3xl font-bold">Something went wrong</h1>
      <p className="mb-4">We could not complete that request. Please try again.</p>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded bg-blue-900 px-4 py-2 text-white hover:bg-blue-800"
        >
          Try Again
        </button>
        <Link href="/meetings" className="text-blue-900 underline">
          Back to meetings
        </Link>
      </div>
    </div>
  );
}
