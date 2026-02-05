// Game constants
export const GAME_CONSTANTS = {
  PLAYER_WIDTH: 40,
  PLAYER_HEIGHT: 40,
  MONSTER_DETECTION_RANGE: 10, // 倍速的玩家宽度
  MONSTER_COMBAT_RANGE: 20, // 倍速的玩家宽度
  MELEE_ATTACK_RANGE: 2, // 玩家宽度的2倍 (80像素) - 单体攻击
  AREA_ATTACK_RANGE: 2, // 玩家宽度的3倍 (120像素) - 范围攻击
  RANGED_ATTACK_RANGE: 5, // 玩家宽度的5倍
  SPELL_CAST_RANGE: 3, // 玩家宽度的3倍
  
  // UI网格尺寸
  SKILL_GRID_SIZE: 40,
  EQUIPMENT_GRID_SIZE: 20,
  INVENTORY_GRID_SIZE: 20,
  
  // 界面布局
  SKILL_BAR_COUNT: 10, // QWERASDFZXCV
  EQUIPMENT_SLOTS: 12,
  INVENTORY_ROWS: 20,
  INVENTORY_COLS: 10,
  
  // 游戏设置
  SCENE_COUNT: 100,
  MONSTER_TYPES_MIN: 50,
  MONSTERS_PER_SCENE: 50,
  BOSS_PER_SCENE: 1
}

// 物品稀有度
export const ITEM_RARITY = {
  NORMAL: { name: '普通', color: '#ffffff', id: 0 },
  MAGIC: { name: '魔法', color: '#0080ff', id: 1 },
  RARE: { name: '稀有', color: '#ffff00', id: 2 },
  LEGENDARY: { name: '传奇', color: '#ff0000', id: 3 }
}

// 角色职业
export const CHARACTER_CLASSES = {
  WARRIOR: '战士',
  MAGE: '法师',
  ROGUE: '盗贼',
  SHAMAN: '萨满',
  DRUID: '德鲁伊',
  NECROMANCER: '亡灵法师',
  KNIGHT: '骑士',
  PRIEST: '牧师'
}

// 技能类型
export const SKILL_TYPES = {
  SPELL: '法术类',
  MELEE: '近战类',
  RANGED: '远战类',
  SUPPORT: '辅助类',
  AURA: '光环类'
}

// 键盘快捷键映射
export const SKILL_HOTKEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', 'V']