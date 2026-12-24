// The fictional vault every screenshot shows. Nothing here is a real service
// or a real secret: the issuers are invented, the secrets are placeholders and
// the codes are fixed strings (the fake backend never computes a one-time
// password), so every run draws the same pixels.

import { execFileSync } from 'node:child_process';

import type { BackendConfig, FakeEntry, FakeGroup } from './fake-backend.ts';

/**
 * The frozen "now": 09:41:40 UTC on a fixed day. Its epoch second is 40 mod 60,
 * so a 30-second code has 20 seconds left and every countdown is a third gone.
 */
export const FROZEN_TIME = Date.UTC(2026, 5, 14, 9, 41, 40);

function entry(
  id: string,
  issuer: string,
  accountLabel: string,
  code: string,
  nextCode: string | null,
  extra: Partial<FakeEntry> = {},
): FakeEntry {
  return {
    id,
    issuer,
    accountLabel,
    otpType: 'totp',
    digits: 6,
    period: 30,
    algorithm: 'sha1',
    secretBase32: 'JBSWY3DPEHPK3PXP',
    code,
    nextCode,
    ...extra,
  };
}

/** The account groups; the accounts in none are listed after them. */
export const GROUPS: FakeGroup[] = [
  { id: 'finance', name: 'Finance' },
  { id: 'personal', name: 'Personal' },
  { id: 'work', name: 'Work' },
];

export const ENTRIES: FakeEntry[] = [
  entry('0001', 'Northwind Mail', 'alex.rivera@northwind.example', '482915', '730164', {
    groupId: 'personal',
  }),
  entry('0002', 'Caravan Cloud', 'alex.rivera', '917305', '264851'),
  entry('0003', 'Palmyra Bank', 'a.rivera@palmyra.example', '350286', '118947', {
    groupId: 'finance',
  }),
  entry('0004', 'Oasis Git', 'arivera', '276431', '905512', { groupId: 'work' }),
  entry('0005', 'Dune VPN', 'alex@dunevpn.example', '58203947', '16740382', {
    digits: 8,
    algorithm: 'sha256',
    secretBase32: 'KRSXG5CTMVRXEZLUKN2XAZLSOQ',
    groupId: 'work',
  }),
  entry('0006', 'Amber Forum', 'alexr', '843019', '571226', { groupId: 'personal' }),
  entry('0007', 'Juniper Registry', 'alex.rivera', '294760', null, {
    otpType: 'hotp',
    period: null,
    counter: 7,
    groupId: 'work',
  }),
  entry('0008', 'Basalt Storage', 'rivera.alex@basalt.example', '671048', '389705'),
];

/** The accounts an import adds, for the import summary. */
export const IMPORTED: FakeEntry[] = [
  entry('0101', 'Cobalt Pay', 'alex.rivera@cobalt.example', '125908', '640371', {
    groupId: 'finance',
  }),
  entry('0102', 'Meridian Notes', 'alexr', '772436', '018594'),
  entry('0103', 'Tamarind Wiki', 'arivera', '439821', '256170'),
];

/** The account the "Add entry" form is shown filling in. */
export const NEW_ACCOUNT_URI =
  'otpauth://totp/Saffron%20Chat:alex.rivera?secret=JBSWY3DPEHPK3PXP&issuer=Saffron%20Chat';

export function otpauthUri(item: FakeEntry): string {
  const label = `${encodeURIComponent(item.issuer ?? '')}:${encodeURIComponent(item.accountLabel)}`;
  const base = `otpauth://${item.otpType}/${label}?secret=${item.secretBase32}`;
  const params = `&issuer=${encodeURIComponent(item.issuer ?? '')}&algorithm=${item.algorithm.toUpperCase()}&digits=${item.digits}`;
  return item.otpType === 'hotp'
    ? `${base}${params}&counter=${item.counter ?? 0}`
    : `${base}${params}&period=${item.period ?? 30}`;
}

/** An invitation as the typed field wants it: 55 characters in groups of five. */
export const INVITATION_CODE = 'K7PQM-3XWTD-9HNRA-2VEJB-6CYFG-4ZSUK-8MQLD-5TWXP-7NHRC-3VBJA-9YFEG';

/** What the invitation's QR code says. */
export const INVITATION_QR_TEXT = `ARSU-INVITE:${INVITATION_CODE.replaceAll('-', '')}`;

/** Seconds since the epoch, as the sync dialog's `expiresAt` and `addedAt` want them. */
const frozenSeconds = Math.floor(FROZEN_TIME / 1000);

/** Draws `text` as a QR code, with the system's `qrencode` (apt/pacman: qrencode). */
function qrencode(format: 'SVG' | 'PNG', text: string): Buffer {
  try {
    return execFileSync('qrencode', ['-t', format, '-m', '2', '-s', '8', '-o', '-', text], {
      maxBuffer: 1 << 20,
    });
  } catch (cause) {
    throw new Error('The `qrencode` program is needed to draw the fake QR codes.', { cause });
  }
}

