import { signIn } from "@/auth";

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold">Login</h1>

      <form
        action={async (formData) => {
          "use server";
          await signIn("credentials", formData);
        }}
        className="mt-4 space-y-4"
      >
        <input
          name="username"
          placeholder="Username"
          className="w-full border p-2"
        />

        <input
          name="password"
          type="password"
          placeholder="Password"
          className="w-full border p-2"
        />

        <button type="submit" className="rounded bg-blue-600 px-4 py-2 text-white">
          Sign In
        </button>
      </form>

      <p className="mt-4 text-sm">
        Demo login: bishopric / password123
      </p>
    </main>
  );
}
