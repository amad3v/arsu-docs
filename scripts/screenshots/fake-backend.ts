// A fake of arsu's Rust backend. Arsu's frontend only talks to Rust through
// `invoke` and `listen` from `@tauri-apps/api`, which sit on
// `window.__TAURI_INTERNALS__`; `installFakeBackend` puts a stand-in there,
// mirroring `mockIPC` from `@tauri-apps/api/mocks`.
//
// `installFakeBackend` runs in the browser: Playwright serialises it with
// `page.addInitScript`, so it must stay self-contained (no imports, no
// references to anything outside its own body).

export type Theme = 'system' | 'light' | 'dark';

export interface FakeEntry {
  id: string;
  issuer: string | null;
  accountLabel: string;
  otpType: 'totp' | 'hotp';
  digits: number;
  period: number | null;
  algorithm: 'sha1' | 'sha256' | 'sha512';
  secretBase32: string;
  /** The code shown now, and the one after it. HOTP has no next code. */
  code: string;
  nextCode: string | null;
  counter?: number;
  /** The group it is in, if any. */
  groupId?: string;
}

export interface FakeGroup {
  id: string;
  name: string;
}

export interface FakeDevice {
  id: string;
  name: string;
  fingerprint: string;
  addedAt: number;
}

export interface FakeBiometric {
  supported: boolean;
  available: boolean;
  reason: 'no-hardware' | 'not-enrolled' | 'unavailable' | 'update-required' | 'unsupported' | null;
  enabled: boolean;
}

export interface FakeSyncSummary {
  peerName: string;
  added: number;
  updated: number;
  deleted: number;
  paired: boolean;
}

/** Everything the fake backend answers with: one scene's whole world, as plain JSON. */
export interface BackendConfig {
  vaultExists: boolean;
  unlocked: boolean;
  rooted: boolean;
  theme: Theme;
  autoLockMinutes: number;
  clipboardClearSeconds: number;
  oneGroupOpen: boolean;
  biometric: FakeBiometric;
  entries: FakeEntry[];
  groups: FakeGroup[];
  /** Added to the vault by `import_file`. */
  imported: FakeEntry[];
  /** The QR code SVG `export_entry_qr` returns, by entry id. */
  entryQr: Record<string, string>;
  thisDevice: FakeDevice;
  devices: FakeDevice[];
  invitation: { qrSvg: string; code: string; expiresAt: number };
  nearby: { address: string; pairing: boolean }[];
  syncSummary: FakeSyncSummary;
  importFile: { token: string; fileName: string; format: 'aegis' | 'twofas' };
  importSummary: {
    importedIds: string[];
    skipped: { label: string; reason: string }[];
    duplicates: { label: string; reason: string }[];
  };
  /** Base64 PNG that `pick_qr_image` returns; null means the picker is cancelled. */
  imagePng: string | null;
  about: {
    name: string;
    version: string;
    tauriVersion: string;
    webviewName: string;
    webviewVersion: string | null;
    vaultVersion: number;
    vaultPath: string | null;
    settingsPath: string | null;
  };
  diagnostic: {
    fileName: string;
    bytes: number;
    environment: string;
    records: number;
    latest: string;
    latestRecords: number;
  };
}

