// Turns database/network errors into a plain explanation plus the next step.
export function friendlyError(raw: string): { text: string; hint?: string } {
  const m = raw || ''
  if (/does not exist|schema cache|could not find (the )?(table|column)/i.test(m))
    return { text: 'This feature needs a one-time database update.', hint: 'Use the yellow “database setup” box at the top: Copy setup SQL → paste in Supabase → Run.' }
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(m))
    return { text: 'No internet connection, so this was not saved.', hint: 'Check your connection and try again.' }
  if (/jwt|expired|not authenticated|invalid claim|refresh token/i.test(m))
    return { text: 'Your login session expired.', hint: 'Log out and log in again.' }
  if (/row-level security|permission denied/i.test(m))
    return { text: 'The database did not allow this.', hint: 'Log out and in again. If it keeps happening, run the setup SQL once more.' }
  if (/duplicate key|already exists/i.test(m)) return { text: 'That already exists.' }
  return { text: 'Something went wrong while talking to the database.', hint: 'Try again in a moment.' }
}

export default function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const f = friendlyError(message)
  return (
    <div className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm" role="alert">
      <p className="font-medium text-danger">{f.text}</p>
      {f.hint && <p className="mt-0.5 text-mist">{f.hint}</p>}
      <p className="mt-1 break-words text-xs text-mist">Details: {message}</p>
      {onRetry && <button onClick={onRetry} className="btn-ghost mt-2 !py-1">Try again</button>}
    </div>
  )
}
