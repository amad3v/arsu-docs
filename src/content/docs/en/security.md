---
title: Security
description: How Arsu protects your two-factor secrets, from its encryption to its interface, what it can't protect against, and how to report a vulnerability.
section: reference
order: 2
---

## The vault's encryption

Your master password is stretched with **Argon2id** (256 MiB of memory, 3 passes) into a key, and the whole vault is encrypted with **XChaCha20-Poly1305**. The file is useless without the password, and each guess at it costs an attacker the same memory and time it costs you once.

## What Arsu protects against

- **A stolen computer, disk, or backup of your files.** The vault resists offline password guessing for as long as your master password's strength allows. Choose a long one.
- **The interface itself.** The secrets never leave the app's Rust core: the interface only ever receives codes. It loads nothing from the network (a strict Content Security Policy), and can call only the app's own commands.
- **The network.** Arsu makes no network connection. On Android, it doesn't even ask for the permission to.
- **Leftovers.** Copied codes are cleared from the clipboard, and the app writes no core dumps that could hold the unlocked vault.
- **Screen capture on Android.** Arsu's window can't be captured in screenshots, recordings or the recent apps list.

## What it can't protect against

- **Malware running as your user while the vault is unlocked.** Such a program can read your screen, your clipboard and your keystrokes. Lock the vault when you're not using it; it also locks itself when you're idle.
- **Screen capture on Linux.** Linux offers no reliable way for an app to block it.
- **A rooted phone.** Apps with root access can read Arsu's memory. Arsu warns you when a phone looks rooted.
- **A forgotten master password.** Nobody can recover it, by design.

## Sync

Paired devices recognise each other by their keys. A pairing invitation is good for one pairing within 15 minutes, and every sync, over Bluetooth or by file, is encrypted for the one device it's meant for. Each device keeps its own master password: sync never sends it.

## Check your download

Every release is signed. See [Install Arsu](/docs/install/) to check a download before you install it.

## Report a vulnerability

Please report security issues privately, through GitHub's [private vulnerability reporting](https://github.com/amad3v/arsu/security/advisories/new), not in a public issue.
