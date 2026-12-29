# X-Budget

<a href="https://liberapay.com/BeatLink/donate"><img alt="Donate using Liberapay" src="https://liberapay.com/assets/widgets/donate.svg"></a> <a href="https://ko-fi.com/I4V52ANK6N"><img alt="Support me on Ko-fi" src="https://ko-fi.com/img/githubbutton_sm.svg"></a>

[![Latest release](https://img.shields.io/github/v/release/x-tech-laboratories/X-Budget?style=for-the-badge&logo=github&label=Release)](https://github.com/x-tech-laboratories/X-Budget/releases/latest)
[![Download AppImage](https://img.shields.io/badge/Linux-AppImage-blue?style=for-the-badge&logo=appimage&logoColor=white)](https://github.com/x-tech-laboratories/X-Budget/releases/latest/download/x-budget-x86_64.AppImage)
[![Download Flatpak](https://img.shields.io/badge/Linux-Flatpak-4A90D9?style=for-the-badge&logo=flatpak&logoColor=white)](https://github.com/x-tech-laboratories/X-Budget/releases/latest/download/x-budget-x86_64.flatpak)
[![Download Android APK](https://img.shields.io/badge/Android-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/x-tech-laboratories/X-Budget/releases/latest/download/x-budget.apk)
[![Nix Flake](https://img.shields.io/badge/Nix-Flake-5277C3?style=for-the-badge&logo=nixos&logoColor=white)](nix/flake.nix)

<a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/x-tech-laboratories/X-Budget"><img alt="Get it on Obtainium" src="https://x-tech-laboratories.github.io/obtainium.png" height="48"></a>

A budget you plan once and measure every month. It runs as a web page served by your own server, as a desktop app and
as an Android app; the desktop and Android apps keep their own copy of the data, work offline, and sync with the server
whenever it can be reached.

- **Plan:** income and expense lines nested as deep as you like, edited in place. A parent line is the sum of the lines
  under it, its own amount plus theirs, or a cap they draw on, as chosen under Settings.
- **Transactions:** what actually came in and went out, one month at a time, each charged to a line or left
  unbudgeted. A transaction can carry both an income and an expense, such as a refund less a fee.
- **Report:** the month measured against the plan. On budget is every amount that stayed within the limits of its
  line; off budget is every amount that broke them, plus anything unbudgeted. It also lists what went off budget, each
  line's plan beside what moved, the month's income, and a trend over the months before. Below it are dashboards you
  arrange yourself, starting with spending on and off budget month by month; add chart cards over the months'
  income, spending and balance.

- **History:** every change to a line or transaction, on every device, any version restorable and a deleted line
  brought back with the lines deleted along with it.

Keep as many budgets as you like, each with its own plan and transactions.

## Running it

```sh
nix-shell nix/shell.nix   # Node 24 and an Electron that runs on NixOS (or nix develop ./nix)
npm install
npm run hash-password -- dev-data/password.hash         # the owner's password, asked for
npm run dev:server        # the server on http://127.0.0.1:7740, with the data in dev-data/
npm run dev:web           # the page with live reload, reaching that server
npm run dev               # the desktop app, with its profile in dev-data/desktop
```

`npm run build` type-checks and builds the page into `out/web`; `npm start` serves it. `npm run build:desktop` builds
the desktop app into `out/`, and `npm run build:android` builds the phone's page and has X-App's `x-app-android` make
or update the Capacitor project in `android/` and copy the page in (build the app itself in `nix develop ./nix#android`
with `cd android && ./gradlew assembleDebug`).

`npm test` runs the tests and `npm run coverage` runs them with coverage, raising the floor in `config/vitest.config.ts`; commit
the raised floor. The floor only rises: CI fails when coverage drops below it or a raised floor is not committed.

## Configuration

The server reads a JSON file named by `X_BUDGET_CONFIG`; `config.example.json` is the complete default:

| Field            | Means                                                     |
| ---------------- | --------------------------------------------------------- |
| `database`       | the budgets' SQLite file, made if missing; the accounts go in `accounts.db` beside it |
| `backups_folder` | where the server's backups go                                                          |

The address and port come from `X_BUDGET_HOST` and `X_BUDGET_PORT` (or `--host` and `--port`), 127.0.0.1:7740 unless
set. Sync listens on port 27741, TCP and UDP, or `X_BUDGET_PEER_PORT`. `x-budget --help` lists every option.

## Signing in

An install has one owner and no other users. The browser signs in with the owner's password alone, from the file
`X_BUDGET_PASSWORD_HASH_FILE` names, written by `npm run hash-password -- <file>`, which asks for the password rather
than taking it on the command line; an older accounts file with several lines signs in with the first. On the **Your
account** page the owner changes the password, turns on a second factor, and ends sessions and device tokens.

The currency, locale, decimal places, how parent lines add up and how many months the trend shows are set in the app
under **Settings**, and sync to every device.

## Sync

Every copy of the budgets is a peer of the others: the server, each desktop app and each phone, syncing over
[js-libp2p](https://libp2p.io) through X-App. Link two of them once: press **Link a device** under **Settings → Sync**
on either one, pick the other from the devices found on the network (or type its address), and check that both show
the same code before accepting on both. The two copies merge, and the newest change to each value wins. After that,
changes go both ways within seconds, a device that is offline catches up once it is back, and each device passes on
what it took from the others.

A computer or server syncs on port **27741**, TCP for computers and UDP for phones, which a firewall must let in; it was
7741 before X-App 0.188. Old and new versions do not sync with each other, so update every device together. Devices
linked before stay linked and find each other again.

## The desktop app and its daemon

The desktop app is a window onto a daemon that holds the budgets, sync and backups. "This computer" is a daemon the
window starts on its own Unix socket (`$XDG_RUNTIME_DIR/x-budget/daemon.sock`). It keeps running with the window closed
unless **Settings → Desktop app → Keep running in the background** is off, and starts at login unless **Start at login**
is off. **Quit completely** stops it too. `x-budget-desktop --daemon` starts only the daemon.

**Daemon settings**, folded at the end of Settings, choose which daemon the window works on: this computer's, or
another at its https address, signed in once with its owner's password. They also say whether web pages on other
devices may reach this computer's daemon, always over https. None of it changes sync between devices.

## Backups

The server, each desktop app and each phone back up their budgets every day, keeping the last 14, and before anything
replaces them: a restore, a sync that takes the other copy, and a schema upgrade. **Settings** lists the backups, makes one by
hand, restores one (backing up the current budgets first), and sets the schedule, which belongs to that device and does
not sync. In a browser this is the server's, under **Settings → Server**. Accounts are kept apart from the
budgets, so a restore never changes who can sign in.

The Android app keeps its backups in a folder picked once under **Settings → This device → Backups**, in the phone's
own storage where file managers and sync apps reach them; until a folder is picked it takes none.

## History

Every change to a line or a transaction is kept as a version: open **History…** from a line's menu or the ⟲ on a
transaction to see its versions, or the **History** page for the latest changes to the whole budget. Restoring a version
makes it the current one again, and bringing back a deleted line brings back the lines deleted along with it. Versions
sync with the budgets, and each device records only its own changes. Versions older than **Settings → History → Days
kept** (a year unless set) go, each line and transaction keeping its newest.

## API and MCP

Every call the page makes is open to scripts and AI clients behind the same sign-in, sending a token made on **Your
account** as a bearer header: `POST /api/call/<method>` with the arguments as a JSON list or by name as an object,
`GET /api/openapi.json` describing every call, and `/api/mcp` for MCP clients over streamable HTTP. Amounts are in the
currency set under Settings, days such as `2026-11-10` and months such as `2026-11`.

## Files

Under **Settings → Plan → Budgets**, **Export JSON** saves a whole budget (lines and transactions) and **Import JSON…**
reads one back as a new budget named after the file; nothing already here is replaced. **Export CSV** saves a budget's
transactions with the columns `date`, `description`, `income`, `expense`, `line` (its path, such as `Housing / Rent`)
and `notes`; **Import CSV…** adds a file's rows to that budget, needing only `date`.

## Releases

Every push to `main` is a release, built once the tests pass: CI builds the Android app, signed with the key in the
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS` secrets, and the desktop app's AppImage
and Flatpak bundle from `config/electron-builder.mjs`, then publishes them as the latest GitHub release
`v<version>.<run>`, which [Obtainium](https://obtainium.imranr.dev/) follows, each push reading as newer. Without the
key the Android build fails and nothing is released. `npm run dist` builds the desktop packages locally into `dist/`.

## NixOS

```nix
inputs.x-budget.url = "github:x-tech-laboratories/X-Budget?dir=nix";

imports = [ x-budget.nixosModules.default ];
services.x-budget = {
  enable = true;
  adminsFile = "/var/lib/secrets/x-budget-owner";   # the owner's password hash
  openFirewall = true;   # the web UI's port, and syncPort (27741) on TCP and UDP
};
```

`syncPort` moves the sync port. `packages.default` is the server, with `x-budget-hash-password` for the owner's
password file, and `packages.desktop` the
desktop app.

## Layout

```
src/
  app.ts     define_app: X-Budget as the X-App base app runs it
  server/    main.ts, which runs the base's server, and hash_password.ts
  daemon/    main.ts, which runs the base's daemon
  main/      index.ts, which runs the base's desktop window
  preload/   index.ts, which runs the base's preload
  web/       the React page: main.tsx, pages.tsx, budget/ for Plan, Transactions, Report and History, settings/money.tsx
  shared/    budget/ with its rules, store, history, API and its JSON and CSV files, and api_schemas.ts
tests/       one *.test.ts per behaviour
docs/        architecture.md
android/     the Capacitor project, made by x-app-android and not kept in git
config/      the Vite, electron-vite and Vitest configs and each target's tsconfig, all from X-App's presets
nix/         app.nix, and flake.nix building it with X-App's Nix lib, with its flake.lock and shell.nix
```

At the root stay only what the tools look for there: `package.json`, `tsconfig.json` (its references),
`capacitor.config.json` and `config.example.json`.

## License

GPL-3.0-or-later.
