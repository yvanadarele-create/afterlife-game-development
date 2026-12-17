// Commerce boundary. The game talks only to this interface.
// Real providers (Steam, Epic, console stores, web checkout) arrive later as adapters,
// and every purchase must be verified on a server before an entitlement is granted.

/** @typedef {{available: boolean, reason?: string}} Availability */

export class CommerceProvider {
  /** @returns {Promise<Availability>} */ async availability() { throw new Error('not implemented'); }
  /** @returns {Promise<Array<{sku:string, displayPrice:string}>>} */ async listProducts() { throw new Error('not implemented'); }
  /** Starts a purchase in the platform's own UI. Must NOT grant anything itself. */ async beginPurchase(_sku) { throw new Error('not implemented'); }
  /** @returns {Promise<string[]>} entitlement ids verified by the server */ async fetchEntitlements() { throw new Error('not implemented'); }
}

/** Default until a store is connected: nothing is for sale, nothing is granted. */
export class NotConnectedCommerce extends CommerceProvider {
  async availability() { return { available: false, reason: 'No store is connected yet.' }; }
  async listProducts() { return []; }
  async beginPurchase(sku) { return { ok: false, sku, reason: 'Purchases are not available in this build.' }; }
  async fetchEntitlements() { return []; }
}
