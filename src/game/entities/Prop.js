export const PROP_TYPES = {
  RESURRECTION_SCROLL: '复活卷轴',
  HP_POTION: 'HP恢复药剂',
  MP_POTION: 'MP恢复药剂'
}

export class Prop {
  constructor(type, x, y) {
    this.id = `prop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.type = type
    this.x = x
    this.y = y
    this.icon = this.getPropIcon(type)
    this.description = this.getPropDescription(type)
  }
  
  getPropIcon(type) {
    const icons = {
      [PROP_TYPES.RESURRECTION_SCROLL]: '📜',
      [PROP_TYPES.HP_POTION]: '🧪',
      [PROP_TYPES.MP_POTION]: '💧'
    }
    return icons[type] || '❓'
  }
  
  getPropDescription(type) {
    const descriptions = {
      [PROP_TYPES.RESURRECTION_SCROLL]: '死亡后可以在3秒内复活',
      [PROP_TYPES.HP_POTION]: '恢复100点生命值',
      [PROP_TYPES.MP_POTION]: '恢复50点魔法值'
    }
    return descriptions[type] || '未知道具'
  }
  
  // 使用道具
  use(player) {
    switch (this.type) {
      case PROP_TYPES.RESURRECTION_SCROLL:
        // 复活卷轴需要在死亡时使用
        return false
      case PROP_TYPES.HP_POTION:
        const healAmount = 100
        const healed = player.heal(healAmount)
        return healed > 0
      case PROP_TYPES.MP_POTION:
        const manaAmount = 50
        const restored = player.restoreMana(manaAmount)
        return restored > 0
      default:
        return false
    }
  }
  
  // 检查是否可以立即使用
  canUseNow(player) {
    if (this.type === PROP_TYPES.RESURRECTION_SCROLL) {
      return false // 复活卷轴只能在死亡时使用
    }
    
    if (this.type === PROP_TYPES.HP_POTION) {
      return player.currentHealth < player.maxHealth
    }
    
    if (this.type === PROP_TYPES.MP_POTION) {
      return player.currentMana < player.maxMana
    }
    
    return true
  }
  
  // 死亡后使用复活卷轴
  useResurrection(player) {
    if (this.type !== PROP_TYPES.RESURRECTION_SCROLL) return false
    
    player.currentHealth = player.maxHealth
    player.currentMana = player.maxMana
    player.isDead = false
    
    return true
  }
}
