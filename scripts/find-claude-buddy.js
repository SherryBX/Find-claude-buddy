#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const readline = require("readline/promises");
const { stdin, stdout } = require("process");

const argv = process.argv.slice(2);
const userProfile = process.env.USERPROFILE || process.env.HOME;
const defaultConfigPath = path.join(userProfile, ".claude.json");
const seedSuffix = "friend-2026-401";

const rarityOrder = ["common", "uncommon", "rare", "epic", "legendary"];
const rarityWeights = { common: 60, uncommon: 25, rare: 10, epic: 4, legendary: 1 };
const speciesList = [
  "duck",
  "goose",
  "blob",
  "cat",
  "dragon",
  "octopus",
  "owl",
  "penguin",
  "turtle",
  "snail",
  "ghost",
  "axolotl",
  "capybara",
  "cactus",
  "robot",
  "rabbit",
  "mushroom",
  "chonk",
];
const eyeList = ["\u00b7", "\u2726", "\u00d7", "\u25c9", "@", "\u00b0"];
const hatList = ["none", "crown", "tophat", "propeller", "halo", "wizard", "beanie", "tinyduck"];
const presetTargets = [
  { key: "1", label: "金色卡皮巴拉", rarity: "legendary", species: "capybara", shiny: true },
  { key: "2", label: "金色企鹅", rarity: "legendary", species: "penguin", shiny: true },
  { key: "3", label: "金色龙", rarity: "legendary", species: "dragon", shiny: true },
  { key: "4", label: "金色猫咪", rarity: "legendary", species: "cat", shiny: true },
];

