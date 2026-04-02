# Find Claude Buddy

CLI helper for Claude Code `/buddy`.

This project helps you search for a `userID/accountUuid` that produces the buddy appearance you want under Claude Code's local generation algorithm, then writes that ID back to your local `~/.claude.json`.

It also supports editing:

- buddy name
- buddy description

And searching by:

- rarity
- species
- shiny state
- hat
- eye

## Files

- [scripts/find-claude-buddy.js](scripts/find-claude-buddy.js)
  Core script. Supports interactive mode and CLI args.

- [scripts/buddy-cli.ps1](scripts/buddy-cli.ps1)
  Windows launcher.

- [scripts/buddy-cli.sh](scripts/buddy-cli.sh)
  Linux launcher.

- [README.zh-CN.md](README.zh-CN.md)
  Chinese README.

## Start

### Windows

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\buddy-cli.ps1"
```

### Linux

```bash
bash ./scripts/buddy-cli.sh
```

Or:

```bash
chmod +x ./scripts/buddy-cli.sh
./scripts/buddy-cli.sh
```

## Interactive menu

The launcher opens a Chinese interactive menu with:

```text
1. View current buddy
2. Search by conditions
3. Quick presets
4. Edit buddy name
5. Edit buddy description
6. Restore from backup
0. Exit
```

## CLI examples

### Search

```bash
node ./scripts/find-claude-buddy.js --rarity legendary --species capybara --shiny true --hat crown --eye @ --limit 5
```

### Apply a specific ID

```bash
node ./scripts/find-claude-buddy.js --mode apply-id --id d8dad75459fb93067135074d4022e992a4313b95f2c92c76c4bcf7a6f30b0ffc
```

### Edit name

```bash
node ./scripts/find-claude-buddy.js --mode set-companion --set-name Crumpet
```

### Edit description

```bash
node ./scripts/find-claude-buddy.js --mode set-companion --set-personality "A golden capybara who watches every line of code."
```

### Restore backup

```bash
node ./scripts/find-claude-buddy.js --mode restore-backup
```

## Notes

- `hat` and `eye` are not standalone config fields in Claude Code.
- They are derived from `userID/accountUuid`.
- This tool searches for IDs that produce the target appearance.
- Name and description are written directly to `companion.name` and `companion.personality`.