export function qrSvg(text: string): string {
  return qrencode('SVG', text).toString('utf8');
}

export function qrPngBase64(text: string): string {
  return qrencode('PNG', text).toString('base64');
}

/** What About and the diagnostic report say of the app and the device it runs on. */
function appDetails(
  platform: 'phone' | 'desktop',
  version: string,
): { about: BackendConfig['about']; environment: string } {
  const phone = platform === 'phone';
  const vaultVersion = 3;
  const about = {
    name: 'Arsu',
    version,
    tauriVersion: '2.13.0',
    webviewName: phone ? 'Android System WebView' : 'WebKitGTK',
    webviewVersion: phone ? '140.0.7339.51' : '2.50.1',
    vaultVersion,
    vaultPath: phone ? null : '/home/alex/.local/share/arsu/vault',
    settingsPath: phone ? null : '/home/alex/.config/arsu/settings.json',
  };
  const environment = {
    app: {
      name: 'Arsu',
      version,
      build: 'release',
      commit: '4f1c9ab',
      vault_version: vaultVersion,
    },
    os: phone
      ? { name: 'Android', version: '14', detail: 'API 34' }
      : { name: 'Linux', version: 'Debian GNU/Linux 13 (trixie)', detail: '6.12.30-amd64' },
    ...(phone ? { device: { maker: 'Google', model: 'Pixel 8' } } : {}),
    arch: phone ? 'aarch64' : 'x86_64',
    locale: 'en-US',
    runtime: {
      tauri: about.tauriVersion,
      webview: `${about.webviewName} ${about.webviewVersion}`,
    },
  };
  return { about, environment: JSON.stringify(environment, null, 2) };
}

/**
 * The fake backend's starting state; each scene overrides what it needs.
 * `version` is the app's, which About shows.
 */
export function baseConfig(platform: 'phone' | 'desktop', version: string): BackendConfig {
  const { about, environment } = appDetails(platform, version);
  const entryQr: Record<string, string> = {};
  for (const item of ENTRIES) entryQr[item.id] = qrSvg(otpauthUri(item));

  return {
    vaultExists: true,
    unlocked: true,
    rooted: false,
    theme: 'light',
    autoLockMinutes: 5,
    clipboardClearSeconds: 30,
    oneGroupOpen: false,
    biometric: { supported: false, available: false, reason: 'unsupported', enabled: false },
    entries: ENTRIES,
    groups: GROUPS,
    imported: IMPORTED,
    entryQr,
    devices: [
      {
        id: 'a3f1c0de5b7e9a2d4c6f81b3e5d7092a4c6e8f0b2d4a6c8e0f1a3b5d7e9c1f30',
        name: 'Laptop',
        fingerprint: 'B4E2 91AC 07D3 5F68',
        addedAt: frozenSeconds - 41 * 86_400,
      },
      {
        id: '7d2b9e4f1a6c3085d7e2b4f9a1c60385e7d2b4f9a1c3068e5d7f2b4a9c1e3068',
        name: 'Pixel 8',
        fingerprint: '19FA C6D0 3B72 E85A',
        addedAt: frozenSeconds - 9 * 86_400,
      },
    ],
    thisDevice: {
      id: 'e91c4a7d2f60b38e5a1c9d4f7b206e83a5c1d9f4b7e2068a3c5e1d9f4b7a2c60',
      name: 'Workstation',
      fingerprint: '5C0D E7B1 42A9 F386',
      addedAt: frozenSeconds - 60 * 86_400,
    },
    invitation: {
      qrSvg: qrSvg(INVITATION_QR_TEXT),
      code: INVITATION_CODE,
      expiresAt: frozenSeconds + 10 * 60,
    },
    nearby: [
      { address: 'F0:2A:5B:7C:19:D4', pairing: false },
      { address: '3C:8E:41:D6:A0:7B', pairing: false },
    ],
    syncSummary: { peerName: 'Pixel 8', added: 2, updated: 1, deleted: 0, paired: false },
    importFile: { token: 'pick-1', fileName: 'aegis-backup-2026-06-10.json', format: 'aegis' },
    importSummary: {
      importedIds: IMPORTED.map((item) => item.id),
      skipped: [{ label: 'Old Intranet', reason: 'Its type is not supported.' }],
      duplicates: [{ label: 'Oasis Git (arivera)', reason: 'Already in the vault.' }],
    },
    imagePng: null,
    about,
    diagnostic: {
      fileName: 'arsu-diagnostic-20260614-094140.zip',
      bytes: 2_431,
      environment,
      records: 3,
      latestRecords: 3,
      latest:
        '2026-06-12T18:03:11Z WARN  sync: peer closed the connection before the end\n2026-06-12T18:03:41Z INFO  sync: finished with a device nearby\n2026-06-13T07:15:02Z WARN  clipboard: clearing took longer than expected',
    },
  };
}
