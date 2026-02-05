// Character classes enum
export const CharacterClass = {
  WARRIOR: '战士',
  MAGE: '法师', 
  ROGUE: '盗贼',
  SHAMAN: '萨满',
  DRUID: '德鲁伊',
  NECROMANCER: '亡灵法师',
  KNIGHT: '骑士',
  PRIEST: '牧师'
}

// Character structure (for JavaScript usage)
// Note: Removed TypeScript interfaces for JavaScript compatibility

// Character attributes structure:
// {
//   strength: number      // 力量：提供血量
//   intelligence: number  // 智慧：提供魔法值
//   agility: number       // 敏捷：提供闪避
//   armor: number         // 护甲：提供护甲，用来减伤
//   blockRate: number     // 格挡率：进行格挡或者不格挡
//   critRate: number      // 暴击率：法术或攻击按照在攻击的时候会有一定的比率产生暴击伤害
//   critDamageRate: number // 暴击伤害率：暴击时提升法术或攻击的比率
// }

// Character structure:
// {
//   id: string
//   class: CharacterClass
//   name: string
//   level: number
//   attributes: CharacterAttributes
//   currentHealth: number
//   maxHealth: number
//   currentMana: number
//   maxMana: number
//   position: { x: number, y: number }
//   velocity: { x: number, y: number }
//   isDead: boolean
// }

// Character creation factory
export class CharacterFactory {
  static createCharacter(className, name) {
    const baseStats = this.getBaseStats(className)
    const maxHealth = baseStats.strength * 10
    const maxMana = baseStats.intelligence * 10
    
    // 创建基础角色对象
    const character = {
      id: `character_${Date.now()}_${Math.random().toString(36).substr(2,9)}`,
      class: className,
      name: name,
      level:1,
      experience: 0,
      skillPoints: 0, // 初始化技能点数为0
      attributes: baseStats,
      currentHealth: maxHealth,
      maxHealth: maxHealth,
      currentMana: maxMana,
      maxMana: maxMana,
      position: { x: 100, y: window.innerHeight - 100 }, // 屏幕左下角
      velocity: { x: 0, y: 0 },
      isDead: false
    }
    
    // 确保isDead方法正确实现
    character.isDead = function() {
      return this.currentHealth <= 0
    }
    
    // 添加takeDamage方法
    character.takeDamage = function(damage) {
      const actualDamage = Math.max(0, damage - (this.armor || this.attributes.armor || 0))
      this.currentHealth = Math.max(0, this.currentHealth - actualDamage)
      return actualDamage
    }
    
    console.log('Character created:', {
      name: character.name,
      currentHealth: character.currentHealth,
      maxHealth: character.maxHealth,
      isDead: character.isDead(),
      className: character.class
    })
    
    return character
  }

  static getBaseStats(className) {
    const statMaps = {
      [CharacterClass.WARRIOR]: {
        strength: 15, intelligence: 5, agility: 8, armor: 12,
        blockRate: 15, critRate: 10, critDamageRate: 150
      },
      [CharacterClass.MAGE]: {
        strength: 5, intelligence: 15, agility: 6, armor: 5,
        blockRate: 5, critRate: 12, critDamageRate: 180
      },
      [CharacterClass.ROGUE]: {
        strength: 8, intelligence: 7, agility: 15, armor: 7,
        blockRate: 8, critRate: 20, critDamageRate: 200
      },
      [CharacterClass.SHAMAN]: {
        strength: 10, intelligence: 12, agility: 8, armor: 9,
        blockRate: 10, critRate: 11, critDamageRate: 160
      },
      [CharacterClass.DRUID]: {
        strength: 9, intelligence: 11, agility: 10, armor: 8,
        blockRate: 9, critRate: 11, critDamageRate: 165
      },
      [CharacterClass.NECROMANCER]: {
        strength: 6, intelligence: 14, agility: 7, armor: 6,
        blockRate: 6, critRate: 13, critDamageRate: 175
      },
      [CharacterClass.KNIGHT]: {
        strength: 14, intelligence: 6, agility: 6, armor: 14,
        blockRate: 18, critRate: 8, critDamageRate: 140
      },
      [CharacterClass.PRIEST]: {
        strength: 7, intelligence: 13, agility: 9, armor: 7,
        blockRate: 7, critRate: 9, critDamageRate: 155
      }
    }
    
    return statMaps[className]
  }
}