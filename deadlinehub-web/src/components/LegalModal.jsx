import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function LegalModal({ type, onClose }) {
  useEffect(() => {
    if (!type) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [type, onClose]);

  if (!type) return null;

  const isTerms = type === 'terms';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-xl flex-col border border-white/15 bg-[#181a17] text-stone-200 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2
              id="legal-modal-title"
              className="font-serif text-2xl font-semibold text-white"
            >
              {isTerms ? 'Terms of Service' : 'Privacy Policy'}
            </h2>
            <p className="mt-0.5 text-xs text-stone-400">
              Last updated: December 12, 2026
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-stone-400 transition hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-stone-300">
          {isTerms ? (
            <>
              <p>
                <strong className="text-white">DeadlineHub</strong> is a
                student-built project created to help you stay on top of
                deadlines and study sessions—not a commercial organization. By
                creating an account or using the app, you agree to a few simple
                ground rules:
              </p>
              <ul className="list-disc space-y-3 pl-5">
                <li>
                  <strong className="text-white">Your account:</strong> Keep
                  your password safe and don&apos;t create fake or spam
                  accounts. You are responsible for any activity under your
                  account.
                </li>
                <li>
                  <strong className="text-white">
                    No guarantees (&ldquo;as is&rdquo;):
                  </strong>{' '}
                  Because DeadlineHub is an independent student project that is
                  actively being built and updated, bugs, downtime, or feature
                  changes may happen. Please don&apos;t rely on it as your{' '}
                  <em>only</em> reminder for high-stakes exams or submissions—we
                  aren&apos;t responsible if a glitch or outage leads to a
                  missed deadline or lost study log.
                </li>
                <li>
                  <strong className="text-white">Your stuff:</strong> All the
                  deadlines, tasks, and timer sessions you log belong to you.
                  Any custom timer wallpapers you upload stay locally in your own
                  browser (<code className="text-stone-200">localStorage</code>
                  ), so make sure you have the right to use whatever images you
                  choose.
                </li>
                <li>
                  <strong className="text-white">Play fair:</strong> Don&apos;t
                  try to break, scrape, overload, or exploit the site. Accounts
                  abusing the platform may be removed.
                </li>
              </ul>
            </>
          ) : (
            <>
              <p>
                We respect your privacy and have zero interest in selling or
                mining your data. Here is what DeadlineHub collects and how it
                is used:
              </p>
              <ul className="list-disc space-y-3 pl-5">
                <li>
                  <strong className="text-white">Account info:</strong> When
                  you sign up with email, we store your username, email address,
                  and an encrypted (hashed) version of your password—we can
                  never see your actual password. If you use{' '}
                  <strong className="text-white">Continue with Google</strong>,
                  we only receive your basic Google profile info (name, email,
                  and profile picture) to sign you in.
                </li>
                <li>
                  <strong className="text-white">
                    Your deadlines &amp; timer logs:
                  </strong>{' '}
                  We save the tasks, deadlines, and Pomodoro/stopwatch sessions
                  you create in our database so your progress syncs whenever you
                  log back in.
                </li>
                <li>
                  <strong className="text-white">
                    Browser storage (
                    <code className="text-stone-200">localStorage</code>):
                  </strong>{' '}
                  Your timer theme preferences and any custom background image
                  you upload are saved directly in your browser on your device.
                  Those images are never uploaded to our servers.
                </li>
                <li>
                  <strong className="text-white">How we use your data:</strong>{' '}
                  Strictly to keep your account working and display your
                  deadlines and study stats. We don&apos;t run ads, track you
                  across other sites, or share your info with third parties
                  (aside from the hosting, database, and Google login services
                  that keep the app running).
                </li>
                <li>
                  <strong className="text-white">Deleting your data:</strong>{' '}
                  You can remove your custom timer background anytime right
                  inside the timer or by clearing your browser storage. To
                  delete your account and saved records, reach out to the
                  project creators directly or submit a deletion request through
                  the app.
                </li>
              </ul>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-white/10 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#a3c460] px-4 py-2 text-sm font-semibold text-[#161915] transition hover:brightness-105"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}