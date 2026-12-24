---
title: Older versions and your vault
description: Which Arsu opens which vault, what changes when an older vault is upgraded, why sync needs the same vault version, and how to go back.
section: reference
order: 2
---

The vault's format has a version of its own, apart from Arsu's. It changes rarely, when the vault has to hold something new. The latest, version 3, came with [account groups](/docs/groups/) in Arsu 2.0.0. It's a new major version of Arsu because older ones can't open a vault it has upgraded.

**Before you update from Arsu 1.2.4 or earlier, [export an encrypted backup](/docs/import-export/#export-an-encrypted-backup)**: it's the sure way to go back.

## Which Arsu opens which vault

| Vault version | Written by          | Opened by              |
| ------------- | ------------------- | ---------------------- |
| 1             | Arsu before 1.0.0   | Every Arsu             |
| 2             | Arsu 1.0.0 to 1.2.4 | Every Arsu since 1.0.0 |
| 3             | Arsu 2.0.0 or later | Arsu 2.0.0 or later    |

To see yours, open **Settings → About Arsu → Details**: **Vault version** is the one this Arsu writes and syncs with. An Arsu that doesn't show it has version 2 or older.

## When you update Arsu

Your vault opens as before, with the same master password. Opening it changes nothing in the file.

Arsu upgrades it **the first time it saves it**: when you add, move or delete an account, create a group, generate an HOTP code, pair a device or sync, for example. Your accounts and your master password stay the same, and no account is in a group yet.

From then on, Arsu 1.2.4 and earlier refuse the vault, and leave the file untouched. They say:

```text
unsupported vault format version 3 (this build reads versions 1 to 2)
```

Nothing is lost: update that Arsu, and the vault opens.

## Sync needs the same vault version

Two devices sync only if they have the same vault version, so **update Arsu on all of them first**. If they differ, nothing is merged. Update the older one and sync again:

- The updated Arsu says which device to update.
- One that still has 1.2.4 may only say that the other device disconnected.
- One that still has 1.2.4 and is showing an invitation keeps waiting until the invitation expires. Close it, update, and invite again.

[Sync files and join files](/docs/sync/#without-bluetooth-join-files-and-sync-files) made before the update must be made again after it.

## Go back to an older Arsu

An older Arsu can't open the upgraded vault, so it needs a copy of your accounts it can read.

### From an encrypted backup

This works on Linux and Android. The backup can be from before or after the update, with or without groups: Arsu 1.2.4 imports them all, and leaves the groups out.

1. [Export an encrypted backup](/docs/import-export/#export-an-encrypted-backup), if you don't have a recent one, and keep it outside Arsu.
2. Go back to the older Arsu:
   - **On Linux,** quit Arsu, install the older version, and rename the [vault file](/docs/your-data/#on-linux) to keep it aside.
   - **On Android,** uninstall Arsu, then install the older version: Android doesn't install an older version over a newer one. **Uninstalling deletes the vault**, so check first that the backup is where you saved it.
3. Open Arsu, create a new vault, and [import the backup](/docs/import-export/#import-from-aegis-or-2fas).

If you synced, pair the device again; it can only sync with devices of its own vault version.

### From a previous version of the vault, on Linux

Right after the upgrade, the [previous versions](/docs/your-data/#the-previous-versions) next to the vault, `vault.bak.1` to `vault.bak.3`, can still be the older ones, which 1.2.4 opens. They lack what you changed since, and they don't last: three more saves replace them all. A backup is safer.

On Android, they can't be reached: the encrypted backup is the only way back.
