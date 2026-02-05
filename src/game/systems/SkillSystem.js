import { SKILL_HOTKEYS } from '@/constants/gameConstants'

export class SkillSystem {
  constructor() {
    this.skillSlots = new Array(10).fill(null) // 对应QWERASDFZXCV
    this.activeSkills = new Set()
    this.supportSkills = new Set()
    this.auraSkills = new Set()
  }
  
  // 添加技能到技能栏
  addSkillToSlot(skill, slotIndex) {
    if (slotIndex >= 0 && slotIndex < this.skillSlots.length) {
      this.skillSlots[slotIndex] = skill
      
      // 如果是光环技能，激活它
      if (skill.type === '光环类') {
        this.activateAura(skill)
      }
      
      return true
    }
    return false
  }
  
  // 从技能栏移除技能
  removeSkillFromSlot(slotIndex) {
    if (slotIndex >= 0 && slotIndex < this.skillSlots.length) {
      const skill = this.skillSlots[slotIndex]
      
      // 如果是光环技能，停用它
      if (skill && skill.type === '光环类') {
        this.deactivateAura(skill)
      }
      
      this.skillSlots[slotIndex] = null
      return skill
    }
    return null
  }
  
  // 获取技能栏中的技能
  getSkillInSlot(slotIndex) {
    if (slotIndex >= 0 && slotIndex < this.skillSlots.length) {
      return this.skillSlots[slotIndex]
    }
    return null
  }
  
  // 根据快捷键获取技能
  getSkillByHotkey(hotkey) {
    const slotIndex = SKILL_HOTKEYS.indexOf(hotkey.toUpperCase())
    return this.getSkillInSlot(slotIndex)
  }
  
  // 使用技能
  useSkill(skill, user, target, currentTime) {
    if (!skill || !this.canUseSkill(skill, user, currentTime)) {
      return false
    }
    
    const result = skill.use(user, target, currentTime)
    
    if (result && skill.type !== '光环类') {
      this.addActiveSkill(skill)
    }
    
    return result
  }
  
  // 检查技能是否可以使用
  canUseSkill(skill, user, currentTime) {
    return skill.canUse(currentTime, user.currentMana)
  }
  
  // 激活光环技能
  activateAura(skill) {
    if (skill.type === '光环类') {
      skill.activate(skill.user || {})
      this.auraSkills.add(skill)
    }
  }
  
  // 停用光环技能
  deactivateAura(skill) {
    if (skill.type === '光环类') {
      skill.deactivate(skill.user || {})
      this.auraSkills.delete(skill)
    }
  }
  
  // 添加活跃技能
  addActiveSkill(skill) {
    if (skill.type === '辅助类') {
      this.supportSkills.add(skill)
    } else {
      this.activeSkills.add(skill)
    }
  }
  
  // 移除活跃技能
  removeActiveSkill(skill) {
    this.activeSkills.delete(skill)
    this.supportSkills.delete(skill)
  }
  
  // 更新所有活跃技能
  updateSkills(user, currentTime) {
    // 更新光环技能效果
    this.auraSkills.forEach(skill => {
      if (skill.isActive) {
        this.updateAuraEffect(skill, user)
      }
    })
    
    // 更新辅助技能效果
    this.supportSkills.forEach(skill => {
      this.updateSupportEffect(skill, user, currentTime)
    })
  }
  
  // 更新光环效果
  updateAuraEffect(skill, user) {
    // 光环效果的持续更新逻辑
    // 例如：持续恢复生命值、增强属性等
  }
  
  // 更新辅助效果
  updateSupportEffect(skill, user, currentTime) {
    // 辅助技能的持续效果逻辑
    // 例如：临时属性增强、速度提升等
  }
  
  // 获取技能冷却信息
  getSkillCooldownInfo(skill, currentTime) {
    if (!skill) return null
    
    const timeRemaining = Math.max(0, skill.cooldown - (currentTime - skill.lastUsedTime))
    const isReady = timeRemaining === 0
    
    return {
      isReady,
      timeRemaining,
      cooldownPercentage: isReady ? 100 : (timeRemaining / skill.cooldown) * 100
    }
  }
  
  // 获取所有技能的冷却信息
  getAllCooldownsInfo(currentTime) {
    const cooldowns = {}
    
    this.skillSlots.forEach((skill, index) => {
      if (skill) {
        const hotkey = SKILL_HOTKEYS[index]
        cooldowns[hotkey] = this.getSkillCooldownInfo(skill, currentTime)
      }
    })
    
    return cooldowns
  }
  
  // 技能升级
  upgradeSkill(slotIndex) {
    const skill = this.getSkillInSlot(slotIndex)
    if (skill && skill.upgrade()) {
      return true
    }
    return false
  }
  
  // 清理所有技能
  clearAllSkills() {
    this.skillSlots.fill(null)
    this.activeSkills.clear()
    this.supportSkills.clear()
    this.auraSkills.clear()
  }
}