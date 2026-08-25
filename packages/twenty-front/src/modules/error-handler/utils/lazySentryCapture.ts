import type * as SentryReact from '@sentry/react';

// Drop-in forwarders that fetch the error-reporting SDK on first use.
// A static import of @sentry/react from any boot-reachable module drags the
// whole SDK (including its replay and feedback subtrees) onto the entry
// bundle; reporting an error can afford the dynamic-import round trip.

export const captureException = (
  ...args: Parameters<typeof SentryReact.captureException>
): void => {
  void import('@sentry/react').then((Sentry) =>
    Sentry.captureException(...args),
  );
};

export const captureMessage = (
  ...args: Parameters<typeof SentryReact.captureMessage>
): void => {
  void import('@sentry/react').then((Sentry) => Sentry.captureMessage(...args));
};
