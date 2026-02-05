// Item rarity levels
export const ItemRarity = {
  NORMAL: '普通',
  MAGIC: '魔法', 
  RARE: '稀有',
  LEGENDARY: '传奇'
}

// Item rarity colors
export const ItemRarityColors = {
  [ItemRarity.NORMAL]: '#ffffff',
  [ItemRarity.MAGIC]: '#0080ff',
  [ItemRarity.RARE]: '#ffd700',
  [ItemRarity.LEGENDARY]: '#ff0000'
}

// Item affixes structure (for JavaScript usage)
// {
//   id: string
//   name: string
//   type: 'attackSpeed' | 'castSpeed' | 'moveSpeed' | 'attributes' | 'attackRange' | 'castRange' | 'dropRate' | 'attack' | 'health' | 'mana' | 'projectileCount' | 'healthRegen' | 'manaRegen'
//   value: number
//   isPercentage: boolean
// }

// Equipment slots
export const EquipmentSlot = {
  WEAPON1: 'weapon1',
  WEAPON2: 'weapon2', 
  HEAD: 'head',
  CHEST: 'chest',
  GLOVES: 'gloves',
  BOOTS: 'boots',
  NECKLACE: 'necklace',
  RING1: 'ring1',
  RING2: 'ring2',
  RING3: 'ring3',
  RING4: 'ring4',
  RING5: 'ring5'
}

// Item structure (for JavaScript usage)
// {
//   id: string
//   name: string
//   rarity: ItemRarity
//   level: number
//   affixes: ItemAffix[]
//   socketCount: number
//   sockets: string[] // skill stone IDs
//   equipmentSlot?: EquipmentSlot
//   icon: string
//   stackCount?: number
// }

// Item factory
export class ItemFactory {
  static generateItem(level, rarity) {
    const affixCount = this.getAffixCount(rarity)
    const socketCount = Math.floor(Math.random() * 6) + 1 // 1-6 sockets

    const affixes = []
    for (let i = 0; i < affixCount; i++) {
      affixes.push(this.generateRandomAffix())
    }

    const baseName = this.generateBaseName()
    const type = this.getItemType(baseName)

    return {
      id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: this.generateItemName(rarity, baseName),
      type: type,
      rarity: rarity,
      level: level,
      affixes: affixes,
      socketCount: socketCount,
      sockets: new Array(socketCount).fill(null),
      icon: this.getItemIcon(type, baseName, rarity),
      stackCount: 1,
      getColor: function() {
        return ItemRarityColors[this.rarity] || '#ffffff'
      }
    }
  }
  
  static getAffixCount(rarity) {
    switch (rarity) {
      case ItemRarity.NORMAL: return Math.floor(Math.random() * 3) + 5 // 5-7
      case ItemRarity.MAGIC: return Math.floor(Math.random() * 4) + 7 // 7-10
      case ItemRarity.RARE: return Math.floor(Math.random() * 5) + 10 // 10-14
      case ItemRarity.LEGENDARY: return 15
      default: return 5
    }
  }
  
  static generateRandomAffix() {
    const affixTypes = [
      { type: 'attackSpeed', name: '攻击速度增强', isPercentage: true },
      { type: 'castSpeed', name: '施法速度增强', isPercentage: true },
      { type: 'moveSpeed', name: '移动速度增强', isPercentage: true },
      { type: 'attributes', name: '属性增强', isPercentage: true },
      { type: 'attackRange', name: '攻击范围增强', isPercentage: true },
      { type: 'castRange', name: '施法范围增强', isPercentage: true },
      { type: 'dropRate', name: '稀有物品掉落率', isPercentage: true },
      { type: 'attack', name: '增加攻击', isPercentage: false },
      { type: 'health', name: '增加血量', isPercentage: false },
      { type: 'mana', name: '增加魔法值', isPercentage: false },
      { type: 'projectileCount', name: '增加发射物数量', isPercentage: false },
      { type: 'healthRegen', name: '生命恢复速度提高', isPercentage: true },
      { type: 'manaRegen', name: '魔法恢复速度提高', isPercentage: true }
    ]
    
    const randomAffix = affixTypes[Math.floor(Math.random() * affixTypes.length)]
    const value = randomAffix.isPercentage ? 
      Math.floor(Math.random() * 50) + 1 : // 1-50%
      Math.floor(Math.random() * 100) + 1 // 1-100 points
    
    return {
      id: `affix_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: randomAffix.name,
      type: randomAffix.type,
      value: value,
      isPercentage: randomAffix.isPercentage
    }
  }
  
  static generateBaseName() {
    const baseNames = [
      '长剑', '法杖', '匕首', '战斧', '弓箭',
      '护甲', '头盔', '手套', '靴子',
      '项链', '戒指'
    ]
    return baseNames[Math.floor(Math.random() * baseNames.length)]
  }
  
  static getItemType(baseName) {
    const weaponNames = ['长剑', '法杖', '匕首', '战斧', '弓箭']
    const armorNames = ['护甲', '头盔', '手套', '靴子']
    const accessoryNames = ['项链', '戒指']

    // 检查武器名称是否在物品名称中（例如："普通的战斧" 包含 "战斧"）
    for (const weaponName of weaponNames) {
      if (baseName.includes(weaponName)) {
        return 'weapon'
      }
    }

    // 检查防具名称是否在物品名称中
    for (const armorName of armorNames) {
      if (baseName.includes(armorName)) {
        return 'armor'
      }
    }

    // 检查饰品名称是否在物品名称中
    for (const accessoryName of accessoryNames) {
      if (baseName.includes(accessoryName)) {
        return 'accessory'
      }
    }

    return 'accessory'
  }
  
  static generateItemName(rarity, baseName) {
    const prefixes = {
      [ItemRarity.NORMAL]: ['普通的', '寻常的', '一般的'],
      [ItemRarity.MAGIC]: ['魔法的', '神秘的', '附魔的'],
      [ItemRarity.RARE]: ['稀有的', '珍贵的', '非凡的'],
      [ItemRarity.LEGENDARY]: ['传奇的', '神话的', '永恒的']
    }
    
    const prefixList = prefixes[rarity]
    const prefix = prefixList[Math.floor(Math.random() * prefixList.length)]
    
    return `${prefix}${baseName}`
  }
  
  static getItemIcon(type, baseName, rarity) {
    const typeIcons = {
      weapon: {
        '长剑': '⚔️',
        '法杖': '🪄',
        '匕首': '🗡️',
        '战斧': '🪓',
        '弓箭': '🏹'
      },
      armor: {
        '护甲': '🛡️',
        '头盔': '⛑️',
        '手套': '🧤',
        '靴子': '👢'
      },
      accessory: {
        '项链': '📿',
        '戒指': '💍'
      }
    }

    let icon = '⚔️'

    if (type === 'weapon' && typeIcons.weapon[baseName]) {
      icon = typeIcons.weapon[baseName]
    } else if (type === 'armor' && typeIcons.armor[baseName]) {
      icon = typeIcons.armor[baseName]
    } else if (type === 'accessory' && typeIcons.accessory[baseName]) {
      icon = typeIcons.accessory[baseName]
    }

    return icon
  }
}