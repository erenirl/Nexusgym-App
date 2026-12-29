export interface AccessVerificationResult {
  granted: boolean;
  gateName: string;
  method: 'NFC' | 'QR';
  timestamp: string;
  token: string;
}

export interface AccessAdapter {
  generateRotatingPassToken: (memberId: string, nowMs?: number) => {
    token: string;
    secondsRemaining: number;
    windowIndex: number;
  };
  startNfcSession: (memberId: string, gateName?: string) => Promise<AccessVerificationResult>;
  validateTurnstileQr: (
    rawCode: string,
    memberId: string
  ) => Promise<AccessVerificationResult>;
}

const ROTATION_SECONDS = 30;

function fnv1aHash(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

/**
 * Local Expo-Go-safe access adapter.
 * Swap this implementation for CoreNFC / HCE + backend verification in Phase 2
 * without touching any UI component.
 */
export const accessAdapter: AccessAdapter = {
  generateRotatingPassToken(memberId: string, nowMs = Date.now()) {
    const epochSec = Math.floor(nowMs / 1000);
    const windowIndex = Math.floor(epochSec / ROTATION_SECONDS);
    const secondsRemaining = ROTATION_SECONDS - (epochSec % ROTATION_SECONDS);
    const digest = fnv1aHash(`${memberId}:${windowIndex}:NX-KEY`);
    return {
      token: `NXPASS|${memberId}|${windowIndex}|${digest}`,
      secondsRemaining,
      windowIndex,
    };
  },

  async startNfcSession(memberId: string, gateName = 'Main Turnstile A') {
    const { token } = this.generateRotatingPassToken(memberId);
    return {
      granted: true,
      gateName,
      method: 'NFC',
      timestamp: new Date().toISOString(),
      token,
    };
  },

  async validateTurnstileQr(rawCode: string, memberId: string) {
    const gateLabel = rawCode.toLowerCase().includes('express')
      ? 'Express Gate 2'
      : rawCode.toLowerCase().includes('studio')
      ? 'Studio Turnstile'
      : 'Main Turnstile';
    const { token } = this.generateRotatingPassToken(memberId);
    return {
      granted: true,
      gateName: gateLabel,
      method: 'QR',
      timestamp: new Date().toISOString(),
      token,
    };
  },
};

export const PASS_ROTATION_SECONDS = ROTATION_SECONDS;
