# Window-10 Web

This open source project replicates the Windows 10 desktop experience on the web.

🔗 [https://congvu.net/window-10](https://congvu.net/window-10)

# Why

I've always been interested in working with CSS.

# What works

-   **Windows**: drag, resize, minimize, maximize, snap to edges and corners with snap assist, Task View, virtual desktops, and a window switcher (Ctrl + `). Open windows come back after a reload.
-   **Desktop**: movable icons, multi-select, right-click menus, wallpapers, and sorting.
-   **Files**: a virtual file system saved in your browser. Create, rename, copy, move, search, recycle, and restore. Drop real files from your computer onto the desktop, and download files back.
-   **Taskbar and Start**: pinned apps, window previews, live tiles, search, calendar, network, volume, battery, and the action center.
-   **Session**: boot, lock screen, screen saver, sleep, restart, and shut down.
-   **Vietnamese typing**: switch the taskbar language to VIE and type Telex in any text box.
-   **Settings**: dark mode, accent colors, wallpaper, night light, brightness, sound, notifications, and more.

**Apps**: File Explorer, Edge, Notepad, WordPad, Paint, Photos, Media Player, Calculator, Calendar, Alarms & Clock, Sticky Notes, Command Prompt, Task Manager, Visual Studio Code (this repository, read-only, through github1s.com), Settings, Solitaire, and Minesweeper.

Everything is stored in your browser. Nothing is uploaded. Settings > Storage > Reset this PC clears it.

# Development

```bash
npm install
npm run dev        # http://localhost:4500
npm test           # unit tests for src/lib (Node 22.15 or newer)
npm run typecheck
npm run build
npm run test:e2e   # browser tests, after a build; needs Google Chrome
```

Run some browser tests only: `npm run test:e2e -- notepad paint`

# Structure

-   `src/lib`: logic without React (window manager, file system, calculator, games). Unit tested.
-   `src/system`: shared state, such as settings, files, windows, notifications, and the list of apps.
-   `src/components`: the desktop shell.
-   `src/apps`: one folder per app.

To add an app, create `src/apps/<name>/<name>.tsx` with a default export that takes `AppProps`, add it to `src/system/apps.tsx`, and draw its icon in `src/components/app-icon.tsx`.

# Stack

-   Framework: Next.js
-   Styling: SCSS modules, with Tailwind for the base styles

# Known limits

-   Many sites refuse to load inside another page, so they stay blank in Edge. Use its "Open in a real tab" link.
-   Alarms and reminders only work while the page is open.

# Can I contribute?

Sure, open an issue, point out errors, and what not. Wanna fix something yourselves, you're welcome to open a PR and I appreciate it.
