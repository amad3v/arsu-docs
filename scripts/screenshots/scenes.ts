// The screenshots to take. A scene is a name, a description for the manual,
// and, per platform, the clicks that reach it. The steps are data, not code, so
// the manifest lists exactly the labels the runner clicked: they are read from
// the same place, and cannot drift apart.

import { INVITATION_CODE, INVITATION_QR_TEXT, NEW_ACCOUNT_URI, qrPngBase64 } from './data.ts';

import type { BackendConfig } from './fake-backend.ts';

export type Platform = 'phone' | 'desktop';

/** What a step finds: a control by its role and accessible name, or a field by label or placeholder. */
export type Step =
  | { click: string; role?: 'button' | 'menuitem' | 'tab' | 'switch'; exact?: boolean }
  | { hover: string; role: 'menuitem' }
  | { fill: string; text: string; by?: 'label' | 'placeholder' }
  | { check: string }
  /** Drags an account's row by that many px, and holds it there unless `release`. */
  | { swipe: string; by: number; release?: boolean }
  | { settle: number };

export interface Plan {
  /** Changes the fake backend's starting state. */
  backend?: (config: BackendConfig) => void;
  steps: Step[];
}

export interface Scene {
  id: string;
  description: string;
  phone?: Plan;
  desktop?: Plan;
}

const click = (
  name: string,
  extra: { exact?: boolean; role?: 'menuitem' | 'tab' | 'switch' } = {},
): Step => ({ click: name, ...extra });

const fill = (label: string, text: string, by: 'label' | 'placeholder' = 'label'): Step => ({
  fill: label,
  text,
  by,
});

const PASSWORD = 'correct horse battery staple';

/** A row to swipe, by the button that copies its code. */
const SWIPED_ROW = 'Copy the code for Amber Forum';

/** A row's "⋮" button, named after the account as the row shows it. */
const ROW_ACTIONS = 'More actions for Palmyra Bank (a.rivera@palmyra.example)';

// Where the two interfaces keep the same things.
const PHONE_PLUS = click('Add, import or export');
const PHONE_SETTINGS = click('Settings');
const PHONE_SYNC = [PHONE_SETTINGS, click('Sync with your devices')];
const PHONE_ABOUT = [PHONE_SETTINGS, click('About Arsu')];
const DESKTOP_SETTINGS = click('Settings');
const PHONE_GROUPS = [PHONE_SETTINGS, click('Groups')];
const DESKTOP_GROUPS = [DESKTOP_SETTINGS, click('Groups…', { role: 'menuitem' })];
const DESKTOP_ABOUT = [DESKTOP_SETTINGS, click('About Arsu', { role: 'menuitem' })];

type Backend = (config: BackendConfig) => void;

/** The phone with biometric unlock available, and (or not) turned on. */
function phoneBiometric(enabled: boolean): Backend {
  return (config) => {
    config.biometric = { supported: true, available: true, reason: null, enabled };
  };
}

const locked: Backend = (config) => {
  config.unlocked = false;
};

const noVault: Backend = (config) => {
  config.vaultExists = false;
  config.unlocked = false;
};

const lockedWithBiometric: Backend = (config) => {
  locked(config);
  phoneBiometric(true)(config);
};

const lockedOfferingBiometric: Backend = (config) => {
  locked(config);
  phoneBiometric(false)(config);
};

const rootedPhone: Backend = (config) => {
  config.rooted = true;
  config.unlocked = false;
};

const noDevices: Backend = (config) => {
  config.devices = [];
};

/** The picture of an invitation's QR code that "Open image" opens. */
const invitationPicture: Backend = (config) => {
  config.imagePng = qrPngBase64(INVITATION_QR_TEXT);
};

const emptyGroup: Backend = (config) => {
  config.groups = [...config.groups, { id: 'travel', name: 'Travel' }];
};

const COLLAPSE_TWO = [click('Personal 2', { exact: true }), click('Work 3', { exact: true })];

