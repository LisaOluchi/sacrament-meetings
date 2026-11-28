import Link from 'next/link';

export default function NotFound() {
  return (
    <div>
      <h1 className="mb-4 text-3xl font-bold">Meeting not found</h1>
      <p className="mb-4">We could not find that meeting. It may have been deleted.</p>
      <Link href="/meetings" className="text-blue-900 underline">
        Back to meetings
      </Link>
    </div>
  );
}
