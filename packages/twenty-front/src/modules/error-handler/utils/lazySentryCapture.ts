// Drop-in forwarders that fetch the error-reporting SDK on first use.
// A static import of @sentry/react from any boot-reachable module drags the
// whole SDK (including its replay and feedback subtrees) onto the entry
// bundle; reporting an error can afford the dynamic-import round trip.

type CaptureExceptionParameters = Parameters<
  typeof import('@sentry/react').captureException
>;

type CaptureMessageParameters = Parameters<
  typeof import('@sentry/react').captureMessage
>;

export const captureException = (...args: CaptureExceptionParameters): void => {
  void import('@sentry/react').then((Sentry) =>
    Sentry.captureException(...args),
  );
};

export const captureMessage = (...args: CaptureMessageParameters): void => {
  void import('@sentry/react').then((Sentry) => Sentry.captureMessage(...args));
};
