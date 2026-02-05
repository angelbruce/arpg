import { ITEM_RARITY } from '@/constants/gameConstants'

export class Item {
  constructor(name, type, rarity, level = 1) {
    this.name = name
    this.type = type // weapon, armor, accessory
    this.rarity = rarity
    this.level = level
    this.sockets = Math.floor(Math.random() * 6) + 1 // 1-6个孔
    this.properties = this.generateProperties()
    this.id = Math.random().toString(36).substr(2, 9)
  }
  
  // 生成词条属性
  generateProperties() {
    const propertyCount = Math.floor(Math.random() * 11) + 5 // 5-15个词条
    const properties = []
    
    const availableProperties = [
      { name: '攻击速度增强比率', value: Math.random() * 20, type: 'percentage' },
      { name: '施法速度增强比率', value: Math.random() * 20, type: 'percentage' },
      { name: '移动速度增加比率', value: Math.random() * 30, type: 'percentage' },
      { name: '属性增加比率', value: Math.random() * 25, type: 'percentage' },
      { name: '攻击范围增加比率', value: Math.random() * 40, type: 'percentage' },
      { name: '施法范围增加比率', value: Math.random() * 40, type: 'percentage' },
      { name: '稀有物品掉落率', value: Math.random() * 5, type: 'percentage' },
      { name: '传奇物品掉落率', value: Math.random() * 2, type: 'percentage' },
      { name: '增加攻击', value: Math.floor(Math.random() * 50) + 10, type: 'flat' },
      { name: '增加属性', value: Math.floor(Math.random() * 20) + 5, type: 'flat' },
      { name: '增加移动速度', value: Math.floor(Math.random() * 3) + 1, type: 'flat' },
      { name: '增加法术强度', value: Math.floor(Math.random() * 40) + 8, type: 'flat' },
      { name: '增加魔法值', value: Math.floor(Math.random() * 100) + 20, type: 'flat' },
      { name: '增加血量', value: Math.floor(Math.random() * 200) + 50, type: 'flat' },
      { name: '增加发射物攻击数量', value: Math.floor(Math.random() * 3) + 1, type: 'flat' },
      { name: '生命恢复速度提高率', value: Math.random() * 10, type: 'percentage' },
      { name: '魔法恢复速度提高率', value: Math.random() * 15, type: 'percentage' }
    ]
    
    // 随机选择词条
    const shuffled = availableProperties.sort(() => 0.5 - Math.random())
    for (let i = 0; i < Math.min(propertyCount, availableProperties.length); i++) {
      const property = { ...shuffled[i] }
      
      // 根据稀有度调整属性值
      const rarityMultiplier = this.rarity.id === 3 ? 2 : // 传奇
                                this.rarity.id === 2 ? 1.5 : // 稀有
                                this.rarity.id === 1 ? 1.2 : 1 // 魔法
      property.value = Math.floor(property.value * rarityMultiplier)
      
      properties.push(property)
    }
    
    return properties
  }
  
  // 获取物品显示颜色
  getColor() {
    return this.rarity.color
  }
  
  // 获取物品完整名称
  getFullName() {
    return `${this.rarity.name} ${this.name}`
  }
  
  // 检查是否可以插入技能石
  canInsertSkillStone() {
    return this.sockets > 0
  }
  
  // 插入技能石
  insertSkillStone(skillStone) {
    // 这里应该实现具体的插入逻辑
    return true
  }
}