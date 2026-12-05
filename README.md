# Wish Studio

[Русский README](README.ru.md)

Wish Studio is a local editor for creating small congratulation websites. You can build a multi-page greeting, customize its background and effects, add photos, music, interactive pages, and export the result as a single HTML file.

## Features

- Browser-based project editing.
- Multiple page types: welcome, letter, memories, music, song list, interactive choice, and custom page.
- Phone and desktop preview modes.
- Theme, accent color, background image, and animated particle settings.
- Automatic project saving in the browser's `localStorage`.
- Export to `congratulation-site.html`.
- Optional password protection for exported sites with encrypted content.

## Requirements

- Python 3
- A modern browser

## Run

### Windows

Run:

```bat
run.bat
```

The script starts the local server and opens:

```text
http://localhost:5173
```

### Manual Start

```bash
python server.py
```

Then open:

```text
http://localhost:5173
```

## Usage

1. Set the project title, favicon, password, and visual style in the sidebar.
2. Add, remove, and reorder pages.
3. Edit the content of the selected page.
4. Check the result in the phone or desktop preview.
5. Click `Export Site` to download the finished HTML file.

The `Stop` button shuts down the local server. The editor also tries to stop the server automatically when the page is closed.

## Project Structure

```text
.
+-- app.js       # editor, preview, and export logic
+-- index.html   # editor markup
+-- styles.css   # editor interface styles
+-- server.py    # simple local HTTP server
+-- run.bat      # Windows launcher
```

## Notes

- The project does not require a build step or external dependencies.
- Editor data is stored locally in the browser.
- The exported file can be shared as a standalone HTML page.