function parseArgs(rawArgs) {
  const out = {
    mode: null,
    configPath: defaultConfigPath,
    apply: false,
    rarity: null,
    species: null,
    shiny: null,
    hat: null,
    eye: null,
    limit: 10,
    maxAttempts: 500000,
    suffixBase: null,
    suffixHitsOnly: false,
    id: null,
    name: null,
    personality: null,
  };

  for (let i = 0; i < rawArgs.length; i += 1) {
    const arg = rawArgs[i];
    switch (arg) {
      case "--interactive":
        out.mode = "interactive";
        break;
      case "--mode":
        out.mode = rawArgs[++i];
        break;
      case "--config":
        out.configPath = rawArgs[++i];
        break;
      case "--apply":
        out.apply = true;
        break;
      case "--rarity":
        out.rarity = rawArgs[++i];
        break;
      case "--species":
        out.species = rawArgs[++i];
        break;
      case "--shiny":
        out.shiny = parseBoolean(rawArgs[++i]);
        break;
      case "--hat":
        out.hat = rawArgs[++i];
        break;
      case "--eye":
        out.eye = rawArgs[++i];
        break;
      case "--limit":
        out.limit = Number(rawArgs[++i]);
        break;
      case "--max-attempts":
        out.maxAttempts = Number(rawArgs[++i]);
        break;
      case "--suffix-base":
        out.suffixBase = rawArgs[++i];
        break;
      case "--hits-only":
        out.suffixHitsOnly = true;
        break;
      case "--id":
        out.id = rawArgs[++i];
        break;
      case "--set-name":
        out.name = rawArgs[++i];
        break;
      case "--set-personality":
        out.personality = rawArgs[++i];
        break;
      case "--help":
      case "-h":
        out.mode = "help";
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!out.mode) {
    out.mode = rawArgs.length === 0 ? "interactive" : "find-full";
  }

  return out;
}

function parseBoolean(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error(`Expected true/false, got: ${value}`);
}

function fnv1a(input) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seed) {
  let value = seed >>> 0;
  return function next() {
    value |= 0;
    value = (value + 1831565813) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function pickRarity(rng) {
  let roll = rng() * 100;
  for (const rarity of rarityOrder) {
    roll -= rarityWeights[rarity];
    if (roll < 0) return rarity;
  }
  return "common";
}

function getBones(id) {
  const rng = createRng(fnv1a(id + seedSuffix));
  const rarity = pickRarity(rng);
  return {
    rarity,
    species: pick(rng, speciesList),
    eye: pick(rng, eyeList),
    hat: rarity === "common" ? "none" : pick(rng, hatList),
    shiny: rng() < 0.01,
  };
}

function safeJsonString(value) {
  return JSON.stringify(value);
}

function ensureBackup(configPath) {
  const backupPath = `${configPath}.buddy.bak`;
  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(configPath, backupPath);
  }
  return backupPath;
}

function readConfig(configPath) {
  const raw = fs.readFileSync(configPath, "utf8");
  const userIdMatch = raw.match(/"userID"\s*:\s*"([0-9a-fA-F-]+)"/);
  const accountUuidMatch = raw.match(/"accountUuid"\s*:\s*"([0-9a-fA-F-]+)"/);
  const companionBlockMatch = raw.match(/"companion"\s*:\s*\{([\s\S]*?)\n\s*\}/);
  const companionBlock = companionBlockMatch ? companionBlockMatch[1] : "";
  const nameMatch = companionBlock.match(/"name"\s*:\s*"([\s\S]*?)"/);
  const personalityMatch = companionBlock.match(/"personality"\s*:\s*"([\s\S]*?)"/);

  return {
    raw,
    userID: userIdMatch ? userIdMatch[1] : null,
    accountUuid: accountUuidMatch ? accountUuidMatch[1] : null,
    companion: {
      name: nameMatch ? JSON.parse(`"${nameMatch[1]}"`) : null,
      personality: personalityMatch ? JSON.parse(`"${personalityMatch[1]}"`) : null,
    },
  };
}

function writeConfigRaw(configPath, raw) {
  fs.writeFileSync(configPath, raw, "utf8");
}

function writeId(configPath, id) {
  const raw = fs.readFileSync(configPath, "utf8");
  const backupPath = ensureBackup(configPath);
  let replaced = false;

  const updated = raw.replace(/"(accountUuid|userID)"\s*:\s*"([0-9a-fA-F-]+)"/, (match, field) => {
    replaced = true;
    return `"${field}": "${id}"`;
  });

  if (!replaced) {
    throw new Error("Neither accountUuid nor userID was found in the config file");
  }

  writeConfigRaw(configPath, updated);
  return backupPath;
}

function updateCompanionFields(configPath, fields) {
  let raw = fs.readFileSync(configPath, "utf8");
  const backupPath = ensureBackup(configPath);

  const companionMatch = raw.match(/"companion"\s*:\s*\{([\s\S]*?)\n(\s*)\}/);
  if (!companionMatch) {
    throw new Error('The "companion" block was not found in the config file');
  }

  let block = companionMatch[1];
  const indent = `${companionMatch[2]}  `;

  if (fields.name !== undefined && fields.name !== null) {
    if (/"name"\s*:/.test(block)) {
      block = block.replace(/"name"\s*:\s*"([\s\S]*?)"/, `"name": ${safeJsonString(fields.name)}`);
    } else {
      block = `\n${indent}"name": ${safeJsonString(fields.name)},${block}`;
    }
  }

  if (fields.personality !== undefined && fields.personality !== null) {
    if (/"personality"\s*:/.test(block)) {
      block = block.replace(/"personality"\s*:\s*"([\s\S]*?)"/, `"personality": ${safeJsonString(fields.personality)}`);
    } else {
      const prefix = block.trim().length > 0 ? "," : "";
      block = `${block}${prefix}\n${indent}"personality": ${safeJsonString(fields.personality)}`;
    }
  }

  raw = raw.replace(/"companion"\s*:\s*\{([\s\S]*?)\n(\s*)\}/, `"companion": {${block}\n$2}`);
  writeConfigRaw(configPath, raw);
  return backupPath;
}

function restoreBackup(configPath) {
  const backupPath = `${configPath}.buddy.bak`;
  if (!fs.existsSync(backupPath)) {
    throw new Error(`Backup file not found: ${backupPath}`);
  }
  fs.copyFileSync(backupPath, configPath);
  return backupPath;
}

function matchesTarget(bones, options) {
  if (options.rarity && bones.rarity !== options.rarity) return false;
  if (options.species && bones.species !== options.species) return false;
  if (options.shiny !== null && bones.shiny !== options.shiny) return false;
  if (options.hat && bones.hat !== options.hat) return false;
  if (options.eye && bones.eye !== options.eye) return false;
  return true;
}

function findFullMatches(options) {
  const results = [];
  for (let attempts = 0; attempts < options.maxAttempts && results.length < options.limit; attempts += 1) {
    const id = crypto.randomBytes(32).toString("hex");
    const bones = getBones(id);
    if (matchesTarget(bones, options)) {
      results.push({ id, ...bones });
    }
  }
  return results;
}

function findSuffixMatches(baseId, options) {
  if (!baseId || baseId.length < 2) {
    throw new Error("A full base ID is required for suffix search");
  }

  const prefix = baseId.slice(0, -2);
  const results = [];
  for (let i = 0; i < 256; i += 1) {
    const suffix = i.toString(16).padStart(2, "0");
    const id = `${prefix}${suffix}`;
    const bones = getBones(id);
    const hit = matchesTarget(bones, options);
    if (!options.suffixHitsOnly || hit) {
      results.push({ suffix, id, ...bones, hit });
    }
  }
  return results;
}

function maskId(id) {
  if (!id) return "(none)";
  if (id.length <= 12) return id;
  return `${id.slice(0, 6)}...${id.slice(-6)}`;
}

function formatBuddyLine(index, result) {
  const shinyText = result.shiny ? "金色" : "普通";
  return `[${index}] ${result.rarity} ${result.species} | ${shinyText} | 帽子=${result.hat} | 眼睛=${result.eye} | ${maskId(result.id)}`;
}

function printJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function printHelp() {
  const helpText = `
Claude buddy 中文 CLI

交互菜单:
  node scripts/find-claude-buddy.js
  node scripts/find-claude-buddy.js --interactive

条件搜索:
  node scripts/find-claude-buddy.js --rarity legendary --species capybara --shiny true --hat crown --eye ✦ --limit 5

应用指定 ID:
  node scripts/find-claude-buddy.js --mode apply-id --id <hex-id>

修改伙伴名称或描述:
  node scripts/find-claude-buddy.js --mode set-companion --set-name Crumpet --set-personality "A golden capybara who..."

恢复备份:
  node scripts/find-claude-buddy.js --mode restore-backup
`.trim();
  stdout.write(`${helpText}\n`);
}

async function ask(rl, question, fallback = "") {
  const answer = await rl.question(question);
  if (answer.trim() === "") return fallback;
  return answer.trim();
}

async function askChoice(rl, question, allowed, fallback = "") {
  while (true) {
    const answer = (await ask(rl, question, fallback)).toLowerCase();
    if (allowed.includes(answer)) return answer;
    stdout.write(`请输入以下选项之一: ${allowed.join(", ")}\n`);
  }
}

function showCurrentState(configPath) {
  const config = readConfig(configPath);
  const activeId = config.accountUuid || config.userID;
  const bones = activeId ? getBones(activeId) : null;
  stdout.write("\n当前 buddy\n");
  stdout.write(`ID: ${maskId(activeId)}\n`);
  stdout.write(`名称: ${config.companion.name || "(未设置)"}\n`);
  stdout.write(`描述: ${config.companion.personality || "(未设置)"}\n`);
  if (bones) {
    stdout.write(`结果: ${bones.rarity} ${bones.species}, 金色=${bones.shiny}, 帽子=${bones.hat}, 眼睛=${bones.eye}\n`);
  }
  stdout.write("\n");
}

async function searchFlow(rl, configPath, preset = null) {
  const rarityPrompt = preset ? preset.rarity : await ask(rl, `稀有度 (${rarityOrder.join("/")}/any，默认 any): `, "any");
  const speciesPrompt = preset ? preset.species : await ask(rl, `物种 (${speciesList.join("/")}/any，默认 any): `, "any");
  const shinyPrompt = preset ? String(preset.shiny) : await ask(rl, "是否金色？(true/false/any，默认 any): ", "any");
  const hatPrompt = await ask(rl, `帽子 (${hatList.join("/")}/any，默认 any): `, "any");
  const eyePrompt = await ask(rl, `眼睛 (${eyeList.join("/")}/any，默认 any): `, "any");
  const limitPrompt = await ask(rl, "显示几个候选？(默认 5): ", "5");
  const maxAttemptsPrompt = await ask(rl, "最大搜索次数？(默认 500000): ", "500000");

  const options = {
    rarity: rarityPrompt === "any" ? null : rarityPrompt,
    species: speciesPrompt === "any" ? null : speciesPrompt,
    shiny: shinyPrompt === "any" ? null : parseBoolean(shinyPrompt),
    hat: hatPrompt === "any" ? null : hatPrompt,
    eye: eyePrompt === "any" ? null : eyePrompt,
    limit: Number(limitPrompt) || 5,
    maxAttempts: Number(maxAttemptsPrompt) || 500000,
  };

  stdout.write("\n正在搜索...\n");
  const results = findFullMatches(options);
  if (results.length === 0) {
    stdout.write("在当前搜索次数内没有找到匹配的 buddy。\n\n");
    return;
  }

  stdout.write("\n候选结果\n");
  results.forEach((result, index) => {
    stdout.write(`${formatBuddyLine(index + 1, result)}\n`);
  });
  stdout.write("\n");

  const pickPrompt = await ask(rl, "输入要应用的候选编号（直接回车跳过）: ", "");
  if (!pickPrompt) return;

  const selectedIndex = Number(pickPrompt) - 1;
  if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= results.length) {
    stdout.write("选择无效。\n\n");
    return;
  }

  const selected = results[selectedIndex];
  const backupPath = writeId(configPath, selected.id);
  stdout.write(`已应用: ${formatBuddyLine(selectedIndex + 1, selected)}\n`);
  stdout.write(`备份文件: ${backupPath}\n\n`);
}

