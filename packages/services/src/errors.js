// Crash and error reporting boundary. A Sentry adapter will implement this once a
// project and DSN for AFTERLIFE exist; until then errors go to the console only.
export class ConsoleErrorReporter { capture(err, context = {}) { console.error('[afterlife]', err, context); } }
