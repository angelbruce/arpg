// Skill types
export const SkillType = {
  MAGIC: '法术类',
  MELEE: '近战类', 
  RANGED: '远战类',
  SUPPORT: '辅助类',
  AURA: '光环类'
}

// Skill categories and specific skills
export const SkillNames = {
  // Magic skills
  FIREBALL: '火球术',
  FIREWALL: '火墙术',
  ICEBALL: '冰球术',
  ICEWALL: '冰墙术',
  LIGHTNING: '雷电术',
  LIGHTNING_CHAIN: '闪电链',
  PUPPET: '傀儡术',
  ENSLAVE: '奴役术',
  
  // Melee skills
  HEAVY_BLOW: '重击',
  FRENZY_BLOW: '狂击',
  MULTI_STRIKE: '多重攻击',
  
  // Ranged skills
  WIND_ARROW: '风箭',
  POISON_ARROW: '毒箭',
  
  // Support skills
  INCREASE_PROJECTILES: '提高发射物数量',
  INCREASE_CHAIN_RANGE: '提升连锁范围',
  ENHANCE_ATTRIBUTES: '增强属性',
  INCREASE_MOVE_SPEED: '增加移动速度',
  INCREASE_ATTACK_RANGE: '增加攻击范围',
  INCREASE_CAST_RANGE: '增加法术范围',
  INCREASE_ATTACK_SPEED: '增加攻击速度',
  INCREASE_CAST_SPEED: '增加施法速度',
  INCREASE_MANA: '增加魔法值',
  INCREASE_HEALTH: '增加血量',
  UPGRADE_SKILL_LEVEL: '提升技能石等级',
  INCREASE_ENSLAVED_COUNT: '提升奴役怪物数量',
  INCREASE_PUPPET_COUNT: '提升召唤傀儡数量',
  REPEAT_CAST: '重复施法',
  HEALTH_REGENERATION: '每秒生命恢复速度',
  MANA_REGENERATION: '每秒魔力恢复速度',
  
  // Aura skills
  ATTRIBUTE_AURA: '属性光环',
  ATTACK_AURA: '攻击光环',
  LIFESTEAL_AURA: '吸血光环',
  MANASTEAL_AURA: '吸魔光环',
  ATTACK_SPEED_AURA: '攻速光环',
  CAST_SPEED_AURA: '施法速度光环',
  RANGE_AURA: '范围光环',
  SLOW_AURA: '减速光环',
  HEALTH_REGEN_REDUCTION_AURA: '减生命恢复光环'
}

// Skill stone structure (for JavaScript usage)
// {
//   id: string
//   name: string
//   type: SkillType
//   level: number
//   maxLevel: number
//   description: string
//   icon: string
//   cooldown: number
//   manaCost: number
//   range: number
//   damage?: number
//   duration?: number
//   isActive: boolean // true for active skills, false for support/aura
// }

