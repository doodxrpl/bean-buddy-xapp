// Live in-app mint — gated OFF. See MINT-IN-APP.md.
// These connectors match the build-a-bean-slot INTEGRATION.md shapes (startMint / waitForMint) so the Reveal tab can
// be wired once the site owner enables a scoped mint session. They must not call /bean/mint/* or spend anything
// while LIVE_MINT is false (the default), and they still refuse to call those endpoints if the flag is flipped
// before that session exists.
export const LIVE_MINT: boolean = false;

export type SignInfo = { qr?: string; link?: string; pushed?: boolean; expiresAt?: number };
export type SlotMintCtx = {
  showSign: (s: SignInfo) => void;
  setMintId: (id: string) => void;
  approved: () => void;
  failed: (e: { message: string; retry?: boolean }) => void;
  signal?: AbortSignal;
};

const OFF = 'Live minting is not on in this build. Nothing was sent to Beanville, and nothing was charged.';
const UNWIRED = 'The live-mint flag is on, but the mint connectors are not wired yet. Mint on xrplhome.io. Nothing was charged.';

/** True only when a future build has both turned the flag on and finished the server handshake. Today this is always false. */
export function liveMintEnabled() {
  return LIVE_MINT === true;
}

export async function startMint(_ctx: SlotMintCtx): Promise<{ mintId: string }> {
  // Deliberately no fetch, no /bean/mint/start, no Xaman payload.
  throw new Error(LIVE_MINT ? UNWIRED : OFF);
}

export async function waitForMint(_ctx: SlotMintCtx & { mintId: string }): Promise<never> {
  throw new Error(LIVE_MINT ? UNWIRED : OFF);
}
