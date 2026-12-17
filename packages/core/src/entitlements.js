// Ownership checks used by gameplay. Gameplay never asks "did they pay?";
// it asks "is this unlocked?", and unlocks can come from play or from a store.
// Store-granted entitlements must come from a server that verified a receipt.

export class EntitlementSet {
  constructor(grants = []) { this.grants = new Set(grants); }
  has(id) {
    if (this.grants.has(id)) return true;
    for (const g of this.grants) if (g.endsWith('.*') && id.startsWith(g.slice(0, -1))) return true;
    return false;
  }
}

/** An outfit is usable if it was earned in play or granted by an entitlement. */
export const outfitUnlocked = (state, outfitId, entitlements) =>
  state.ownedOutfits.includes(outfitId) || entitlements.has(`outfit.${outfitId}`);
