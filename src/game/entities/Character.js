import { GAME_CONSTANTS, CHARACTER_CLASSES } from '@/constants/gameConstants'

export class Character {
  constructor(characterClass) {
    this.characterClass = characterClass
    this.level = 1
    this.experience = 0
    
    // 基础属性
    this.strength = 10 + (characterClass === CHARACTER_CLASSES.WARRIOR ? 5 : 0)
    this.intelligence = 10 + (characterClass === CHARACTER_CLASSES.MAGE ? 5 : 0)
    this.agility = 10 + (characterClass === CHARACTER_CLASSES.ROGUE ? 5 : 0)
    this.armor = 5
    this.blockRate = 10
    this.critRate = 5
    this.critDamageRate = 150
    
    // 派生属性
    this.maxHealth = this.strength * 10
    this.maxMana = this.intelligence * 10
    this.currentHealth = this.maxHealth
    this.currentMana = this.maxMana
    
    // 位置和移动
    this.x = 0
    this.y = 0
    this.targetX = null
    this.targetY = null
    this.speed = 2
    
    // 战斗状态
    this.isInCombat = false
    this.attackSpeed = 1.0
    this.castSpeed = 1.0
    this.attackRange = GAME_CONSTANTS.MELEE_ATTACK_RANGE
    this.castRange = GAME_CONSTANTS.SPELL_CAST_RANGE
    
    // 装备和技能
    this.equipment = {
      weapon1: null,
      weapon2: null,
      head: null,
      chest: null,
      gloves: null,
      boots: null,
      necklace: null,
      ring1: null,
      ring2: null,
      ring3: null,
      ring4: null,
      ring5: null
    }
    
    this.skillSlots = new Array(10).fill(null)
    this.inventory = []
  }
  
  // 设置目标位置（用于连续移动）
  setTarget(x, y) {
    this.targetX = x
    this.targetY = y
  }
  
  // 更新移动（每帧调用）
  updateMovement(deltaTime) {
    if (this.targetX === null || this.targetY === null) return
    
    const dx = this.targetX - this.x
    const dy = this.targetY - this.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    
    if (distance < this.speed) {
      // 到达目标
      this.x = this.targetX
      this.y = this.targetY
      this.targetX = null
      this.targetY = null
    } else {
      // 向目标移动
      const moveRatio = this.speed / distance
      this.x += dx * moveRatio
      this.y += dy * moveRatio
    }
  }
  
  // 立即移动到位置（保留原有功能）
  moveTo(x, y) {
    this.x = x
    this.y = y
    this.targetX = null
    this.targetY = null
  }
  
  // 受到伤害
  takeDamage(damage) {
    const actualDamage = Math.max(0, damage - this.armor)
    this.currentHealth = Math.max(0, this.currentHealth - actualDamage)
    return actualDamage
  }
  
  // 恢复生命值
  heal(amount) {
    const healed = Math.min(amount, this.maxHealth - this.currentHealth)
    this.currentHealth += healed
    return healed
  }
  
  // 消耗魔法值
  useMana(amount) {
    if (this.currentMana >= amount) {
      this.currentMana -= amount
      return true
    }
    return false
  }
  
  // 恢复魔法值
  restoreMana(amount) {
    const restored = Math.min(amount, this.maxMana - this.currentMana)
    this.currentMana += restored
    return restored
  }
  
  // 装备物品
  equipItem(item, slot) {
    if (this.equipment[slot]) {
      this.inventory.push(this.equipment[slot])
    }
    this.equipment[slot] = item
    this.recalculateStats()
  }
  
  // 卸下装备
  unequipItem(slot) {
    if (this.equipment[slot]) {
      this.inventory.push(this.equipment[slot])
      this.equipment[slot] = null
      this.recalculateStats()
    }
  }
  
  // 重新计算属性
  recalculateStats() {
    // 重置为基础属性
    // 这里应该根据装备和技能效果重新计算
    // 暂时简化实现
  }
  
  // 检查是否死亡
  isDead() {
    return this.currentHealth <= 0
  }
}