"use client";

type DeleteSongButtonProps = {
  action: string;
  slug: string;
  compact?: boolean;
};

export default function DeleteSongButton({
  action,
  slug,
  compact = false,
}: DeleteSongButtonProps) {
  return (
    <form
      action={action}
      method="post"
      onSubmit={(event) => {
        const confirmed = window.confirm(`Se eliminara la cancion "${slug}". Esta accion no se puede deshacer.`);
        if (!confirmed) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="slug" value={slug} />
      <button
        type="submit"
        className={
          compact
            ? "inline-flex items-center justify-center w-7 h-7 rounded-lg bg-red-600 text-white transition hover:bg-red-700"
            : "inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 sm:w-auto"
        }
        title="Eliminar"
      >
        <svg className={compact ? "w-3.5 h-3.5" : "w-4 h-4"} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
        {!compact ? "Eliminar" : null}
      </button>
    </form>
  );
}
