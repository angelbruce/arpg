import { GAME_CONSTANTS } from '@/constants/gameConstants'

export class Monster {
  constructor(type, level = 1) {
    this.id = `monster_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.type = type
    this.level = level
    this.isMonster = true
    this.isBoss = Math.random() < 0.02 // 2%概率是BOSS
    
    // 基础属性
    this.strength = 8 + level * 2
    this.intelligence = 6 + level * 1.5
    this.agility = 7 + level * 1.5
    this.armor = 1 + level * 0.5 // 进一步降低护甲，让技能伤害更明显
    this.blockRate = 3 + level * 0.5 // 降低格挡率
    this.critRate = 3 + level * 0.5
    this.critDamageRate = 120 + level * 5
    
    // 派生属性
    this.maxHealth = this.strength * 15
    // BOSS血量乘以10倍
    if (this.isBoss) {
      this.maxHealth *= 10
    }
    this.maxMana = this.intelligence * 8
    this.currentHealth = this.maxHealth
    this.currentMana = this.maxMana
    
    // 位置和移动
    // 限制怪物在底部区域生成，模拟在地面上
    this.x = Math.random() * 800
    this.y = 300 + Math.random() * 300  // 限制在底部区域（300-600像素）
    
    // 根据怪物类型设置不同的基础速度
    let baseSpeed = 0.5 // 默认速度
    switch(type) {
      case '绿色史莱姆':
      case '蓝色史莱姆':
      case '红色史莱姆':
        baseSpeed = 0.3 // 史类较慢
        break
      case '蜘蛛':
      case '吸血蝙蝠':
        baseSpeed = 0.7 // 快速移动的怪物
        break
      case '骷髅战士':
      case '僵尸':
      case '哥布林':
      case '兽人':
      case '牛头人':
        baseSpeed = 0.4 // 中等偏慢
        break
      case '野狼':
      case '蛇':
        baseSpeed = 0.6 // 中等偏快
        break
      case '恶魔':
      case '石像鬼':
      case '地狱犬':
        baseSpeed = 0.5 // 中等
        break
      case '鳄鱼':
      case '山鬼':
      case '吸血鬼':
      case '幽灵':
      case '巫妖':
        baseSpeed = 0.45 // 中等偏慢
        break
      default:
        baseSpeed = 0.5
    }
    
    this.baseSpeed = baseSpeed
    this.speed = baseSpeed
    this.originalX = this.x
    this.originalY = this.y
    
    // 战斗状态
    this.isInCombat = false
    this.target = null
    this.attackSpeed = 0.8
    this.castSpeed = 1.2
    this.attackRange = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.MELEE_ATTACK_RANGE
    this.castRange = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.SPELL_CAST_RANGE
    
    // AI状态
    this.detectionRange = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.MONSTER_DETECTION_RANGE
    this.combatRange = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.MONSTER_COMBAT_RANGE
    this.lastAttackTime = 0
    this.attackCooldown = 2000 // 2秒攻击间隔
    
    // 技能系统
    this.skills = []
    this.lastSkillTime = 0
    this.skillCooldown = 3000 // 3秒技能间隔
    this.initializeSkills()
    
    // 掉落物品数量
    this.lootCount = this.isBoss ? 
      Math.floor(Math.random() * 6) + 5 : // BOSS掉落5-10件
      Math.floor(Math.random() * 3) + 1 // 普通怪物掉落1-3件
  }
  
  // 初始化怪物技能
  initializeSkills() {
    // 根据怪物类型和等级初始化技能
    const skillChance = this.level * 0.1 + (this.isBoss ? 0.5 : 0.1) // 等级越高，BOSS，技能概率越高
    
    console.log(`${this.type}(${this.id}) 开始初始化技能，类型: ${this.type}，等级: ${this.level}，力量: ${this.strength}，智力: ${this.intelligence}，生命值: ${this.maxHealth}，法术型: ${this.isMagicType()}，近战型: ${this.isMeleeType()}，技能概率: ${skillChance}`);
    
    if (Math.random() < skillChance) {
      // 根据怪物类型决定技能类型
      if (this.isMeleeType()) {
        // 近战怪物技能
        this.skills.push({
          name: '猛击',
          type: 'melee',
          damage: this.strength * 1.5,
          range: this.attackRange,
          cooldown: 3000,
          manaCost: 10
        })
        console.log(`${this.type} 获得近战技能: 猛击`);
      } else if (this.isMagicType()) {
        // 远程/法术怪物技能
        let magicSkills = [
          {
            name: '火球术',
            type: 'magic',
            damage: this.intelligence * 1.2,
            range: this.castRange,
            cooldown: 4000,
            manaCost: 15
          },
          {
            name: '冰球术',
            type: 'magic',
            damage: this.intelligence * 1.1,
            range: this.castRange,
            cooldown: 4500,
            manaCost: 16,
            effect: 'freeze', // 冰冻效果
            effectChance: 0.2, // 20%几率造成减速
            effectDuration: 1500 // 减速持续时间
          },
          {
            name: '雷电术',
            type: 'magic',
            damage: this.intelligence * 1.3,
            range: this.castRange,
            cooldown: 5000,
            manaCost: 18,
            effect: 'stun', // 麻痹效果
            effectChance: 0.15, // 15%几率麻痹
            effectDuration: 1000 // 麻痹持续时间
          },
          {
            name: '风箭',
            type: 'magic',
            damage: this.intelligence * 0.9,
            range: this.castRange,
            cooldown: 3500,
            manaCost: 12,
            effect: 'knockback', // 击退效果
            effectChance: 0.25 // 25%几率击退
          },
          {
            name: '毒箭',
            type: 'magic',
            damage: this.intelligence * 0.8,
            range: this.castRange,
            cooldown: 4200,
            manaCost: 14,
            effect: 'poison', // 毒素效果
            effectChance: 0.3, // 30%几率中毒
            effectDuration: 5000, // 中毒持续5秒
            effectDamage: this.intelligence * 0.3 // 每秒毒素伤害
          }
        ];
        
        // 根据怪物类型调整技能偏好，确保特定怪物使用特定技能
        if (this.type === '幽灵') {
          // 幽灵优先使用冰球术
          if (Math.random() < 0.8) { // 80%概率使用冰球术
            this.skills.push(magicSkills.find(skill => skill.name === '冰球术'));
          } else {
            // 其他20%概率随机选择其他技能
            const otherSkills = magicSkills.filter(skill => skill.name !== '冰球术');
            const selectedSkill = otherSkills[Math.floor(Math.random() * otherSkills.length)];
            this.skills.push(selectedSkill);
          }
        } else if (this.type === '恶魔') {
          // 恶魔优先使用火球术
          if (Math.random() < 0.8) { // 80%概率使用火球术
            this.skills.push(magicSkills.find(skill => skill.name === '火球术'));
          } else {
            // 其他20%概率随机选择其他技能
            const otherSkills = magicSkills.filter(skill => skill.name !== '火球术');
            const selectedSkill = otherSkills[Math.floor(Math.random() * otherSkills.length)];
            this.skills.push(selectedSkill);
          }
        } else if (this.type === '巫妖') {
          // 巫妖优先使用雷电术
          if (Math.random() < 0.8) { // 80%概率使用雷电术
            this.skills.push(magicSkills.find(skill => skill.name === '雷电术'));
          } else {
            // 其他20%概率随机选择其他技能
            const otherSkills = magicSkills.filter(skill => skill.name !== '雷电术');
            const selectedSkill = otherSkills[Math.floor(Math.random() * otherSkills.length)];
            this.skills.push(selectedSkill);
          }
        } else {
          // 其他魔法型怪物随机选择技能
          const selectedSkill = magicSkills[Math.floor(Math.random() * magicSkills.length)];
          this.skills.push(selectedSkill);
        }
        console.log(`${this.type} 获得法术技能: ${this.skills[this.skills.length - 1].name}`);
        }
      // BOSS额外技能
      if (this.isBoss) {
        this.skills.push({
          name: '大地震击',
          type: 'aoe',
          damage: this.strength * 2,
          range: this.attackRange * 2,
          cooldown: 5000,
          manaCost: 25
        })
        console.log(`${this.type} (BOSS) 获得额外技能: 大地震击`);
      }
      
      console.log(`${this.type}(${this.id}) 最终拥有 ${this.skills.length} 个技能: [${this.skills.map(s => s.name).join(', ')}]`);
    } else {
      console.log(`${this.type}(${this.id}) 未获得任何技能，随机数: ${Math.random()} >= ${skillChance}`);
    }
  }
  
  // 判断是否为近战类型怪物
  isMeleeType() {
    const meleeTypes = [
      '绿色史莱姆', '蓝色史莱姆', '红色史莱姆', // 史莱姆类
      '骷髅战士', '僵尸', '哥布林', '兽人', '牛头人', // 地面近战怪物
      '野狼', '蛇', '鳄鱼', '山鬼', '吸血鬼' // 野兽和近战怪物
    ];
    return meleeTypes.includes(this.type);
  }
  
  // 判断是否为魔法类型怪物
  isMagicType() {
    const magicTypes = [
      '吸血蝙蝠', '蜘蛛', '恶魔', '石像鬼', '地狱犬', // 飞行/远程怪物
      '幽灵', '巫妖' // 魔法生物
    ];
    return magicTypes.includes(this.type);
  }
  
  // 使用技能
  useSkill(target, currentTime) {
    console.log(`${this.type} 尝试使用技能，当前魔法值: ${this.currentMana}，技能数量: ${this.skills.length}`);
    
    if (this.skills.length === 0) {
      console.log(`${this.type} 没有任何技能`);
      return false
    }
    if (currentTime - this.lastSkillTime < this.skillCooldown) {
      console.log(`${this.type} 技能仍在冷却中，还需 ${(this.skillCooldown - (currentTime - this.lastSkillTime))}ms`);
      return false
    }
    if (this.currentMana < 10) {
      console.log(`${this.type} 魔法值不足，当前: ${this.currentMana}，需要至少: 10`);
      return false // 最低魔法消耗
    }
    
    // 选择一个可用的技能
    const availableSkills = this.skills.filter(skill => {
      const distance = this.getDistanceTo(target)
      const inRange = distance <= skill.range
      const hasMana = this.currentMana >= skill.manaCost
      console.log(`${this.type} 技能检查 - ${skill.name}: 距离 ${distance.toFixed(2)} <= ${skill.range} (${inRange}), 魔法 ${this.currentMana} >= ${skill.manaCost} (${hasMana})`);
      return inRange && hasMana
    })
    
    if (availableSkills.length === 0) {
      console.log(`${this.type} 没有可用的技能`);
      return false
    }
    
    const skill = availableSkills[Math.floor(Math.random() * availableSkills.length)]
    console.log(`${this.type} 选择了技能: ${skill.name}，伤害: ${skill.damage}`);
    
    // 消耗魔法
    this.currentMana -= skill.manaCost
    console.log(`${this.type} 消耗 ${skill.manaCost} 魔法，剩余: ${this.currentMana}`);
    
    // 计算伤害
    let damage = skill.damage
    
    // 检查暴击
    if (Math.random() * 100 < this.critRate) {
      damage *= this.critDamageRate / 100
      console.log(`${this.type} 暴击! 伤害增加到: ${damage.toFixed(2)}`);
    }
    
    // 应用伤害
    const actualDamage = target.takeDamage(damage)
    console.log(`${this.type} 对目标造成 ${actualDamage} 点伤害`);
    
    // 应用技能特殊效果
    if (skill.effect) {
      console.log(`${this.type} 的 ${skill.name} 附带特殊效果: ${skill.effect}`);
      this.applySkillEffect(target, skill, currentTime)
    }
    
    // 更新技能使用时间
    this.lastSkillTime = currentTime
    
    // 触发技能效果显示（如果有全局函数可用）
    if (window.gameStore && typeof window.gameStore.showMonsterSkillEffect === 'function') {
      console.log(`${this.type} 调用 gameStore 显示技能效果`);
      window.gameStore.showMonsterSkillEffect(this, skill, target, actualDamage)
    } else {
      console.log(`${this.type} 无法访问 gameStore，尝试全局函数`);
      // 如果没有全局函数，则尝试直接添加技能效果
      if (window.addSkillEffect) {
        window.addSkillEffect({
          id: `monster_skill_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: skill.name,
          x: target.x || target.position?.x || 0,
          y: target.y || target.position?.y || 0,
          sourceX: this.x,
          sourceY: this.y,
          type: skill.type,
          damage: actualDamage,
          timestamp: currentTime
        })
      }
    }
    
    // 播放技能音效
    if (window.playSound) {
      // 根据技能类型播放不同音效
      if (skill.name === '雷电术' || skill.name === '闪电链') {
        window.playSound('lightning')
      } else if (skill.name === '火球术') {
        window.playSound('fireball')
      } else if (skill.name === '冰球术') {
        window.playSound('iceball')
      } else {
        window.playSound('skill')
      }
    }
    
    console.log(`${this.type} 成功使用了 ${skill.name}，造成了 ${actualDamage} 点伤害`)
    
    return actualDamage
  }
  
  // 应用技能特殊效果
  applySkillEffect(target, skill, currentTime) {
    // 检查是否触发特殊效果
    if (Math.random() < skill.effectChance) {
      switch (skill.effect) {
        case 'freeze':
          // 冰冻效果 - 减缓目标移动速度
          if (target.applyFreeze) {
            target.applyFreeze(skill.effectDuration)
          } else {
            // 如果目标不支持冰冻效果，记录在目标上
            target.frozenUntil = currentTime + skill.effectDuration
          }
          console.log(`${this.type} 的冰球术对 ${target.type || '玩家'} 造成了冰冻效果`)
          break
        case 'stun':
          // 麻痹效果 - 暂时无法行动
          if (target.applyStun) {
            target.applyStun(skill.effectDuration)
          } else {
            // 如果目标不支持麻痹效果，记录在目标上
            target.stunnedUntil = currentTime + skill.effectDuration
          }
          console.log(`${this.type} 的雷电术对 ${target.type || '玩家'} 造成了麻痹效果`)
          break
        case 'poison':
          // 中毒效果 - 持续伤害
          if (target.applyPoison) {
            target.applyPoison(skill.effectDuration, skill.effectDamage, this)
          } else {
            // 如果目标不支持中毒效果，创建一个中毒效果记录
            if (!target.poisonEffects) {
              target.poisonEffects = []
            }
            target.poisonEffects.push({
              duration: skill.effectDuration,
              damagePerSecond: skill.effectDamage,
              startTime: currentTime,
              source: this
            })
          }
          console.log(`${this.type} 的毒箭对 ${target.type || '玩家'} 造成了中毒效果`)
          break
        case 'knockback':
          // 击退效果 - 将目标推开
          if (target.applyKnockback) {
            target.applyKnockback(this.x, this.y, 50) // 推开50像素
          }
          console.log(`${this.type} 的风箭对 ${target.type || '玩家'} 造成了击退效果`)
          break
        default:
          console.log(`${this.type} 的技能 ${skill.name} 产生了未知效果`)
      }
    }
  }
  
  // 更新AI
  updateAI(player, currentTime, allMonsters, obstacles = [], pets = []) {
    // 处理目标身上的持续效果（如中毒）
    this.handleTargetEffects(player, currentTime);
    if (pets && Array.isArray(pets)) {
      for (const pet of pets) {
        if (pet && !pet.isDead?.()) {
          this.handleTargetEffects(pet, currentTime);
        }
      }
    }
    
    // 初始化仇恨系统
    if (!this.hatredSystem) {
      this.hatredSystem = {
        playerHate: 0,
        petHates: new Map(), // 存储对每个宠物的仇恨值
        lastHateReset: currentTime
      }
    }
    
    // 检查是否需要重置仇恨（如果玩家死亡）
    if (player.isDead()) {
      this.hatredSystem.playerHate = 0
      this.hatredSystem.petHates.clear()
    }
    
    // 更新与玩家的距离
    const playerDistance = this.getDistanceTo(player)
    
    // 检测附近的宠物并更新仇恨
    if (pets && Array.isArray(pets)) {
      for (const pet of pets) {
        if (!pet || pet.isDead?.()) continue
        
        const petDistance = this.getDistanceTo(pet)
        
        // 如果宠物在检测范围内，增加对它的仇恨
        if (petDistance <= this.detectionRange) {
          // 检查宠物是否最近攻击了这个怪物
          if (pet.lastAttackOnMonster && pet.lastAttackOnMonster.monsterId === this.id && 
              currentTime - pet.lastAttackOnMonster.time < 30000) { // 30秒内有效
            const hateIncrease = pet.lastAttackOnMonster.damage || 10
            const currentHate = this.hatredSystem.petHates.get(pet.id) || 0
            this.hatredSystem.petHates.set(pet.id, currentHate + hateIncrease)
          }
        }
      }
    }
    
    // 确定当前目标（根据仇恨系统）
    let currentTarget = player
    let currentTargetDistance = playerDistance
    let isTargetAPet = false
    
    // 检查是否有宠物的仇恨值高于玩家
    let highestPetHate = this.hatredSystem.playerHate
    let highestHatePet = null
    
    if (pets && Array.isArray(pets)) {
      for (const pet of pets) {
        if (!pet || pet.isDead?.()) continue
        
        const petHate = this.hatredSystem.petHates.get(pet.id) || 0
        const petDistance = this.getDistanceTo(pet)
        
        if (petHate > highestPetHate && petDistance <= this.detectionRange) {
          highestPetHate = petHate
          highestHatePet = pet
        }
      }
    }
    
    // 如果某个宠物的仇恨值更高，切换目标
    if (highestHatePet && highestPetHate > this.hatredSystem.playerHate) {
      currentTarget = highestHatePet
      currentTargetDistance = this.getDistanceTo(highestHatePet)
      isTargetAPet = true
    }
    
    // 如果玩家或宠物在检测范围内，进入战斗状态
    if (this.isInCombat || 
        (playerDistance <= this.detectionRange && !player.isDead()) ||
        (pets && pets.some(pet => pet && !pet.isDead?.() && this.getDistanceTo(pet) <= this.detectionRange))) {
      
      // 进入战斗状态
      this.isInCombat = true
      this.target = currentTarget
      
      // 根据怪物类型决定行为策略
      if (this.isMagicType()) {
        // 法术型怪物：优先保持施法距离，使用技能
        if (currentTargetDistance > this.castRange * 0.8) {
          // 如果太远，向目标靠近，但不超过施法距离
          const targetX = currentTarget.x
          const targetY = currentTarget.y
          this.moveToward(targetX, targetY, player, allMonsters, obstacles)
        } else if (currentTargetDistance < this.castRange * 0.5) {
          // 如果太近，后退到合适距离
          const angleToTarget = Math.atan2(this.y - currentTarget.y, this.x - currentTarget.x)
          const optimalDistance = this.castRange * 0.7 // 保持在施法范围的70%
          const targetX = currentTarget.x + Math.cos(angleToTarget) * optimalDistance
          const targetY = currentTarget.y + Math.sin(angleToTarget) * optimalDistance
          this.moveToward(targetX, targetY, player, allMonsters, obstacles)
        }
      } else {
        // 近战型怪物：靠近目标进行攻击
        if (currentTargetDistance > this.attackRange) {
          // 直接向当前目标移动
          this.moveToward(currentTarget.x, currentTarget.y, player, allMonsters, obstacles)
        } else {
          // 如果太近，稍微后退保持距离
          if (currentTargetDistance < this.attackRange * 0.5) {
            const angleToTarget = Math.atan2(this.y - currentTarget.y, this.x - currentTarget.x)
            const retreatDistance = this.attackRange * 0.8
            const targetX = currentTarget.x + Math.cos(angleToTarget) * retreatDistance
            const targetY = currentTarget.y + Math.sin(angleToTarget) * retreatDistance
            this.moveToward(targetX, targetY, player, allMonsters, obstacles)
          }
        }
      }
      
      // 决定使用技能还是普通攻击
      let usedSkill = false;
      
      // 输出调试信息
      if (this.skills && this.skills.length > 0) {
        console.log(`${this.type}(${this.id}) 拥有 ${this.skills.length} 个技能，距离: ${currentTargetDistance.toFixed(2)}, castRange: ${this.castRange}, 技能冷却: ${(currentTime - this.lastSkillTime)}, 冷却时间: ${this.skillCooldown}`);
      }
      
      // 如果满足技能使用条件，根据怪物类型决定是否使用技能
      if (this.skills.length > 0 && 
          currentTargetDistance <= this.castRange && 
          currentTime - this.lastSkillTime >= this.skillCooldown) {
        // 法术型怪物有更高的技能使用概率
        const skillUseChance = this.isMagicType() ? 0.6 : 0.2; // 法术型怪物60%概率使用技能，近战型20%
        console.log(`${this.type} 在技能范围内，法术型: ${this.isMagicType()}，技能使用概率: ${skillUseChance}`);
        
        if (Math.random() < skillUseChance) {
          console.log(`${this.type} 决定使用技能`);
          const skillDamage = this.useSkill(currentTarget, currentTime)
          if (skillDamage > 0) {
            console.log(`${this.type} 成功使用技能，造成伤害: ${skillDamage}`);
            usedSkill = true;
            // 技能成功使用，更新仇恨
            if (isTargetAPet) {
              this.hatredSystem.playerHate += 8 // 技能攻击宠物，增加对玩家的仇恨
            } else {
              // 如果技能攻击的是玩家，增加对宠物的仇恨
              if (pets && Array.isArray(pets)) {
                for (const pet of pets) {
                  if (pet && !pet.isDead?.()) {
                    const currentHate = this.hatredSystem.petHates.get(pet.id) || 0
                    this.hatredSystem.petHates.set(pet.id, currentHate + 15)
                  }
                }
              }
            }
          } else {
            console.log(`${this.type} 技能使用失败或没有造成伤害`);
          }
        } else {
          console.log(`${this.type} 随机判定失败，未使用技能`);
        }
      } else {
        if (this.skills.length > 0) {
          console.log(`${this.type} 不满足技能使用条件 - 技能数:${this.skills.length}, 距离:${currentTargetDistance.toFixed(2)}>${this.castRange}, 冷却:${(currentTime - this.lastSkillTime)<this.skillCooldown}`);
        }
      }
      
      // 如果没有使用技能且在攻击范围内，则进行普通攻击
      if (!usedSkill && currentTargetDistance <= this.attackRange && 
          currentTime - this.lastAttackTime >= this.attackCooldown) {
        this.attack(currentTarget)
        
        // 如果攻击的是宠物，增加对玩家的间接仇恨（因为宠物代表玩家）
        if (isTargetAPet) {
          this.hatredSystem.playerHate += 5 // 攻击宠物间接增加对玩家的仇恨
        } else {
          // 如果攻击的是玩家，增加对宠物的仇恨（保护宠物）
          if (pets && Array.isArray(pets)) {
            for (const pet of pets) {
              if (pet && !pet.isDead?.()) {
                const currentHate = this.hatredSystem.petHates.get(pet.id) || 0
                this.hatredSystem.petHates.set(pet.id, currentHate + 10)
              }
            }
          }
        }
        
        this.lastAttackTime = currentTime
      }
    } else {
      // 脱离战斗，进入自由活动状态
      this.isInCombat = false
      this.target = null
      
      // 在非战斗状态下，让怪物在小范围内自由移动
      // 随机决定是否返回原始位置或在附近随机移动
      if (!this.freeRoamTarget || Math.random() < 0.02) { // 每秒约2%的概率改变目标位置
        // 设置一个新的自由漫游目标点，围绕原始位置小范围移动
        const roamDistance = 50 + Math.random() * 100; // 50-150像素的范围
        const angle = Math.random() * Math.PI * 2; // 随机角度
        this.freeRoamTarget = {
          x: this.originalX + Math.cos(angle) * roamDistance,
          y: this.originalY + Math.sin(angle) * roamDistance
        };
      }
      
      // 向自由漫游目标点移动
      this.moveToward(this.freeRoamTarget.x, this.freeRoamTarget.y, player, allMonsters, obstacles)
      
      // 每隔一段时间重置仇恨值
      if (currentTime - this.hatredSystem.lastHateReset > 60000) { // 60秒重置
        this.hatredSystem.playerHate = 0
        this.hatredSystem.petHates.clear()
        this.hatredSystem.lastHateReset = currentTime
      }
    }
    
    // 怪物之间的对话功能
    this.talkToNearbyMonsters(allMonsters, currentTime);
  }
  
  // 处理目标的持续效果（如中毒）
  handleTargetEffects(target, currentTime) {
    if (!target || target.isDead?.()) return;
    
    // 处理中毒效果
    if (target.poisonEffects && Array.isArray(target.poisonEffects)) {
      // 过滤掉已经过期的中毒效果
      target.poisonEffects = target.poisonEffects.filter(poisonEffect => {
        const elapsed = currentTime - poisonEffect.startTime;
        const isExpired = elapsed >= poisonEffect.duration;
        
        if (!isExpired) {
          // 每隔1秒造成一次伤害
          const damageInterval = 1000; // 1秒
          const lastDamageTime = target.lastPoisonDamageTime || poisonEffect.startTime;
          const timeSinceLastDamage = currentTime - lastDamageTime;
          
          if (timeSinceLastDamage >= damageInterval) {
            const damagePerTick = poisonEffect.damagePerSecond / (damageInterval / 1000);
            const actualDamage = target.takeDamage(damagePerTick);
            
            console.log(`${this.type} 的中毒效果对 ${target.type || '目标'} 造成了 ${actualDamage} 点持续伤害`);
            
            // 更新上次伤害时间
            target.lastPoisonDamageTime = currentTime;
            
            // 如果目标是玩家，可以添加一些视觉反馈
            if (target === window.gamePlayer) {
              // 在实际游戏中，这里可能会添加一些视觉效果
            }
          }
        }
        
        return !isExpired; // 返回false表示该效果已过期，会被过滤掉
      });
    }
  }
  
  // 被攻击时进入战斗状态
  onAttacked() {
    this.isInCombat = true
    this.combatStartTime = Date.now()
  }
  
  // 更新移动（每帧调用）
  updateMovement(deltaTime) {
    // Monster movement is handled in updateAI
  }
  
  // 移动向目标
  moveToward(targetX, targetY, player, allMonsters, obstacles = []) {
    const dx = targetX - this.x
    const dy = targetY - this.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    
    // 根据战斗状态调整移动速度
    // 非战斗状态下移动更慢，战斗状态下保持正常速度
    const currentSpeed = this.isInCombat ? this.baseSpeed : this.baseSpeed * 0.6; // 非战斗时移动速度减慢
    
    if (distance > 5) {
      const moveX = (dx / distance) * currentSpeed
      const moveY = (dy / distance) * currentSpeed
      
      const newX = this.x + moveX
      const newY = this.y + moveY
      
      // 添加边界限制，允许怪物在整个游戏区域内移动
      const boundedNewY = Math.max(50, Math.min(window.innerHeight - 50, newY)); // 限制y坐标在50到屏幕底部-50像素之间
      
      if (!this.checkCollision(newX, boundedNewY, player, allMonsters, obstacles)) {
        this.x = newX
        this.y = boundedNewY
      } else {
        // 如果边界内的移动有碰撞，则尝试侧向移动
        const angle = Math.atan2(dy, dx)
        const perpAngle = angle + Math.PI / 2
        
        const altX = this.x + Math.cos(perpAngle) * currentSpeed
        const altY = this.y + Math.sin(perpAngle) * currentSpeed
        const boundedAltY = Math.max(50, Math.min(window.innerHeight - 50, altY));
        
        if (!this.checkCollision(altX, boundedAltY, player, allMonsters, obstacles)) {
          this.x = altX
          this.y = boundedAltY
        } else {
          const negAltX = this.x + Math.cos(perpAngle + Math.PI) * currentSpeed
          const negAltY = this.y + Math.sin(perpAngle + Math.PI) * currentSpeed
          const boundedNegAltY = Math.max(50, Math.min(window.innerHeight - 50, negAltY));
          
          if (!this.checkCollision(negAltX, boundedNegAltY, player, allMonsters, obstacles)) {
            this.x = negAltX
            this.y = boundedNegAltY
          }
        }
      }
    }
  }
  
  // 检查碰撞
  checkCollision(x, y, player, allMonsters, obstacles = []) {
    const collisionRadius = 20
    
    if (player && !player.isDead()) {
      const dx = player.x - x
      const dy = player.y - y
      const distance = Math.sqrt(dx * dx + dy * dy)
      if (distance < collisionRadius * 2) {
        return true
      }
    }
    
    // 只有在战斗状态下才检测与其他怪物的碰撞
    // 在非战斗状态下，允许怪物自由移动而不互相阻挡
    if (this.isInCombat && allMonsters) {
      for (const monster of allMonsters) {
        if (monster.id !== this.id && !monster.isDead()) {
          const dx = monster.x - x
          const dy = monster.y - y
          const distance = Math.sqrt(dx * dx + dy * dy)
          if (distance < collisionRadius * 2) {
            return true
          }
        }
      }
    }
    
    // 检查与障碍物的碰撞
    if (obstacles) {
      for (const obstacle of obstacles) {
        const obstacleCenterX = obstacle.x + obstacle.width / 2
        const obstacleCenterY = obstacle.y + obstacle.height / 2
        const dx = obstacleCenterX - x
        const dy = obstacleCenterY - y
        const distance = Math.sqrt(dx * dx + dy * dy)
        const minDistance = collisionRadius + Math.max(obstacle.width, obstacle.height) / 2
        if (distance < minDistance) {
          return true
        }
      }
    }
    
    return false
  }
  
  // 计算到目标的距离
  getDistanceTo(target) {
    const dx = target.x - this.x
    const dy = target.y - this.y
    return Math.sqrt(dx * dx + dy * dy)
  }
  
  // 播放攻击音效
  playAttackSound() {
    // 根据怪物类型播放不同的音效
    const monsterSoundMap = {
      '绿色史莱姆': ['squish1', 'squish2'],
      '蓝色史莱姆': ['squish1', 'squish2'],
      '红色史莱姆': ['squish1', 'squish2'],
      '骷髅战士': ['clatter1', 'clatter2', 'clatter3'],
      '僵尸': ['groan1', 'groan2', 'groan3'],
      '野狼': ['growl1', 'growl2', 'howl1'],
      '吸血蝙蝠': ['squeak1', 'squeak2', 'flap1'],
      '哥布林': ['grunt1', 'grunt2', 'yell1'],
      '蜘蛛': ['scuttle1', 'hiss1', 'spit1'],
      '恶魔': ['roar1', 'scream1', 'growl2'],
      '鳄鱼': ['snarl1', 'snap1', 'roar2'],
      '蛇': ['hiss1', 'slither1'],
      '山鬼': ['grunt2', 'roar1', 'yell1'],
      '吸血鬼': ['hiss2', 'scream1', 'growl2'],
      '牛头人': ['grunt1', 'roar1', 'stomp1'],
      '兽人': ['grunt2', 'yell1', 'roar2'],
      '幽灵': ['wail1', 'moan1', 'whisper1'],
      '巫妖': ['chant1', 'cackle1', 'scream2'],
      '石像鬼': ['screech1', 'flap1', 'clatter2'],
      '地狱犬': ['growl1', 'howl1', 'bark1']
    }
    
    const defaultSounds = ['attack1', 'attack2', 'attack3']
    const sounds = monsterSoundMap[this.type] || defaultSounds
    const randomSound = sounds[Math.floor(Math.random() * sounds.length)]
    
    // 实际项目中，这里应该使用Howler.js或其他音频库来播放音效
    console.log(`播放怪物攻击音效 (${this.type}): ${randomSound}`)
  }
  
  // 攻击目标
  attack(target) {
    const damage = this.strength * 2
    
    // 检查暴击
    let finalDamage = damage
    if (Math.random() * 100 < this.critRate) {
      finalDamage = damage * (this.critDamageRate / 100)
    }
    
    // 检查格挡
    const targetBlockRate = target.blockRate || target.attributes?.blockRate || 0
    if (Math.random() * 100 < targetBlockRate) {
      finalDamage = 0
    }
    
    const actualDamage = target.takeDamage(finalDamage)
    
    // 播放攻击音效
    this.playAttackSound()
    
    return actualDamage
  }
  
  // 与附近的怪物交谈
  talkToNearbyMonsters(allMonsters, currentTime) {
    // 避免过于频繁的对话
    if (!this.lastTalkTime) {
      this.lastTalkTime = 0;
    }
    
    // 每隔10-30秒随机进行一次对话
    if (currentTime - this.lastTalkTime > (10000 + Math.random() * 20000)) {
      // 寻找附近的怪物（距离小于150像素）
      const nearbyMonsters = allMonsters.filter(monster => {
        return monster.id !== this.id && 
               !monster.isDead() && 
               this.getDistanceTo(monster) < 150;
      });
      
      if (nearbyMonsters.length > 0) {
        // 随机选择一个附近的怪物进行对话
        const targetMonster = nearbyMonsters[Math.floor(Math.random() * nearbyMonsters.length)];
        
        // 随机选择一句话
        const dialogues = [
          `嘿，${targetMonster.type}！`,
          `今天天气不错，${targetMonster.type}！`,
          `看见玩家了吗？${targetMonster.type}？`,
          `小心点，${targetMonster.type}，那边有危险！`,
          `我们一起去打那个玩家吧！${targetMonster.type}！`,
          `食物在哪里，${targetMonster.type}？`,
          `我喜欢这个地方，${targetMonster.type}！`,
          `你感觉到了吗？有什么不对劲，${targetMonster.type}！`,
          `让我们守卫这片领地，${targetMonster.type}！`,
          `祝你好运，${targetMonster.type}！`
        ];
        
        const dialogue = dialogues[Math.floor(Math.random() * dialogues.length)];
        
        // 记录对话时间
        this.lastTalkTime = currentTime;
        
        // 触发对话事件（在GameView中处理显示对话框）
        if (window.showMonsterDialogue && typeof window.showMonsterDialogue === 'function') {
          // 为了显示对话，我们使用说话者的信息
          window.showMonsterDialogue(this, dialogue);
        }
        
        console.log(`${this.type} 对 ${targetMonster.type} 说: "${dialogue}"`);
      }
    }
  }
  
  // 受到伤害
  takeDamage(damage) {
    const actualDamage = Math.max(0, damage - this.armor)
    this.currentHealth = Math.max(0, this.currentHealth - actualDamage)
    return actualDamage
  }
  
  // 检查是否死亡
  isDead() {
    return this.currentHealth <= 0
  }
}