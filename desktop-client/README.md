# Creators Hub PK — Desktop Client (Windows / macOS)

Runs your 3x Auto-Watch sessions in the background (`backgroundThrottling: false`) and minimizes to the system tray even when you close the window or your main browser.

## Run Locally
```bash
cd desktop-client
npm install
npm start
```

To test against your local Next.js server:
```bash
set CREATORS_HUB_URL=http://localhost:3000/client
npm start
```

## Build Windows `.exe` Installer
```bash
npm run dist:win
```
The installer will be generated in `desktop-client/dist/`.
