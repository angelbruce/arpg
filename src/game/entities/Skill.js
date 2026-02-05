import { SKILL_TYPES } from '@/constants/gameConstants'

export class Skill {
  constructor(name, type, description, manaCost = 0, cooldown = 0) {
    this.name = name
    this.type = type
    this.description = description
    this.manaCost = manaCost
    this.cooldown = cooldown
    this.level = 1
    this.maxLevel = 10
    this.id = Math.random().toString(36).substr(2, 9)
    this.lastUsedTime = 0
  }
  
  // 检查技能是否可以使用
  canUse(currentTime, currentMana) {
    const cooldownElapsed = currentTime - this.lastUsedTime >= this.cooldown
    const enoughMana = currentMana >= this.manaCost
    return cooldownElapsed && enoughMana
  }
  
  // 使用技能
  use(user, target, currentTime) {
    if (!this.canUse(currentTime, user.currentMana)) {
      return false
    }
    
    this.lastUsedTime = currentTime
    user.useMana(this.manaCost)
    
    return this.executeSkill(user, target)
  }
  
  // 执行技能效果（子类需要重写）
  executeSkill(user, target) {
    console.log(`执行技能: ${this.name}`)
    return true
  }
  
  // 升级技能
  upgrade() {
    if (this.level < this.maxLevel) {
      this.level++
      this.onUpgrade()
      return true
    }
    return false
  }
  
  // 升级时的效果（子类可以重写）
  onUpgrade() {
    // 默认减少冷却时间和消耗
    this.cooldown = Math.max(0, this.cooldown * 0.9)
    this.manaCost = Math.max(0, this.manaCost * 0.9)
  }
}

// 法术类技能
export class SpellSkill extends Skill {
  constructor(name, description, manaCost, cooldown, damage, spellType) {
    super(name, SKILL_TYPES.SPELL, description, manaCost, cooldown)
    this.damage = damage
    this.spellType = spellType // fire, ice, lightning
  }
  
  executeSkill(user, target) {
    let finalDamage = this.damage * (1 + user.intelligence / 100)
    
    // 检查暴击
    if (Math.random() * 100 < user.critRate) {
      finalDamage *= user.critDamageRate / 100
    }
    
    return target.takeDamage(finalDamage)
  }
}

// 近战类技能
export class MeleeSkill extends Skill {
  constructor(name, description, manaCost, cooldown, damage) {
    super(name, SKILL_TYPES.MELEE, description, manaCost, cooldown)
    this.damage = damage
  }
  
  executeSkill(user, target) {
    let finalDamage = this.damage * (1 + user.strength / 100)
    
    // 检查暴击
    if (Math.random() * 100 < user.critRate) {
      finalDamage *= user.critDamageRate / 100
    }
    
    return target.takeDamage(finalDamage)
  }
}

// 远战类技能
export class RangedSkill extends Skill {
  constructor(name, description, manaCost, cooldown, damage) {
    super(name, SKILL_TYPES.RANGED, description, manaCost, cooldown)
    this.damage = damage
  }
  
  executeSkill(user, target) {
    let finalDamage = this.damage * (1 + user.agility / 100)
    
    // 检查暴击
    if (Math.random() * 100 < user.critRate) {
      finalDamage *= user.critDamageRate / 100
    }
    
    return target.takeDamage(finalDamage)
  }
}

// 辅助类技能
export class SupportSkill extends Skill {
  constructor(name, description, manaCost, cooldown, effect) {
    super(name, SKILL_TYPES.SUPPORT, description, manaCost, cooldown)
    this.effect = effect // 速效描述
  }
  
  executeSkill(user, target) {
    // 辅助技能通常增强用户属性
    switch (this.effect) {
      case 'increase_projectile_count':
        // 增加发射物数量
        user.projectileCount = (user.projectileCount || 1) + 1
        break
      case 'increase_attributes':
        // 增强属性
        user.strength += 5
        user.intelligence += 5
        user.agility += 5
        break
      case 'increase_movement_speed':
        // 增加移动速度
        user.speed += 1
        break
      default:
        break
    }
    return true
  }
}

// 光环类技能
export class AuraSkill extends Skill {
  constructor(name, description, auraType, range = 100) {
    super(name, SKILL_TYPES.AURA, description, 0, 0)
    this.auraType = auraType
    this.range = range
    this.isActive = false
  }
  
  activate(user) {
    this.isActive = true
    // 应用光环效果
    this.applyAuraEffect(user)
  }
  
  deactivate(user) {
    this.isActive = false
    // 移除光环效果
    this.removeAuraEffect(user)
  }
  
  applyAuraEffect(user) {
    switch (this.auraType) {
      case 'attribute_aura':
        user.strength += 10
        user.intelligence += 10
        user.agility += 10
        break
      case 'attack_aura':
        // 增加攻击力光环
        break
      case 'life_steal_aura':
        // 吸血光环
        break
      default:
        break
    }
  }
  
  removeAuraEffect(user) {
    // 移除光环效果的逻辑
  }
}