// Monster types - 50+ different types
export const MONSTER_TYPES = {
  // Slime types
  GREEN_SLIME: { name: '绿色史莱姆', emoji: '🟢', level: 1, health: 30, damage: 5 },
  BLUE_SLIME: { name: '蓝色史莱姆', emoji: '🔵', level: 2, health: 40, damage: 8 },
  RED_SLIME: { name: '红色史莱姆', emoji: '🔴', level: 3, health: 50, damage: 12 },
  
  // Undead types
  SKELETON: { name: '骷髅战士', emoji: '💀', level: 2, health: 60, damage: 15 },
  ZOMBIE: { name: '僵尸', emoji: '🧟', level: 1, health: 40, damage: 8 },
  GHOUL: { name: '食尸鬼', emoji: '👻', level: 3, health: 80, damage: 20 },
  
  // Animal types
  WOLF: { name: '野狼', emoji: '🐺', level: 2, health: 50, damage: 12 },
  BEAR: { name: '巨熊', emoji: '🐻', level: 4, health: 100, damage: 25 },
  BAT: { name: '吸血蝙蝠', emoji: '🦇', level: 1, health: 30, damage: 6 },
  
  // Elemental types
  FIRE_ELEMENTAL: { name: '火元素', emoji: '🔥', level: 3, health: 70, damage: 18 },
  ICE_ELEMENTAL: { name: '冰元素', emoji: '❄️', level: 3, health: 70, damage: 16 },
  LIGHTNING_ELEMENTAL: { name: '雷元素', emoji: '⚡', level: 3, health: 70, damage: 22 },
  
  // Demonic types
  IMP: { name: '小恶魔', emoji: '👹', level: 1, health: 35, damage: 10 },
  DEMON: { name: '恶魔', emoji: '👿', level: 3, health: 80, damage: 25 },
  HELL_HOUND: { name: '地狱猎犬', emoji: '🐕‍🦺', level: 2, health: 60, damage: 18 },
  
  // Plant types
  VENUS_FLYTRAP: { name: '维纳斯捕蝇草', emoji: '🌿', level: 1, health: 25, damage: 4 },
  MAN_EATING_PLANT: { name: '食人花', emoji: '🌺', level: 2, health: 40, damage: 10 },
  
  // Insect types
  GIANT_SPIDER: { name: '巨型蜘蛛', emoji: '🕷️', level: 2, health: 45, damage: 12 },
  SCORPION: { name: '蝎子', emoji: '🦂', level: 1, health: 30, damage: 8 },
  
  // Dragon types
  BABY_DRAGON: { name: '幼龙', emoji: '🐉', level: 4, health: 120, damage: 30 },
  DRAGON_WHELP: { name: '龙类', emoji: '🐉', level: 2, health: 90, damage: 22 },
  
  // Construct types
  GOLEM: { name: '魔像', emoji: '🗿', level: 3, health: 150, damage: 20 },
  CLAY_GOLEM: { name: '泥魔像', emoji: '🟫', level: 1, health: 60, damage: 8 },
  
  // Ghost types
  PHANTOM: { name: '幽灵', emoji: '👻', level: 2, health: 40, damage: 15 },
  WRAITH: { name: '怨灵', emoji: '👻', level: 3, health: 60, damage: 20 },
  
  // Flying types
  HARPY: { name: '鹰身女妖', emoji: '🧚', level: 2, health: 50, damage: 14 },
  ROC: { name: '大鹏', emoji: '🦅', level: 3, health: 70, damage: 18 },
  
  // Beast types
  MANTICORE: { name: '曼提科尔', emoji: '🦁', level: 2, health: 55, damage: 16 },
  CHIMERA: { name: '奇美拉', emoji: '🐉', level: 4, health: 90, damage: 28 },
  
  // Undead elite types
  DEATH_KNIGHT: { name: '死亡骑士', emoji: '⚔️', level: 4, health: 100, damage: 30 },
  LICH: { name: '巫妖', emoji: '🧙', level: 5, health: 120, damage: 35 },
  
  // Giant types
  CYCLOPS: { name: '独眼巨人', emoji: '👹', level: 3, health: 80, damage: 25 },
  TROLL: { name: '食人魔', emoji: '🧌', level: 2, health: 70, damage: 18 },
  
  // Dark magic types
  DARK_MAGE: { name: '黑巫师', emoji: '🧙‍♂️', level: 3, health: 80, damage: 22 },
  NECROMANCER_APPRENTICE: { name: '亡灵法师学徒', emoji: '💀', level: 2, health: 60, damage: 16 },
  
  // Boss types
  DRAGON_LORD: { name: '龙王', emoji: '🐉', level: 6, health: 200, damage: 50, isBoss: true },
  DEMON_LORD: { name: '恶魔领主', emoji: '👿', level: 6, health: 180, damage: 45, isBoss: true },
  ANCIENT_LICH: { name: '远古巫妖', emoji: '🧙', level: 6, health: 160, damage: 40, isBoss: true }
}

// Get all monster types
export const getAllMonsterTypes = () => {
  return Object.values(MONSTER_TYPES)
}

// Get monster type by name
export const getMonsterType = (typeName) => {
  return Object.values(MONSTER_TYPES).find(type => type.name === typeName) || MONSTER_TYPES.GREEN_SLIME
}

// Get random monster type for a given scene level
export const getRandomMonsterType = (sceneLevel) => {
  const types = Object.values(MONSTER_TYPES).filter(type => !type.isBoss)
  const maxLevel = Math.min(sceneLevel + 2, 4)
  const availableTypes = types.filter(type => type.level <= maxLevel)
  
  if (availableTypes.length === 0) return MONSTER_TYPES.GREEN_SLIME
  return availableTypes[Math.floor(Math.random() * availableTypes.length)]
}

// Get boss type for a given scene level
export const getBossType = (sceneLevel) => {
  const bossTypes = Object.values(MONSTER_TYPES).filter(type => type.isBoss)
  const minLevel = Math.max(1, sceneLevel - 1)
  const availableBosses = bossTypes.filter(type => type.level >= minLevel && type.level <= sceneLevel + 1)
  
  if (availableBosses.length === 0) return MONSTER_TYPES.DEMON_LORD
  return availableBosses[Math.floor(Math.random() * availableBosses.length)]
}