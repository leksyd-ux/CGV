export function StorefrontLoading() {
  return (
    <div className="min-h-screen bg-background" role="status" aria-live="polite">
      <span className="sr-only">Loading your storefront...</span>
      <div
        aria-hidden="true"
        className="border-b border-outline-variant bg-surface"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-small-spacing px-base-spacing py-small-spacing sm:px-extra-large-spacing">
          <div className="flex items-center justify-between gap-small-spacing">
            <div className="flex items-center gap-base-spacing">
              <div className="h-10 w-10 animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
              <div className="flex flex-col gap-extra-small-spacing">
                <div className="h-4 w-24 animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
                <div className="h-3 w-32 animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
              </div>
            </div>
            <div className="h-11 w-24 animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
          </div>
          <div className="flex gap-small-spacing">
            <div className="h-11 w-24 animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
            <div className="h-11 w-24 animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="mx-auto flex w-full max-w-6xl flex-col gap-very-large-spacing px-base-spacing py-large-spacing sm:px-extra-large-spacing"
      >
        <div className="flex max-w-2xl flex-col gap-small-spacing">
          <div className="h-3 w-28 animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
          <div className="h-9 w-2/3 animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
          <div className="h-5 w-full animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
        </div>
        <div className="grid gap-base-spacing md:grid-cols-2">
          <div className="flex h-64 flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing motion-reduce:animate-none">
            <div className="flex items-center gap-base-spacing">
              <div className="h-12 w-12 animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
              <div className="flex flex-col gap-extra-small-spacing">
                <div className="h-3 w-20 animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
                <div className="h-6 w-44 animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
              </div>
            </div>
            <div className="h-5 w-full animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
            <div className="mt-auto h-20 w-full animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
          </div>
          <div className="flex h-64 flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing motion-reduce:animate-none">
            <div className="flex items-center gap-base-spacing">
              <div className="h-12 w-12 animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
              <div className="flex flex-col gap-extra-small-spacing">
                <div className="h-3 w-20 animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
                <div className="h-6 w-44 animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
              </div>
            </div>
            <div className="h-5 w-full animate-pulse rounded-small bg-surface-variant motion-reduce:animate-none" />
            <div className="mt-auto h-20 w-full animate-pulse rounded-medium bg-surface-variant motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