async function editCompanionFlow(rl, configPath, mode) {
  const config = readConfig(configPath);
  if (mode === "name") {
    const nextName = await ask(rl, `输入新的 buddy 名称（当前: ${config.companion.name || "(未设置)"}）: `);
    if (!nextName) {
      stdout.write("已跳过。\n\n");
      return;
    }
    const backupPath = updateCompanionFields(configPath, { name: nextName });
    stdout.write(`名称已更新。备份文件: ${backupPath}\n\n`);
    return;
  }

  const nextDescription = await ask(
    rl,
    `输入新的 buddy 描述（当前: ${config.companion.personality || "(未设置)"}）: `,
  );
  if (!nextDescription) {
    stdout.write("已跳过。\n\n");
    return;
  }
  const backupPath = updateCompanionFields(configPath, { personality: nextDescription });
  stdout.write(`描述已更新。备份文件: ${backupPath}\n\n`);
}

async function restoreFlow(rl, configPath) {
  const confirm = await askChoice(rl, "是否从备份恢复？(y/n，默认 n): ", ["y", "n"], "n");
  if (confirm !== "y") {
    stdout.write("已跳过。\n\n");
    return;
  }
  const backupPath = restoreBackup(configPath);
  stdout.write(`已从备份恢复: ${backupPath}\n\n`);
}

