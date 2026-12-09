import type { Metadata } from "next";
import MeetingForm from "@/components/MeetingForm";
import { createMeeting } from "@/lib/actions";

export const metadata: Metadata = {
  title: "Create Meeting",
  description: "Create and manage sacrament meeting schedules.",
};

export default function NewMeetingPage() {
  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Create meeting</h1>
      <MeetingForm action={createMeeting} submitLabel="Create meeting" />
    </div>
  );
}