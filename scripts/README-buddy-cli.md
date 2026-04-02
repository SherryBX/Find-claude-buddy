# Claude Buddy CLI

CLI helper for Claude Code `/buddy`.

This tool does not hard-code hat or eye values into config. Instead, it searches for a `userID/accountUuid` that matches the target look under Claude Code's local buddy generation algorithm, then writes that ID back to config.

## Features

- Chinese interactive menu
- Search by rarity
- Search by species
- Search by shiny state
- Search by hat
- Search by eye
- Edit buddy name
- Edit buddy description
- Restore backup

## Files

- [find-claude-buddy.js](F:/Download/test/scripts/find-claude-buddy.js)
  Core script. Supports interactive mode and CLI args.

- [buddy-cli.ps1](F:/Download/test/scripts/buddy-cli.ps1)
  Windows launcher.

- [buddy-cli.sh](F:/Download/test/scripts/buddy-cli.sh)
  Linux launcher.

## Start

### Windows

```powershell
powershell -ExecutionPolicy Bypass -File "F:\Download\test\scripts\buddy-cli.ps1"
```

### Linux

```bash
bash scripts/buddy-cli.sh
```

Or:

```bash
chmod +x scripts/buddy-cli.sh
./scripts/buddy-cli.sh
```

## Menu

The interactive menu includes:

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

### Search with conditions

```bash
node scripts/find-claude-buddy.js --rarity legendary --species capybara --shiny true --hat crown --eye @ --limit 5
```

### Apply a specific ID

```bash
node scripts/find-claude-buddy.js --mode apply-id --id d8dad75459fb93067135074d4022e992a4313b95f2c92c76c4bcf7a6f30b0ffc
```

### Edit name

```bash
node scripts/find-claude-buddy.js --mode set-companion --set-name Crumpet
```

### Edit description

```bash
node scripts/find-claude-buddy.js --mode set-companion --set-personality "A golden capybara who watches every line of code."
```

### Edit name and description

```bash
node scripts/find-claude-buddy.js --mode set-companion --set-name Crumpet --set-personality "A golden capybara who watches every line of code."
```

### Restore backup

```bash
node scripts/find-claude-buddy.js --mode restore-backup
```

## Backup

The script creates a backup on first write:

- [`.claude.json.buddy.bak`](C:/Users/Sherry/.claude.json.buddy.bak)

If something goes wrong, restore from the menu or with the restore command above.

## Notes

- `hat` and `eye` are not standalone config fields in Claude Code.
- They are derived from `userID/accountUuid`.
- This tool searches for IDs that produce the target appearance.
- `buddy name` and `buddy description` are written directly to `companion.name` and `companion.personality`.
