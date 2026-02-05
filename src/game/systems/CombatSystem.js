import { GAME_CONSTANTS } from '@/constants/gameConstants'
import { Projectile } from '@/game/entities/Projectile'
import { useGameStore } from '@/stores/game'


export class CombatSystem {
  constructor() {
    this.activeCombatants = new Set()
    this.projectiles = []
  }
  
  // 检查两个实体之间的碰撞
  checkCollision(entity1, entity2) {
    const dx = entity1.x - entity2.x
    const dy = entity1.y - entity2.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    const minDistance = this.getEntityRadius(entity1) + this.getEntityRadius(entity2)
    return distance < minDistance
  }
  
  // 获取实体半径（用于碰撞检测）
  getEntityRadius(entity) {
    // 根据实体类型返回不同的半径
    if (entity.constructor.name === 'Player' || entity.characterClass) {
      return 20 // 玩家半径
    } else if (entity.constructor.name === 'Monster' || entity.type) {
      return 15 // 怪物半径
    }
    return 10 // 默认半径
  }
  
  // 分离重叠的实体
  separateEntities(entity1, entity2) {
    const dx = entity1.x - entity2.x
    const dy = entity1.y - entity2.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    
    if (distance === 0) {
      // 如果完全重叠，随机方向推开
      const angle = Math.random() * Math.PI * 2
      entity1.x += Math.cos(angle) * 2
      entity1.y += Math.sin(angle) * 2
      entity2.x -= Math.cos(angle) * 2
      entity2.y -= Math.sin(angle) * 2
      return
    }
    
    const minDistance = this.getEntityRadius(entity1) + this.getEntityRadius(entity2)
    if (distance < minDistance) {
      const overlap = minDistance - distance
      const separationX = (dx / distance) * overlap * 0.5
      const separationY = (dy / distance) * overlap * 0.5
      
      entity1.x += separationX
      entity1.y += separationY
      entity2.x -= separationX
      entity2.y -= separationY
    }
  }
  