// Skill factory
export class SkillStoneFactory {
  static createSkillStone(skillName) {
    const skillConfig = this.getSkillConfig(skillName)
    
    return {
      id: `skill_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: skillName,
      type: skillConfig.type,
      level: 1,
      maxLevel: 10,
      description: skillConfig.description,
      icon: skillConfig.icon,
      cooldown: skillConfig.cooldown,
      manaCost: skillConfig.manaCost,
      range: skillConfig.range,
      damage: skillConfig.damage,
      duration: skillConfig.duration,
      isActive: skillConfig.isActive
    }
  }
  
  static getSkillConfig(skillName) {
    const configs = {
      // Magic skills
      [SkillNames.FIREBALL]: {
        type: SkillType.MAGIC,
        description: '产生一个或多个火球，击中怪物造成伤害',
        icon: '🔥',
        cooldown: 2.5,
        manaCost: 10,
        range: 300,
        damage: 25,
        isActive: true
      },
      [SkillNames.FIREWALL]: {
        type: SkillType.MAGIC,
        description: '产生矩形火墙区域，穿过该区域的怪物会受到伤害',
        icon: '🔥',
        cooldown: 1500,
        manaCost: 25,
        range: 200,
        damage: 15,
        duration: 5000,
        isActive: true
      },
      [SkillNames.ICEBALL]: {
        type: SkillType.MAGIC,
        description: '产生一个或多个冰球，击中怪物造成伤害',
        icon: '❄️',
        cooldown: 50,
        manaCost: 10,
        range: 300,
        damage: 20,
        isActive: true
      },
      [SkillNames.ICEWALL]: {
        type: SkillType.MAGIC,
        description: '产生矩形冰墙区域，阻挡怪物移动',
        icon: '🧱',
        cooldown: 2000,
        manaCost: 30,
        range: 200,
        duration: 8000,
        isActive: true
      },
      [SkillNames.LIGHTNING]: {
        type: SkillType.MAGIC,
        description: '产生一个或多个电球，击中怪物造成伤害',
        icon: '⚡',
        cooldown: 50,
        manaCost: 12,
        range: 350,
        damage: 30,
        isActive: true
      },
      [SkillNames.LIGHTNING_CHAIN]: {
        type: SkillType.MAGIC,
        description: '产生闪电链，被击中的怪物都会受到伤害',
        icon: '⚡',
        cooldown: 1000,
        manaCost: 20,
        range: 400,
        damage: 25,
        isActive: true
      },
      [SkillNames.PUPPET]: {
        type: SkillType.MAGIC,
        description: '将死亡的怪物变为盟友，辅助攻击并嘲讽引流',
        icon: '🎭',
        cooldown: 2500,
        manaCost: 40,
        range: 150,
        duration: 30000,
        minions: 1, // 基础召唤物数量
        minionsPerLevel: 1, // 每级增加的召唤物数量
        isActive: true
      },
      [SkillNames.ENSLAVE]: {
        type: SkillType.MAGIC,
        description: '将活着的怪物变为盟友，保留装备与技能',
        icon: '👹',
        cooldown: 4000,
        manaCost: 60,
        range: 200,
        duration: 20000,
        isActive: true
      },
      
      // Melee skills
      [SkillNames.HEAVY_BLOW]: {
        type: SkillType.MELEE,
        description: '强力重击，造成大量伤害',
        icon: '⚔️',
        cooldown: 1500,
        manaCost: 5,
        range: 50,
        damage: 11.1,
        isActive: true
      },
      [SkillNames.FRENZY_BLOW]: {
        type: SkillType.MELEE,
        description: '疯狂连击，快速攻击多次',
        icon: '🗡️',
        cooldown: 500,
        manaCost: 8,
        range: 50,
        damage: 11,
        hitCount: 4,
        isActive: true
      },
      [SkillNames.MULTI_STRIKE]: {
        type: SkillType.MELEE,
        description: '多重打击，同时攻击多个目标',
        icon: '🪓',
        cooldown: 1000,
        manaCost: 10,
        range: 80,
        damage: 25,
        isActive: true
      },
      
      // Ranged skills
      [SkillNames.WIND_ARROW]: {
        type: SkillType.RANGED,
        description: '射出风箭，快速穿透敌人',
        icon: '🏹',
        cooldown: 400,
        manaCost: 6,
        range: 500,
        damage: 18,
        isActive: true
      },
      [SkillNames.POISON_ARROW]: {
        type: SkillType.RANGED,
        description: '射出毒箭，造成持续伤害',
        icon: '☠️',
        cooldown: 50,
        manaCost: 8,
        range: 450,
        damage: 12,
        duration: 5000,
        isActive: true
      },
      
      // Support skills
      [SkillNames.INCREASE_PROJECTILES]: {
        type: SkillType.SUPPORT,
        description: '提高发射物数量',
        icon: '➕',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_CHAIN_RANGE]: {
        type: SkillType.SUPPORT,
        description: '提升连锁范围',
        icon: '🔗',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.ENHANCE_ATTRIBUTES]: {
        type: SkillType.SUPPORT,
        description: '增强属性',
        icon: '💪',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_MOVE_SPEED]: {
        type: SkillType.SUPPORT,
        description: '增加移动速度',
        icon: '👟',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_ATTACK_RANGE]: {
        type: SkillType.SUPPORT,
        description: '增加攻击范围',
        icon: '📏',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_CAST_RANGE]: {
        type: SkillType.SUPPORT,
        description: '增加法术范围',
        icon: '📐',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_ATTACK_SPEED]: {
        type: SkillType.SUPPORT,
        description: '增加攻击速度',
        icon: '⚡',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_CAST_SPEED]: {
        type: SkillType.SUPPORT,
        description: '增加施法速度',
        icon: '🪄',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_MANA]: {
        type: SkillType.SUPPORT,
        description: '增加魔法值',
        icon: '💙',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_HEALTH]: {
        type: SkillType.SUPPORT,
        description: '增加血量',
        icon: '❤️',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.UPGRADE_SKILL_LEVEL]: {
        type: SkillType.SUPPORT,
        description: '提升技能石等级',
        icon: '⬆️',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_ENSLAVED_COUNT]: {
        type: SkillType.SUPPORT,
        description: '提升奴役怪物数量',
        icon: '👥',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.INCREASE_PUPPET_COUNT]: {
        type: SkillType.SUPPORT,
        description: '提升召唤傀儡数量',
        icon: '🎭',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.REPEAT_CAST]: {
        type: SkillType.SUPPORT,
        description: '重复施法',
        icon: '🔄',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.HEALTH_REGENERATION]: {
        type: SkillType.SUPPORT,
        description: '每秒生命恢复速度',
        icon: '💚',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      [SkillNames.MANA_REGENERATION]: {
        type: SkillType.SUPPORT,
        description: '每秒魔力恢复速度',
        icon: '💙',
        cooldown: 0,
        manaCost: 0,
        range: 0,
        isActive: false
      },
      
      // Aura skills
      [SkillNames.ATTRIBUTE_AURA]: {
        type: SkillType.AURA,
        description: '属性光环，提升周围友军属性',
        icon: '✨',
        cooldown: 0,
        manaCost: 0,
        range: 200,
        isActive: false
      },
      [SkillNames.ATTACK_AURA]: {
        type: SkillType.AURA,
        description: '攻击光环，提升周围友军攻击力',
        icon: '⚔️',
        cooldown: 0,
        manaCost: 0,
        range: 200,
        isActive: false
      },
      [SkillNames.LIFESTEAL_AURA]: {
        type: SkillType.AURA,
        description: '吸血光环，攻击时回复生命',
        icon: '🩸',
        cooldown: 0,
        manaCost: 0,
        range: 200,
        isActive: false
      },
      [SkillNames.MANASTEAL_AURA]: {
        type: SkillType.AURA,
        description: '吸魔光环，攻击时回复魔法',
        icon: '💠',
        cooldown: 0,
        manaCost: 0,
        range: 200,
        isActive: false
      },
      [SkillNames.ATTACK_SPEED_AURA]: {
        type: SkillType.AURA,
        description: '攻速光环，提升周围友军攻击速度',
        icon: '🏃',
        cooldown: 0,
        manaCost: 0,
        range: 200,
        isActive: false
      },
      [SkillNames.CAST_SPEED_AURA]: {
        type: SkillType.AURA,
        description: '施法速度光环，提升周围友军施法速度',
        icon: '🪄',
        cooldown: 0,
        manaCost: 0,
        range: 200,
        isActive: false
      },
      [SkillNames.RANGE_AURA]: {
        type: SkillType.AURA,
        description: '范围光环，提升周围友军攻击范围',
        icon: '📡',
        cooldown: 0,
        manaCost: 0,
        range: 200,
        isActive: false
      },
      [SkillNames.SLOW_AURA]: {
        type: SkillType.AURA,
        description: '减速光环，降低周围敌人移动速度',
        icon: '🐌',
        cooldown: 0,
        manaCost: 0,
        range: 150,
        isActive: false
      },
      [SkillNames.HEALTH_REGEN_REDUCTION_AURA]: {
        type: SkillType.AURA,
        description: '减生命恢复光环，降低周围敌人生命恢复',
        icon: '💔',
        cooldown: 0,
        manaCost: 0,
        range: 150,
        isActive: false
      }
    }
    
    return configs[skillName] || {
      type: SkillType.MAGIC,
      description: '未知技能',
      icon: '❓',
      cooldown: 1000,
      manaCost: 10,
      range: 100,
      isActive: true
    }
  }
}