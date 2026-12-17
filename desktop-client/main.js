const { app, BrowserWindow, Menu, Tray, nativeImage } = require("electron");
const path = require("path");

// Point this to your live Vercel URL (or http://localhost:3000 for local testing)
const CLIENT_URL =
  process.env.CREATORS_HUB_URL || "https://creators-hub-pk.vercel.app/client";

let mainWindow = null;
let tray = null;
let isQuitting = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 980,
    height: 760,
    minWidth: 420,
    minHeight: 620,
    title: "Creators Hub PK — Desktop Client",
    backgroundColor: "#020617",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false, // Keep 3x Auto-Watch timers running in background!
    },
  });

  mainWindow.loadURL(CLIENT_URL);

  // Minimize to tray instead of quitting when user closes the window
  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  const iconPath = path.join(__dirname, "..", "public", "icon.svg");
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Open Creators Hub Client",
      click: () => {
        mainWindow?.show();
      },
    },
    {
      label: "Quit",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setToolTip("Creators Hub PK — Auto-Watch Client");
  tray.setContextMenu(contextMenu);
  tray.on("double-click", () => mainWindow?.show());
}

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on("before-quit", () => {
  isQuitting = true;
});