  // 检查并处理所有实体间的碰撞
  checkAllCollisions(entities) {
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        if (this.checkCollision(entities[i], entities[j])) {
          this.separateEntities(entities[i], entities[j])
        }
      }
    }
  }
  
  // 添加战斗参与者
  addCombatant(entity) {
    this.activeCombatants.add(entity)
    entity.isInCombat = true
  }
  
  // 移除战斗参与者
  removeCombatant(entity) {
    this.activeCombatants.delete(entity)
    entity.isInCombat = false
  }
  
  // 处理攻击
  processAttack(attacker, target, skill = null) {
    console.log('=== COMBAT DEBUG ===')
    console.log('Attacker:', attacker.constructor.name, 'Target:', target.constructor.name)
    console.log('Target HP before:', target.currentHealth, '/', target.maxHealth)
    
    if (!target || target.isDead()) {
      console.log('Target is null or dead, returning')
      return 0
    }
    
    let damage = 0
    
    if (skill) {
      // 使用技能攻击
      damage = skill.executeSkill(attacker, target)
      
      // 如果是法术类技能，创建投射物
      if (skill.type === '法术类' && skill.spellType) {
        this.createProjectile(attacker, target, skill)
      }
    } else {
      // 普通攻击
      damage = this.calculateNormalAttackDamage(attacker)
      console.log('Base damage calculated:', damage)
    }
    
    // 检查闪避
    const dodgeCheck = this.checkDodge(target)
    console.log('Dodge check:', dodgeCheck, '(target.agility =', target.agility, ')')
    if (dodgeCheck) {
      damage = 0
      console.log('Attack dodged!')
    }
    
    // 检查格挡
    const blockCheck = this.checkBlock(target)
    console.log('Block check:', blockCheck, '(target.blockRate =', target.blockRate, ')')
    if (blockCheck && damage > 0) {
      const oldDamage = damage
      damage = Math.floor(damage * 0.5)
      console.log('Attack blocked! Damage reduced from', oldDamage, 'to', damage)
    }
    
    // 检查暴击
    const critCheck = this.checkCrit(attacker)
    console.log('Crit check:', critCheck, '(attacker.critRate =', attacker.critRate, ')')
    if (critCheck && damage > 0) {
      const oldDamage = damage
      damage = Math.floor(damage * (attacker.critDamageRate / 100))
      console.log('Critical hit! Damage increased from', oldDamage, 'to', damage)
    }
    
    console.log('Final damage before armor:', damage)
    
    // 应用伤害
    const actualDamage = target.takeDamage(damage)
    console.log('Actual damage after armor:', actualDamage)
    console.log('Target HP after:', target.currentHealth, '/', target.maxHealth)
    
    // 检查目标是否死亡
    if (target.isDead()) {
      console.log('Target died!')
      this.onTargetDeath(attacker, target)
    }

    console.log('=== END COMBAT DEBUG ===')
    return actualDamage
  }

  // 创建投射物
  createProjectile(attacker, target, skill) {
    const projectile = new Projectile(
      attacker.x || attacker.position?.x || 0,
      attacker.y || attacker.position?.y || 0,
      target.x || target.position?.x || 0,
      target.y || target.position?.y || 0,
      skill.damage || 20,
      skill.spellType || 'normal',
      attacker
    )

    this.addProjectile(projectile)
  }

  // 计算普通攻击伤害
  calculateNormalAttackDamage(attacker) {
    console.log(attacker)
    let attack = 10;
    const gameStore = useGameStore();
    const equipments = gameStore.playerEquipment;
    for(let name in equipments) {
        let value = equipments[name];
        console.log('[e]',name,value)
        if(!value) continue;
        for(let affix of (value.affixes || [])) {
          if(affix.name == '增加攻击') {
            console.log('[ea]',affix.value)
            attack += affix.value;
          }
        }
    }

    console.log('xx',attack)

    return attack
  }
  
  // 检查闪避
  checkDodge(target) {
    return Math.random() * 100 < target.agility
  }
  
  // 检查格挡
  checkBlock(target) {
    return Math.random() * 100 < target.blockRate
  }
  
  // 检查暴击
  checkCrit(attacker) {
    return Math.random() * 100 < attacker.critRate
  }
  
  // 目标死亡处理
  onTargetDeath(killer, target) {
    this.removeCombatant(target)
    
    // 触发掉落
    if (target.constructor.name === 'Monster' || target.isBoss !== undefined) {
      const loot = this.generateLoot(target)
      
      // 触发道具掉落（通过自定义事件）
      this.dispatchEvent(new CustomEvent('monsterDeath', {
        detail: {
          monster: target,
          loot: loot,
          position: { x: target.x || target.position?.x || 0, y: target.y || target.position?.y || 0 }
        }
      }))
    }
  }
  
  // 分发事件（辅助方法）
  dispatchEvent(event) {
    // 这个方法需要在使用CombatSystem的地方实现事件监听
    console.log('Combat event:', event.type, event.detail)
  }
  
  // 生成掉落物品
  generateLoot(monster) {
    const items = []
    const lootCount = monster.lootCount
    
    for (let i = 0; i < lootCount; i++) {
      const item = this.generateRandomItem(monster.level)
      items.push(item)
    }
    
    return items
  }
  
  // 生成随机物品
  generateRandomItem(level = 1) {
    const { ItemFactory, ItemRarity } = require('@/types/item')
    
    // 随机决定稀有度
    const rarityRoll = Math.random() * 100
    let rarity = ItemRarity.NORMAL
    
    if (rarityRoll < 2) {
      rarity = ItemRarity.LEGENDARY // 2%
    } else if (rarityRoll < 10) {
      rarity = ItemRarity.RARE // 8%
    } else if (rarityRoll < 35) {
      rarity = ItemRarity.MAGIC // 25%
    }
    
    return ItemFactory.generateItem(level, rarity)
  }
  
  // 更新战斗状态
  update() {
    // 更新所有战斗参与者的状态
    this.activeCombatants.forEach(combatant => {
      // 自然恢复
      if (!combatant.isDead()) {
        this.naturalRegeneration(combatant)
      }
    })
    
    // 更新投射物
    this.updateProjectiles()
  }
  
  // 自然恢复
  naturalRegeneration(entity) {
    // 每秒恢复1%的最大生命值和魔法值
    const healthRegen = entity.maxHealth * 0.01
    const manaRegen = entity.maxMana * 0.01
    
    entity.heal(healthRegen)
    entity.restoreMana(manaRegen)
  }
  
  // 更新投射物
  updateProjectiles() {
    this.projectiles = this.projectiles.filter(projectile => {
      projectile.update()
      
      // 检查碰撞（需要在游戏循环中传入怪物列表）
      // 这里只检查生命周期，实际碰撞检测在外部处理
      if (projectile.isOutOfRange()) {
        return false
      }
      
      return true
    })
  }
  
  // 处理投射物与怪物的碰撞
  handleProjectileCollisions(monsters) {
    if (!monsters || monsters.length === 0) return
    
    this.projectiles.forEach(projectile => {
      if (!projectile.alive) return
      
      const hitMonster = projectile.checkCollision(monsters)
      
      if (hitMonster) {
        // 对怪物造成伤害
        this.processAttack(projectile.owner, hitMonster, null)
        
        // 标记投射物为已击中
        projectile.onHit()
      }
    })
  }
  
  // 添加投射物
  addProjectile(projectile) {
    this.projectiles.push(projectile)
  }
  
  // 清理战斗系统
  cleanup() {
    this.activeCombatants.clear()
    this.projectiles = []
  }
}