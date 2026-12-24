---
title: Your data
description: Where Arsu keeps your vault, its previous versions, the settings and the diagnostic log, on Linux and Android, and how to back them up.
section: reference
order: 1
---

Everything Arsu knows is on your device, in a handful of files. Nothing is anywhere else.

## On Linux

| What                  | Where                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------- |
| Vault                 | `$XDG_DATA_HOME/arsu/vault` (`~/.local/share/arsu/vault`)                                |
| Its previous versions | `vault.bak.1` to `vault.bak.3`, next to it                                               |
| Settings              | `$XDG_CONFIG_HOME/arsu/settings.json` (`~/.config/arsu/settings.json`)                   |
| This device's id      | `$XDG_STATE_HOME/arsu/installation-id` (`~/.local/state/arsu/installation-id`), for sync |
| Diagnostic log        | `~/.local/share/io.github.amad3v.arsu/logs/`                                             |

**Settings → About Arsu → Details** shows the vault's and the settings' paths on your computer.

## On Android

They live in the app's private storage, `/data/user/0/io.github.amad3v.arsu/` (`vault/vault`, `settings/settings.json` and `sync/installation-id`), which no other app can read.

The vault is left out of Android's cloud backup, and the device's id stays behind when you move to a new phone, so the new phone is a device of its own. **Uninstalling Arsu deletes the vault.**

## Back it up

- **On Linux, copy the vault file.** It's the whole backup, and it's safe to copy anywhere: it can't be read without your master password.
- **Anywhere, export an encrypted backup** (see [Import and back up](/docs/import-export/)). On Android, it's the only way to get a copy out.
- **Or sync** with another device (see [Sync your devices](/docs/sync/)): each one is then a copy of the others.

## The previous versions

Each time Arsu saves the vault, it keeps the three versions before it, as `vault.bak.1` (the latest) to `vault.bak.3`. Saving is crash-safe: a crash or a power cut never leaves a half-written vault.

To go back to a previous version on Linux, quit Arsu, then rename the vault file to keep it aside, and copy `vault.bak.1` to `vault`. It opens with the master password it had then.

To go back to an older Arsu, see [Older versions and your vault](/docs/vault-versions/#go-back-to-an-older-arsu).

## Your master password

It **can't be recovered or reset**, and neither can the accounts without it. Keep your services' recovery codes somewhere safe too.
