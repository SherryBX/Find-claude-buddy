# Find Claude Buddy

这是一个给 Claude Code `/buddy` 用的小工具。

它的核心思路不是直接把帽子、眼睛之类的外观字段硬写进配置，而是按照 Claude Code 本地的 buddy 生成算法，搜索能命中目标外观的 `userID/accountUuid`，然后写回本机 `~/.claude.json`。

它还支持修改：

- buddy 名称
- buddy 描述

并支持按以下条件搜索：

- 稀有度
- 物种
- 是否金色
- 帽子
- 眼睛

## 文件说明

- [scripts/find-claude-buddy.js](scripts/find-claude-buddy.js)
  核心脚本，支持交互模式和命令行参数模式。

- [scripts/buddy-cli.ps1](scripts/buddy-cli.ps1)
  Windows 启动脚本。

- [scripts/buddy-cli.sh](scripts/buddy-cli.sh)
  Linux 启动脚本。

## 启动方式

### Windows

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\buddy-cli.ps1"
```

### Linux

```bash
bash ./scripts/buddy-cli.sh
```

或者：

```bash
chmod +x ./scripts/buddy-cli.sh
./scripts/buddy-cli.sh
```

## 交互菜单

启动脚本后会进入中文菜单，包含：

```text
1. 查看当前 buddy
2. 按条件搜索
3. 使用快捷预设
4. 修改 buddy 名称
5. 修改 buddy 描述
6. 从备份恢复
0. 退出
```

## 命令行示例

### 条件搜索

```bash
node ./scripts/find-claude-buddy.js --rarity legendary --species capybara --shiny true --hat crown --eye @ --limit 5
```

### 应用指定 ID

```bash
node ./scripts/find-claude-buddy.js --mode apply-id --id d8dad75459fb93067135074d4022e992a4313b95f2c92c76c4bcf7a6f30b0ffc
```

### 修改名称

```bash
node ./scripts/find-claude-buddy.js --mode set-companion --set-name Crumpet
```

### 修改描述

```bash
node ./scripts/find-claude-buddy.js --mode set-companion --set-personality "一只会盯着你每一行代码的金色卡皮巴拉。"
```

### 恢复备份

```bash
node ./scripts/find-claude-buddy.js --mode restore-backup
```

## 说明

- `帽子` 和 `眼睛` 不是 Claude Code 里的独立配置项。
- 它们是根据 `userID/accountUuid` 一起算出来的。
- 所以这个工具做的是“搜索能生成目标外观的 ID”，而不是直接写一个帽子字段进去。
- 名称和描述会直接写入 `companion.name` 与 `companion.personality`。