export const SCENES: Scene[] = [
  {
    id: 'create-vault',
    description: 'First start: choose a master password to create the vault.',
    phone: {
      backend: noVault,
      steps: [fill('Master password', PASSWORD), fill('Confirm master password', PASSWORD)],
    },
    desktop: {
      backend: noVault,
      steps: [fill('Master password', PASSWORD), fill('Confirm master password', PASSWORD)],
    },
  },
  {
    id: 'unlock',
    description: 'The locked vault asks for the master password.',
    phone: { backend: locked, steps: [fill('Master password', '••••••••••••')] },
    desktop: { backend: locked, steps: [fill('Master password', '••••••••••••')] },
  },
  {
    id: 'dashboard',
    description:
      'The unlocked vault: every account with its current code and countdown, sorted into groups.',
    phone: { steps: [] },
    desktop: { steps: [] },
  },
  {
    id: 'groups-collapsed',
    description:
      'The whole order of the list: groups, two of them collapsed, accounts without a group, and an empty group.',
    phone: { backend: emptyGroup, steps: COLLAPSE_TWO },
    desktop: { backend: emptyGroup, steps: COLLAPSE_TWO },
  },
  {
    id: 'groups',
    description: 'The Groups screen: create, rename and delete groups.',
    phone: { steps: PHONE_GROUPS },
    desktop: { steps: DESKTOP_GROUPS },
  },
  {
    id: 'group-delete',
    description: 'Deleting a group together with its accounts, which asks for the master password.',
    phone: {
      steps: [
        ...PHONE_GROUPS,
        click('Delete Work'),
        { check: 'Also delete the 3 accounts in this group' },
      ],
    },
    desktop: {
      steps: [
        ...DESKTOP_GROUPS,
        click('Delete Work'),
        { check: 'Also delete the 3 accounts in this group' },
      ],
    },
  },
  {
    id: 'group-move',
    description: 'Choosing the group an account goes to, among those it is not in.',
    phone: { steps: [click(ROW_ACTIONS), click('Move to group')] },
    desktop: { steps: [click(ROW_ACTIONS), click('Move to group…', { role: 'menuitem' })] },
  },
  {
    id: 'group-swipe',
    description: "Swiping an account's row to the right, to choose its group.",
    phone: { steps: [{ swipe: SWIPED_ROW, by: 110 }] },
  },
  {
    id: 'group-undo',
    description: 'After an account left its group: the message that says so, with Undo.',
    phone: { steps: [{ swipe: SWIPED_ROW, by: -110, release: true }, { settle: 500 }] },
    desktop: {
      steps: [
        click('More actions for Amber Forum'),
        click('Leave group', { role: 'menuitem' }),
        { settle: 500 },
      ],
    },
  },
  {
    id: 'group-add-accounts',
    description: 'Adding several accounts to a group at once.',
    phone: {
      steps: [
        click('Add accounts to Personal'),
        { check: 'Basalt Storage' },
        { check: 'Caravan Cloud' },
      ],
    },
    desktop: {
      steps: [
        click('Add accounts to Personal'),
        { check: 'Basalt Storage' },
        { check: 'Caravan Cloud' },
      ],
    },
  },
  {
    id: 'search',
    description: 'The account list narrowed by a search for part of an issuer or account name.',
    phone: {
      steps: [
        click('Search entries'),
        fill('Search by issuer or account', 'rivera', 'placeholder'),
      ],
    },
    desktop: { steps: [fill('Search by issuer or account', 'rivera', 'placeholder')] },
  },
  {
    id: 'add-entry-link',
    description: 'The Add entry dialog on its Link tab, with an otpauth:// link pasted.',
    phone: {
      steps: [PHONE_PLUS, click('Add entry'), fill('otpauth:// link', NEW_ACCOUNT_URI)],
    },
    desktop: { steps: [click('Add entry'), fill('otpauth:// link', NEW_ACCOUNT_URI)] },
  },
  {
    id: 'add-entry-image',
    description: 'The Add entry dialog on its QR image tab: choose a screenshot of the QR code.',
    phone: {
      steps: [PHONE_PLUS, click('Add entry'), click('QR image', { role: 'tab' })],
    },
    desktop: { steps: [click('Add entry'), click('QR image', { role: 'tab' })] },
  },
  {
    id: 'add-entry-manual',
    description:
      'The Add entry dialog on its Manual tab, filled in with an issuer, account and secret key.',
    phone: {
      steps: [
        PHONE_PLUS,
        click('Add entry'),
        click('Manual', { role: 'tab' }),
        fill('Issuer (optional)', 'Saffron Chat'),
        fill('Account name', 'alex.rivera'),
        fill('Secret key', 'JBSW Y3DP EHPK 3PXP'),
      ],
    },
    desktop: {
      steps: [
        click('Add entry'),
        click('Manual', { role: 'tab' }),
        fill('Issuer (optional)', 'Saffron Chat'),
        fill('Account name', 'alex.rivera'),
        fill('Secret key', 'JBSW Y3DP EHPK 3PXP'),
      ],
    },
  },
  {
    id: 'entry-actions',
    description:
      'The actions of one account: show its QR code, move it to a group, take it out of its own, or delete it.',
    phone: { steps: [click(ROW_ACTIONS)] },
    desktop: { steps: [click(ROW_ACTIONS)] },
  },
  {
    id: 'export-qr-password',
    description: 'Showing one account as a QR code first asks for the master password.',
    phone: {
      steps: [click(ROW_ACTIONS), click('Show QR code'), fill('Master password', PASSWORD)],
    },
    desktop: {
      steps: [
        click(ROW_ACTIONS),
        click('Show QR code…', { role: 'menuitem' }),
        fill('Master password', PASSWORD),
      ],
    },
  },
  {
    id: 'export-qr-shown',
    description: 'The account as a QR code that another authenticator app can scan.',
    phone: {
      steps: [
        click(ROW_ACTIONS),
        click('Show QR code'),
        fill('Master password', PASSWORD),
        click('Show QR code'),
        { settle: 400 },
      ],
    },
    desktop: {
      steps: [
        click(ROW_ACTIONS),
        click('Show QR code…', { role: 'menuitem' }),
        fill('Master password', PASSWORD),
        click('Show QR code'),
        { settle: 400 },
      ],
    },
  },
  {
    id: 'delete-entry',
    description: 'Deleting an account asks for confirmation first.',
    phone: { steps: [click(ROW_ACTIONS), click('Delete')] },
    desktop: { steps: [click(ROW_ACTIONS), click('Delete…', { role: 'menuitem' })] },
  },
  {
    id: 'import-file',
    description: 'The Import entries dialog with a backup file chosen, ready to import.',
    phone: { steps: [PHONE_PLUS, click('Import entries'), click('Choose backup…')] },
    desktop: { steps: [click('Import entries'), click('Choose backup…')] },
  },
  {
    id: 'import-summary',
    description: 'The summary after an import: accounts added, skipped, and already in the vault.',
    phone: {
      steps: [
        PHONE_PLUS,
        click('Import entries'),
        click('Choose backup…'),
        click('Import', { exact: true }),
        { settle: 500 },
      ],
    },
    desktop: {
      steps: [
        click('Import entries'),
        click('Choose backup…'),
        click('Import', { exact: true }),
        { settle: 500 },
      ],
    },
  },
  {
    id: 'export-backup',
    description: 'Export encrypted backup: a password protects the Aegis-compatible file.',
    phone: {
      steps: [
        PHONE_PLUS,
        click('Export encrypted backup'),
        fill('Backup password', PASSWORD),
        fill('Confirm backup password', PASSWORD),
      ],
    },
    desktop: {
      steps: [
        click('Export encrypted backup'),
        fill('Backup password', PASSWORD),
        fill('Confirm backup password', PASSWORD),
      ],
    },
  },
  {
    id: 'export-backup-saved',
    description: 'The confirmation after the encrypted backup is saved.',
    phone: {
      steps: [
        PHONE_PLUS,
        click('Export encrypted backup'),
        fill('Backup password', PASSWORD),
        fill('Confirm backup password', PASSWORD),
        click('Save to…'),
        { settle: 500 },
      ],
    },
    desktop: {
      steps: [
        click('Export encrypted backup'),
        fill('Backup password', PASSWORD),
        fill('Confirm backup password', PASSWORD),
        click('Save to…'),
        { settle: 500 },
      ],
    },
  },
  {
    id: 'settings',
    description:
      'Settings: theme, how soon the vault locks itself, when copied codes are cleared, and groups.',
    phone: { backend: phoneBiometric(true), steps: [PHONE_SETTINGS] },
    desktop: { steps: [DESKTOP_SETTINGS] },
  },
  {
    id: 'settings-theme',
    description: 'The theme choices: Light, Dark or System.',
    phone: { steps: [PHONE_SETTINGS, click('Theme')] },
    desktop: { steps: [DESKTOP_SETTINGS, { hover: 'Select theme', role: 'menuitem' }] },
  },
  {
    id: 'settings-auto-lock',
    description: 'Choosing how long the vault may sit idle before it locks itself.',
    phone: { steps: [PHONE_SETTINGS, click('Lock when idle for')] },
    desktop: { steps: [DESKTOP_SETTINGS, { hover: 'Lock when idle for', role: 'menuitem' }] },
  },
  {
    id: 'settings-clipboard',
    description: 'Choosing how long a copied code stays on the clipboard.',
    phone: { steps: [PHONE_SETTINGS, click('Clear copied codes after')] },
    desktop: { steps: [DESKTOP_SETTINGS, { hover: 'Clear copied codes after', role: 'menuitem' }] },
  },
  {
    id: 'biometric-unlock',
    description: 'The unlock screen with biometric unlock turned on.',
    phone: { backend: lockedWithBiometric, steps: [] },
  },
  {
    id: 'biometric-offer',
    description: 'Offered after unlocking with the password: turn on biometric unlock.',
    phone: {
      backend: lockedOfferingBiometric,
      steps: [fill('Master password', PASSWORD), click('Unlock'), { settle: 600 }],
    },
  },
  {
    id: 'biometric-enable',
    description: 'Turning on biometric unlock in Settings asks for the master password.',
    phone: {
      backend: phoneBiometric(false),
      steps: [
        PHONE_SETTINGS,
        click('Unlock with biometrics', { role: 'switch' }),
        fill('Master password', PASSWORD),
      ],
    },
  },
  {
    id: 'sync-overview',
    description: 'Sync: this device, the devices it is paired with, and the ways to sync.',
    phone: { steps: PHONE_SYNC },
    desktop: { steps: [click('Sync')] },
  },
  {
    id: 'sync-empty',
    description: 'Sync before any device is paired.',
    phone: { backend: noDevices, steps: PHONE_SYNC },
    desktop: { backend: noDevices, steps: [click('Sync')] },
  },
  {
    id: 'sync-invite',
    description: 'A pairing invitation: a QR code and a typed code for the other device.',
    phone: { steps: [...PHONE_SYNC, click('Pair a new device'), { settle: 400 }] },
    desktop: { steps: [click('Sync'), click('Pair a new device'), { settle: 400 }] },
  },
  {
    id: 'sync-join',
    description:
      'Join with an invitation: scan or open the QR code of the other device, or type its code.',
    phone: { steps: [...PHONE_SYNC, click('Join with an invitation')] },
    desktop: { steps: [click('Sync'), click('Join with an invitation')] },
  },
  {
    id: 'sync-join-confirm',
    description: 'After reading an invitation: confirm pairing over Bluetooth.',
    phone: {
      backend: invitationPicture,
      steps: [
        ...PHONE_SYNC,
        click('Join with an invitation'),
        click('Open image'),
        { settle: 800 },
      ],
    },
    desktop: {
      steps: [
        click('Sync'),
        click('Join with an invitation'),
        fill('Or type its code', INVITATION_CODE),
        { settle: 400 },
      ],
    },
  },
  {
    id: 'sync-nearby',
    description: 'Devices found nearby, to choose which one to sync with.',
    phone: { steps: [...PHONE_SYNC, click('Sync with a device nearby'), { settle: 400 }] },
    desktop: { steps: [click('Sync'), click('Sync with a device nearby'), { settle: 400 }] },
  },
  {
    id: 'sync-result',
    description: 'The result of a sync: which accounts were added or updated.',
    phone: {
      steps: [
        ...PHONE_SYNC,
        click('Sync with a device nearby'),
        click('Sync with F0:2A:5B:7C:19:D4'),
        { settle: 500 },
      ],
    },
    desktop: {
      steps: [
        click('Sync'),
        click('Sync with a device nearby'),
        click('Sync with F0:2A:5B:7C:19:D4'),
        { settle: 500 },
      ],
    },
  },
  {
    id: 'about',
    description: 'About Arsu: the website and issue links, and the licence.',
    phone: { steps: PHONE_ABOUT },
    desktop: { steps: DESKTOP_ABOUT },
  },
  {
    id: 'about-details',
    description: 'About Arsu, Details tab: versions, file locations and the diagnostic report.',
    phone: { steps: [...PHONE_ABOUT, click('Details', { role: 'tab' })] },
    desktop: { steps: [...DESKTOP_ABOUT, click('Details', { role: 'tab' })] },
  },
  {
    id: 'diagnostic-report',
    description: 'The preview of everything a diagnostic report holds, before it is saved.',
    phone: {
      steps: [
        ...PHONE_ABOUT,
        click('Details', { role: 'tab' }),
        click('Save diagnostic report'),
        { settle: 400 },
      ],
    },
    desktop: {
      steps: [
        ...DESKTOP_ABOUT,
        click('Details', { role: 'tab' }),
        click('Save diagnostic report'),
        { settle: 400 },
      ],
    },
  },
  {
    id: 'root-warning',
    description: 'The warning on a rooted phone, before the vault opens.',
    phone: { backend: rootedPhone, steps: [] },
  },
];
