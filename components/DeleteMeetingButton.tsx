'use client';

interface DeleteMeetingButtonProps {
  label: string;
}

export default function DeleteMeetingButton({ label }: DeleteMeetingButtonProps) {
  return (
    <button
      type="submit"
      aria-label={label}
      onClick={(event) => {
        if (!window.confirm('Delete this meeting? This cannot be undone.')) {
          event.preventDefault();
        }
      }}
      className="rounded border border-red-700 px-3 py-1 text-red-700 hover:bg-red-50"
    >
      Delete
    </button>
  );
}