async function presetFlow(rl, configPath) {
  stdout.write("\n快捷预设\n");
  presetTargets.forEach((preset) => {
    stdout.write(`${preset.key}. ${preset.label}\n`);
  });
  stdout.write("\n");

  const choice = await ask(rl, "输入预设编号（直接回车取消）: ", "");
  const preset = presetTargets.find((item) => item.key === choice);
  if (!preset) {
    stdout.write("已取消。\n\n");
    return;
  }
  await searchFlow(rl, configPath, preset);
}

async function interactiveMain(configPath) {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  try {
    while (true) {
      showCurrentState(configPath);
      stdout.write("Buddy 菜单\n");
      stdout.write("1. 查看当前 buddy\n");
      stdout.write("2. 按条件搜索\n");
      stdout.write("3. 使用快捷预设\n");
      stdout.write("4. 修改 buddy 名称\n");
      stdout.write("5. 修改 buddy 描述\n");
      stdout.write("6. 从备份恢复\n");
      stdout.write("0. 退出\n\n");

      const choice = await ask(rl, "请选择功能: ", "0");
      stdout.write("\n");

      if (choice === "0") break;
      if (choice === "1") {
        showCurrentState(configPath);
        continue;
      }
      if (choice === "2") {
        await searchFlow(rl, configPath);
        continue;
      }
      if (choice === "3") {
        await presetFlow(rl, configPath);
        continue;
      }
      if (choice === "4") {
        await editCompanionFlow(rl, configPath, "name");
        continue;
      }
      if (choice === "5") {
        await editCompanionFlow(rl, configPath, "description");
        continue;
      }
      if (choice === "6") {
        await restoreFlow(rl, configPath);
        continue;
      }

      stdout.write("未知选项。\n\n");
    }
  } finally {
    rl.close();
  }
}

function runNonInteractive(options) {
  const config = readConfig(options.configPath);

  if (options.mode === "help") {
    printHelp();
    return;
  }

  if (options.mode === "apply-id") {
    if (!options.id) {
      throw new Error("--id is required for --mode apply-id");
    }
    const backupPath = writeId(options.configPath, options.id);
    printJson({
      applied: true,
      id: options.id,
      bones: getBones(options.id),
      backupPath,
    });
    return;
  }

  if (options.mode === "set-companion") {
    const backupPath = updateCompanionFields(options.configPath, {
      name: options.name,
      personality: options.personality,
    });
    printJson({
      updated: true,
      name: options.name,
      personality: options.personality,
      backupPath,
    });
    return;
  }

  if (options.mode === "restore-backup") {
    const backupPath = restoreBackup(options.configPath);
    printJson({ restored: true, backupPath });
    return;
  }

  if (options.mode === "find-suffix") {
    const baseId = options.suffixBase || config.accountUuid || config.userID;
    const results = findSuffixMatches(baseId, options);
    printJson({ baseId, count: results.length, results });
    return;
  }

  const results = findFullMatches(options);
  const output = {
    count: results.length,
    criteria: {
      rarity: options.rarity,
      species: options.species,
      shiny: options.shiny,
      hat: options.hat,
      eye: options.eye,
      maxAttempts: options.maxAttempts,
    },
    results,
  };

  if (options.apply && results[0]) {
    output.applied = true;
    output.backupPath = writeId(options.configPath, results[0].id);
  }

  printJson(output);
}

async function main() {
  const options = parseArgs(argv);
  if (options.mode === "interactive") {
    await interactiveMain(options.configPath);
    return;
  }
  runNonInteractive(options);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
