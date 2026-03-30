# Markdown Editor for Kiro

A local WYSIWYG markdown editor designed to create issue docs and notes that AI coding assistants (like [Kiro](https://kiro.dev)) can understand — including screenshots.

![WYSIWYG editing with images](screenshots/medit1.png)

## Features

- **WYSIWYG editing** — Write markdown like a word processor (bold, headers, bullets, tables, images)
- **Paste images directly** — Clipboard paste or drag & drop, auto-saved to `{filename}.assets/` folder
- **Clean markdown output** — No base64 blobs; images saved as files with proper references
- **Kiro metadata** — Embeds `@kiro-assets` comment so AI agents know where to find screenshots
- **Copy All Content** — One-click copy of rendered preview (with images) to paste into Kiro chat
- **Copy File Path** — Quick copy of the file path to reference in Kiro
- **Output sync** — Configure a target path to auto-sync docs into any project workspace
- **Cmd+S / Ctrl+S** to save

![Markdown split view with preview](screenshots/medit2.png)

## Quick Start

```bash
npm install
npm start
```

Open http://localhost:3917

## Usage with Kiro IDE

1. Set the **Output Path** in the sidebar to a folder inside your project workspace
2. Write your issue docs with screenshots
3. In Kiro IDE, reference the synced `.md` file — Kiro reads the text and the `@kiro-assets` path tells it where to find images
4. Or click **📋 Copy All Content** to copy the rendered preview (with inline images) and paste directly into Kiro chat

![Copy content to paste into Kiro chat](screenshots/medit3.png)

## File Structure

```
docs/
├── my-issue.md                  # Your markdown file
└── my-issue.assets/             # Auto-created image folder
    ├── 1711698123.png
    └── 1711698456.png
```

Saved `.md` files include a metadata block:

```markdown
<!-- @kiro-start -->
<!-- @kiro-assets: /absolute/path/to/my-issue.assets -->
<!-- @kiro-end -->
```

## Shell Alias (optional)

Add to your `~/.zshrc`:

```bash
mdedit() {
  if ! lsof -i :3917 -sTCP:LISTEN >/dev/null 2>&1; then
    cd /path/to/markdowneditor && node server.js &
    sleep 1
  fi
  open http://localhost:3917
}
```

Then just run `mdedit` to start and open the editor.

## License

MIT
