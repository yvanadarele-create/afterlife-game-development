// Player identity boundary. Guest-only now; platform accounts (Steam, Epic, console, email) later.
export class GuestIdentity { constructor(id = 'guest') { this.id = id; this.kind = 'guest'; } async signIn() { return { ok: false, reason: 'Accounts are not available in this build.' }; } }
