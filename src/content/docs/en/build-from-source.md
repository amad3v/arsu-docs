---
title: Build from source
description: Build Arsu yourself for Linux and Android from its source code, with Rust, Node.js, pnpm and the Tauri prerequisites.
section: reference
order: 5
---

Arsu is built with [Tauri](https://tauri.app): a Rust core and a SolidJS interface. Its source is on [GitHub](https://github.com/amad3v/arsu).

## For Linux

You need:

- **Rust**, at the version pinned in `rust-toolchain.toml`: run `rustup toolchain install` in the project folder.
- **Node.js** and **pnpm**.
- The [Tauri prerequisites for Linux](https://v2.tauri.app/start/prerequisites/#linux), notably WebKitGTK 4.1.
- The **D-Bus headers**, for Bluetooth sync through BlueZ: `libdbus-1-dev` on Debian and Ubuntu, `dbus-devel` on Fedora.

```sh
git clone https://github.com/amad3v/arsu.git
cd arsu
pnpm install
pnpm tauri dev     # run with hot reload
pnpm tauri build   # .deb and .rpm packages under target/release/bundle/
```

## For Android

You also need:

- The [Tauri prerequisites for Android](https://v2.tauri.app/start/prerequisites/#android): Android Studio (or the SDK command-line tools), the NDK, Java 17 or later, and `ANDROID_HOME` and `NDK_HOME` set.
- The Rust Android targets:

```sh
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

Then:

```sh
pnpm tauri android dev     # run on a connected device or emulator, with hot reload
pnpm tauri android build   # APKs and AABs under src-tauri/gen/android/app/build/outputs/
```

Release builds have to be signed: see [Tauri's guide to Android signing](https://v2.tauri.app/distribute/sign/android/).

## Checks

As the continuous integration runs them:

```sh
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
pnpm lint && pnpm typecheck && pnpm fmt:check && pnpm test
```
