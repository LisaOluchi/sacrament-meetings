import MeetingForm from '@/components/MeetingForm';
import { createMeeting } from '@/lib/actions';

export default async function NewMeetingPage() {
  await connection();

  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Create meeting</h1>
      <MeetingForm action={createMeeting} submitLabel="Create meeting" />
    </div>
  );
}