/** Runs in the page, before the app's own scripts. */
export function installFakeBackend(config: BackendConfig): void {
  // Commands the frontend may call that the fake answers with nothing.
  const noResultCommands = [
    'show_window',
    'record_activity',
    'report_ui_error',
    'copy_code',
    'copy_about_details',
    'open_link',
    'stop_bluetooth',
    'start_bluetooth_sync',
    'answer_root_warning',
  ];

  interface Internals {
    invoke: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
    transformCallback: (callback: (data: unknown) => void, once?: boolean) => number;
    unregisterCallback: (id: number) => void;
    runCallback: (id: number, data: unknown) => void;
    callbacks: Map<number, (data: unknown) => void>;
  }
  const w = window as unknown as {
    __TAURI_INTERNALS__: Internals;
    __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: (event: string, id: number) => void };
    __fakeBackendCalls: { cmd: string; args: unknown }[];
  };

  const state = {
    vaultExists: config.vaultExists,
    unlocked: config.unlocked,
    entries: config.entries.map((item) => ({ ...item })),
    groups: config.groups.map((group) => ({ ...group })),
    settings: {
      theme: config.theme,
      autoLockMinutes: config.autoLockMinutes,
      clipboardClearSeconds: config.clipboardClearSeconds,
      oneGroupOpen: config.oneGroupOpen,
    },
    biometric: { ...config.biometric },
    devices: config.devices.map((device) => ({ ...device })),
  };
  let nextId = 900;

  // An Error that also carries the backend's `kind`, as arsu's own tests build them.
  const fail = (kind: string, message: string): Promise<never> =>
    Promise.reject(Object.assign(new Error(message), { kind }));

  /** A code, with the seconds left in its time step as the (frozen) clock stands. */
  function codeOf(id: unknown) {
    const item = state.entries.find((candidate) => candidate.id === id);
    if (item === undefined) return fail('EntryNotFound', 'No such entry.');
    if (item.otpType === 'hotp') {
      return { code: item.code, expiresInSeconds: null, nextCode: null };
    }
    const period = item.period ?? 30;
    const secondsLeft = period - (Math.floor(Date.now() / 1000) % period);
    return { code: item.code, expiresInSeconds: secondsLeft, nextCode: item.nextCode };
  }

  function createGroup(name: string): string {
    nextId += 1;
    const group = { id: `group-${nextId}`, name };
    state.groups.push(group);
    return group.id;
  }

  function addFromUri(uri: string) {
    if (!uri.startsWith('otpauth://')) return fail('NotOtpauth', 'That is not an otpauth:// link.');
    const parsed = new URL(uri);
    const label = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
    const [issuerPart, account] = label.includes(':') ? label.split(':') : [null, label];
    nextId += 1;
    const item = {
      id: String(nextId),
      issuer: parsed.searchParams.get('issuer') ?? issuerPart,
      accountLabel: account,
      otpType: parsed.hostname === 'hotp' ? 'hotp' : 'totp',
      digits: 6,
      period: 30,
      algorithm: 'sha1',
      secretBase32: parsed.searchParams.get('secret') ?? '',
      code: '000000',
      nextCode: '000000',
    } as const;
    state.entries.push({ ...item });
    return item.id;
  }

  function handle(cmd: string, args: Record<string, unknown>): unknown {
    switch (cmd) {
      case 'vault_exists':
        return state.vaultExists;
      case 'is_unlocked':
        return state.unlocked;
      case 'create_vault':
        state.vaultExists = true;
        state.unlocked = true;
        return null;
      case 'unlock_vault':
        state.unlocked = true;
        return null;
      case 'unlock_with_biometric':
        // As if Android's prompt, which no screenshot can show, was dismissed.
        return fail('BiometricCancelled', 'Cancelled.');
      case 'lock_vault':
        state.unlocked = false;
        return null;
      case 'device_check':
        return { rooted: config.rooted, accepted: false };
      case 'biometric_status':
        return state.biometric;
      case 'enable_biometric_unlock':
        state.biometric.enabled = true;
        return null;
      case 'disable_biometric_unlock':
        state.biometric.enabled = false;
        return null;
      case 'list_entries':
        return state.entries.map((item) => ({
          id: item.id,
          issuer: item.issuer,
          accountLabel: item.accountLabel,
          otpType: item.otpType,
          digits: item.digits,
          period: item.period,
          groupId: item.groupId ?? null,
        }));
      case 'list_groups':
        return state.groups;
      case 'create_group':
        return createGroup(String(args.name));
      case 'rename_group': {
        const { groupId } = args;
        const newId = createGroup(String(args.name));
        state.groups = state.groups.filter((group) => group.id !== groupId);
        for (const item of state.entries) if (item.groupId === groupId) item.groupId = newId;
        return newId;
      }
      case 'delete_group':
        state.groups = state.groups.filter((group) => group.id !== args.groupId);
        for (const item of state.entries) if (item.groupId === args.groupId) delete item.groupId;
        return null;
      case 'delete_group_and_entries':
      case 'delete_group_and_entries_with_biometric':
        state.groups = state.groups.filter((group) => group.id !== args.groupId);
        state.entries = state.entries.filter((item) => item.groupId !== args.groupId);
        return null;
      case 'move_entries': {
        const ids = args.entryIds as string[];
        for (const item of state.entries.filter(({ id }) => ids.includes(id))) {
          if (args.groupId === null) delete item.groupId;
          else item.groupId = args.groupId as string;
        }
        return null;
      }
      case 'get_current_code':
        return codeOf(args.entryId);
      case 'add_entry_from_uri':
        return addFromUri(String(args.uri));
      case 'add_entry_manual': {
        const input = args.input as Record<string, unknown>;
        nextId += 1;
        state.entries.push({
          id: String(nextId),
          issuer: (input.issuer as string | null) ?? null,
          accountLabel: String(input.accountLabel),
          otpType: input.type === 'hotp' ? 'hotp' : 'totp',
          digits: Number(input.digits),
          period: input.type === 'hotp' ? null : Number(input.period),
          algorithm: input.algorithm as 'sha1' | 'sha256' | 'sha512',
          secretBase32: String(input.secretBase32),
          code: '000000',
          nextCode: '000000',
        });
        return String(nextId);
      }
      case 'delete_entry':
        state.entries = state.entries.filter((item) => item.id !== args.entryId);
        return null;
      case 'export_entry_qr':
      case 'export_entry_qr_with_biometric':
        return config.entryQr[String(args.entryId)] ?? fail('EntryNotFound', 'No such entry.');
      case 'pick_import_file':
        return config.importFile;
      case 'import_file':
        state.entries.push(...config.imported.map((item) => ({ ...item })));
        return config.importSummary;
      case 'export_to_aegis_file':
        return true;
      case 'pick_qr_image':
        return config.imagePng;
      case 'get_sync_overview':
        return { thisDevice: config.thisDevice, devices: state.devices };
      case 'remove_sync_device':
        state.devices = state.devices.filter((device) => device.id !== args.deviceId);
        return null;
      case 'export_sync_file':
      case 'export_join_file':
        return true;
      case 'import_sync_file':
        return null;
      case 'start_bluetooth_pairing':
        return config.invitation;
      case 'find_bluetooth_devices':
        return config.nearby;
      case 'sync_over_bluetooth':
      case 'join_over_bluetooth':
        return config.syncSummary;
      case 'get_settings':
        return state.settings;
      case 'update_settings': {
        const update = args.update as Record<string, unknown>;
        for (const [key, value] of Object.entries(update)) {
          if (value !== null && value !== undefined)
            Object.assign(state.settings, { [key]: value });
        }
        return state.settings;
      }
      case 'get_about_info':
        return config.about;
      case 'prepare_diagnostic_report':
        return config.diagnostic;
      case 'save_diagnostic_report':
        return true;
      default:
        if (noResultCommands.includes(cmd)) return null;
        console.error(`[fake backend] unhandled command: ${cmd}`);
        return fail('BackgroundTask', `The fake backend has no command "${cmd}".`);
    }
  }

  // The event plugin, as `mockIPC` does it: `listen` registers a callback and
  // asks the "plugin" to remember it; nothing in a screenshot ever emits.
  const listeners = new Map<string, number[]>();
  const callbacks = new Map<number, (data: unknown) => void>();
  let nextCallback = 1;
  w.__fakeBackendCalls = [];

  function route(cmd: string, args: Record<string, unknown>): unknown {
    switch (cmd) {
      case 'plugin:event|listen': {
        const event = String(args.event);
        listeners.set(event, [...(listeners.get(event) ?? []), Number(args.handler)]);
        return args.handler;
      }
      case 'plugin:event|unlisten':
        return null;
      default:
        return handle(cmd, args);
    }
  }

  w.__TAURI_INTERNALS__ = {
    invoke: (cmd, args = {}) => {
      w.__fakeBackendCalls.push({ cmd, args });
      return Promise.resolve(route(cmd, args));
    },
    transformCallback: (callback) => {
      nextCallback += 1;
      callbacks.set(nextCallback, callback);
      return nextCallback;
    },
    unregisterCallback: (id) => {
      callbacks.delete(id);
    },
    runCallback: (id, data) => {
      callbacks.get(id)?.(data);
    },
    callbacks,
  };
  w.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
    unregisterListener: (_event, id) => {
      callbacks.delete(id);
    },
  };
}
