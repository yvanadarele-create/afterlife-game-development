import { NotConnectedCommerce } from './commerce.js';
import { MemorySaveStore, BrowserLocalSaveStore } from './saves.js';
import { NoopAnalytics } from './analytics.js';
import { ConsoleErrorReporter } from './errors.js';
import { GuestIdentity } from './identity.js';

/**
 * One place that decides which implementation backs each service.
 * New integrations are added here as adapters; gameplay code does not change.
 */
export function createServices(overrides = {}) {
  const hasLocalStorage = typeof globalThis.localStorage !== 'undefined';
  return {
    commerce: overrides.commerce ?? new NotConnectedCommerce(),
    saves: overrides.saves ?? (hasLocalStorage ? new BrowserLocalSaveStore() : new MemorySaveStore()),
    analytics: overrides.analytics ?? new NoopAnalytics(),
    errors: overrides.errors ?? new ConsoleErrorReporter(),
    identity: overrides.identity ?? new GuestIdentity()
  };
}
