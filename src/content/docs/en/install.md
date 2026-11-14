---
title: Install Arsu
description: Install Arsu on Linux (Debian, Ubuntu, Fedora, openSUSE, Arch) or Android 8.0 and later, and check that the download is genuine.
section: start
order: 1
---

Arsu runs on the Linux desktop and on Android phones. It's free, and every release is signed, so you can check that what you downloaded is what was published.

## Linux

### Arch Linux and derivatives

Arsu is on the AUR in two packages, both checked against the signing key:

- [`arsu`](https://aur.archlinux.org/packages/arsu) builds it from the signed release tag.
- [`arsu-bin`](https://aur.archlinux.org/packages/arsu-bin) installs the released binary, so there is nothing to compile.

```sh
yay -S arsu   # or arsu-bin; any AUR helper works, or git clone + makepkg
```

### Debian, Ubuntu, Fedora, openSUSE

Download the package for your distribution from the [latest release](https://github.com/amad3v/arsu/releases/latest), along with `SHA256SUMS` and `SHA256SUMS.asc`. Then check it and install it:

```sh
# The signing key, once
curl -sL https://github.com/amad3v/arsu.gpg | gpg --import

# Check the signature, then the package
gpg --verify SHA256SUMS.asc SHA256SUMS
sha256sum --check --ignore-missing SHA256SUMS

# Debian, Ubuntu and derivatives
sudo apt install ./arsu_1.2.3_amd64.deb

# Fedora, openSUSE and other RPM-based distributions
sudo dnf install ./arsu-1.2.3-1.x86_64.rpm
```

`gpg --verify` must report a good signature from Mohamed Jouini, with the key fingerprint:

```text
6A70 0E00 3968 20D9 3A82  9FF9 1CAC 141C 3451 6CB6
```

If it doesn't, don't install the package.

## Android

Arsu needs **Android 8.0 or later**, with an up-to-date **Android System WebView** (version 111 or later). Update it from the Play Store if Arsu shows a blank screen.

### From the releases

1. On your phone, open the [latest release](https://github.com/amad3v/arsu/releases/latest) and download `arsu-<version>.apk`.
2. Open the file. Android asks you to allow installing apps from your browser or file manager the first time: allow it, then install.

### With Obtainium

[Obtainium](https://github.com/ImranR98/Obtainium) installs apps straight from their releases and tells you when there is a new one. With Obtainium installed, [add Arsu to Obtainium](https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22io.github.amad3v.arsu%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2Famad3v%2Farsu%22%2C%22author%22%3A%22amad3v%22%2C%22name%22%3A%22Arsu%22%7D) from your phone, or add `https://github.com/amad3v/arsu` in Obtainium by hand.

## Next

Open Arsu, and [create your vault](/docs/first-start/).
