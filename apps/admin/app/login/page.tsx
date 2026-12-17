'use client';

/**
 * Placeholder login form. No authentication logic yet - the auth spine arrives in a
 * later prompt. The form does not submit anywhere.
 */
export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Charity Connect</h1>
        <p className="text-sm text-slate-500">Administration panel</p>
      </header>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          // TODO: wire to the authentication module (later phase).
        }}
      >
        <div className="space-y-1">
          <label htmlFor="phone" className="block text-sm font-medium">
            Phone number
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="username"
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
            placeholder="+2519..."
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white"
        >
          Sign in
        </button>
      </form>
    </main>
  );
}
