import { defineStore } from 'pinia'
import { Character } from '@/game/entities/Character'
import { Monster } from '@/game/entities/Monster'
import { Item } from '@/game/entities/Item'
import { SpellSkill, MeleeSkill, RangedSkill, SupportSkill } from '@/game/entities/Skill'
import { Prop, PROP_TYPES } from '@/game/entities/Prop'
import { CombatSystem } from '@/game/systems/CombatSystem'
import { InventorySystem } from '@/game/systems/InventorySystem'
import { SkillSystem } from '@/game/systems/SkillSystem'
import { SoundSystem } from '@/game/systems/SoundSystem'
import { BoundarySystem } from '@/game/systems/BoundarySystem'
import { GAME_CONSTANTS, ITEM_RARITY } from '@/constants/gameConstants'

export const useGameStore = defineStore('game', {
  state: () => ({
    player: null,
    monsters: [],
    items: [],
    props: [],
    projectiles: [], // 投射物数组
    playerSkills: [], // 玩家的技能石列表
    currentScene: null,
    scenes: [],
    combat: null,
    inventory: null,
    skills: null,
    damageNumbers: [],
    gameTime: 0,
    isInitialized: false,
    isGameRunning: false,
    isPaused: false,
    showInventory: false,
    isInventoryCollapsed: false,
    inventoryPosition: { x: 600, y: 100 },
    equipmentPosition: { x: 600, y: 50 },
    currentSceneId: 1,
    mouseX: 0,
    mouseY: 0
  }),

  getters: {
    getNearestMonster: (state) => {
      if (!state.player || state.monsters.length === 0) return null
      
      let nearestMonster = null
      let minDistance = Infinity
      
      state.monsters.forEach(monster => {
        if (!monster.isDead()) {
          const distance = Math.sqrt(
            Math.pow(monster.x - state.player.x, 2) + 
            Math.pow(monster.y - state.player.y, 2)
          )
          if (distance < minDistance) {
            minDistance = distance
            nearestMonster = monster
          }
        }
      })
      
      return nearestMonster
    },
    
    totalHealth: (state) => {
      if (!state.player) return 0
      let health = state.player.maxHealth
      
      // 应用装备词条
      Object.values(state.player.equipment).forEach(item => {
        if (item && item.properties) {
          item.properties.forEach(prop => {
            if (prop.name === '增加血量') {
              health += prop.value
            } else if (prop.name === '属性增加比率') {
              health += state.player.maxHealth * (prop.value / 100)
            }
          })
        }
      })
      
      return Math.floor(health)
    },
    
    totalMana: (state) => {
      if (!state.player) return 0
      let mana = state.player.maxMana
      
      // 应用装备词条
      Object.values(state.player.equipment).forEach(item => {
        if (item && item.properties) {
          item.properties.forEach(prop => {
            if (prop.name === '增加魔法值') {
              mana += prop.value
            } else if (prop.name === '属性增加比率') {
              mana += state.player.maxMana * (prop.value / 100)
            }
          })
        }
      })
      
      return Math.floor(mana)
    },
    
    playerEquipment: (state) => {
      return state.player?.equipment || {}
    },
    
    playerInventory: (state) => {
      return state.inventory?.items.filter(item => item !== null) || []
    },
    
    skillBarSlots: (state) => {
      return state.skills?.skillSlots || new Array(10).fill(null)
    },
    
    currentScene: (state) => {
      return state.scenes.find(s => s.id === state.currentSceneId) || state.scenes[0]
    }
  },

  actions: {
    // 初始化游戏世界
    initializeGameWorld() {
      this.combat = new CombatSystem()
      this.inventory = new InventorySystem()
      this.skills = new SkillSystem()
      this.sound = new SoundSystem()
      this.boundary = new BoundarySystem()
      
      // 初始化音效系统
      this.sound.initialize()
      this.sound.playBackgroundMusic()
      
      // 创建场景
      this.createScenes()
      this.currentSceneId = 0
      this.currentScene = this.scenes[0]
      
      this.isInitialized = true
    },

      // 创建角色
      createCharacter(characterClass) {
        this.player = new Character(characterClass)
        this.player.x = 400
        this.player.y = 300
        
        // 添加初始技能到物品栏
        this.addStartingSkillStones()
        
        // 添加初始装备
        this.addStarterEquipment()
      },
    
    // 生成初始技能石
    generateStartingSkillStones() {
      const basicSkillNames = ['重击', '火球术', '风箭']
      
      basicSkillNames.forEach(skillName => {
        const skillType = this.getSkillType(skillName)
        const isActive = !skillType.includes('辅助') && !skillType.includes('光环')
        
        const skillStone = {
          id: `skillstone_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: skillName,
          type: skillType,
          level: 1,
          maxLevel: 10,
          icon: this.getSkillIcon(skillName),
          isActive: isActive,
          manaCost: 10,
          cooldown: 2000,
          damage: 20,
          lastUsedTime: 0
        }
        
        this.playerSkills.push(skillStone)
        
        // 添加到技能栏
        if (isActive) {
          const emptySlot = this.skillBarSlots.findIndex(slot => slot === null)
          if (emptySlot > -1) {
            this.skillBarSlots[emptySlot] = skillStone
          }
        }
      })
    },

    // 添加初始技能
    addStarterSkills(characterClass) {
      if (!this.skills) {
        console.error('Skills system not initialized')
        return
      }
      
      const starterSkills = {
        '战士': [
          new MeleeSkill('重击', '强力物理攻击', 10, 2000, 50),
          new MeleeSkill('狂击', '连续攻击', 15, 3000, 30)
        ],
        '法师': [
          new SpellSkill('火球术', '发射火球攻击敌人', 20, 1000, 60, 'fire'),
          new SpellSkill('冰球术', '发射冰球攻击敌人', 18, 1000, 55, 'ice'),
          new SpellSkill('雷电术', '发射雷电攻击敌人', 22, 1000, 65, 'lightning')
        ],
        '盗贼': [
          new RangedSkill('风箭', '快速发射风箭', 12, 1200, 40),
          new RangedSkill('毒箭', '发射带毒的箭', 15, 2000, 35)
        ],
        '萨满': [
          new SpellSkill('闪电链', '连锁闪电攻击', 25, 2500, 70, 'lightning'),
          new SupportSkill('元素祝福', '增强属性', 30, 5000, 'increase_attributes')
        ],
        '德鲁伊': [
          new SpellSkill('月火术', '月亮能量攻击', 22, 1800, 65, 'arcane'),
          new SupportSkill('自然恢复', '恢复生命', 25, 3000, 'heal')
        ],
        '亡灵法师': [
          new SpellSkill('火墙术', '火焰持续伤害', 25, 2500, 70, 'fire'),
          new SpellSkill('傀儡术', '召唤傀儡战斗', 35, 5000, 30, 'summon')
        ],
        '骑士': [
          new MeleeSkill('圣光斩', '神圣攻击', 18, 2000, 55),
          new SupportSkill('神圣护盾', '增加防御', 25, 4000, 'increase_armor')
        ],
        '牧师': [
          new SpellSkill('冰球术', '冰系攻击', 20, 1000, 60, 'ice'),
          new SpellSkill('冰墙术', '冰系防御', 30, 2500, 80, 'ice')
        ]
      }

      const skills = starterSkills[characterClass] || []
      skills.forEach((skill, index) => {
        if (index < this.skills.skillSlots.length) {
          this.skills.addSkillToSlot(skill, index)
        }
      })
    },

    // 添加初始装备
    addStarterEquipment() {
      if (!this.player) {
        console.error('Player not initialized')
        return
      }
      
      const starterWeapon = new Item('新手武器', 'weapon', ITEM_RARITY.NORMAL, 1)
      const starterArmor = new Item('布甲', 'armor', ITEM_RARITY.NORMAL, 1)
      
      this.player.equipItem(starterWeapon, 'weapon1')
      this.player.equipItem(starterArmor, 'chest')
    },

    // 创建场景
    createScenes() {
      const sceneNames = [
        '新手村', '幽暗森林', '古老神庙', '荒芜沙漠', '冰封雪原',
        '火山熔岩', '沼泽湿地', '天空之城', '深渊地牢', '龙之巢穴',
        '迷雾沼泽', '暗影峡谷', '诅咒之地', '遗忘废墟', '烈焰深渊',
        '寒冰圣殿', '雷暴平原', '翡翠森林', '黑曜石洞', '水晶矿坑',
        '远古遗迹', '幽灵船', '熔岩之心', '极地冰原', '堕落神殿',
        '圣光之地', '暗影堡垒', '龙骨荒野', '神秘花园', '虚空之门',
        '星辰之塔', '时光回廊', '梦境迷宫', '混沌领域', '元素神殿',
        '黑暗深渊', '光明祭坛', '风暴海湾', '寂静山谷', '雷霆之巅',
        '生命之泉', '死亡之谷', '光辉之城', '永夜森林', '双月湖畔',
        '烈日火山', '冰霜城堡', '暗夜森林', '黎明神殿', '黄昏废墟',
        '龙息山脉', '鹰巢峭壁', '狼嚎荒原', '蛇王深渊', '狮心草原',
        '翡翠梦境', '红莲地狱', '碧水洞天', '金甲堡垒', '紫霞仙岛',
        '青木森林', '白骨荒冢', '黑水玄潭', '赤焰魔窟', '黄沙大漠',
        '青云山脉', '紫雾沼泽', '金玉满堂', '银装素裹', '铜墙铁壁',
        '铁甲城', '铜雀台', '金銮殿', '银安城', '玄武门',
        '朱雀塔', '青龙殿', '白虎堂', '麒麟阁', '凤凰台',
        '龙凤呈祥', '麒麟献瑞', '凤凰涅槃', '龙腾虎跃', '凤舞九天',
        '龙飞凤舞', '麒麟瑞兽', '凤凰神鸟', '龙凤呈祥', '麒麟献瑞',
        '凤凰涅槃', '龙腾虎跃', '凤舞九天', '龙飞凤舞', '麒麟瑞兽'
      ]
      
      for (let i = 0; i < 100; i++) {
        const scene = {
          id: i,
          name: sceneNames[i],
          background: `https://picsum.photos/seed/scene${i}/800/600`,
          width: 800,
          height: 600,
          portals: []
        }
        
        // 添加传送点
        if (i > 0) {
          scene.portals.push({
            id: `portal-${i}-prev`,
            x: 50,
            y: 300,
            targetSceneId: i - 1,
            targetSceneName: sceneNames[i - 1]
          })
        }
        
        if (i < 99) {
          scene.portals.push({
            id: `portal-${i}-next`,
            x: 750,
            y: 300,
            targetSceneId: i + 1,
            targetSceneName: sceneNames[i + 1]
          })
        }
        
        this.scenes.push(scene)
      }
    },

    // 生成怪物
    spawnMonsters() {
      if (!this.currentScene) return
      
      const monsterTypes = ['哥布林', '狼', '兽人', '骷髅兵', '蜘蛛', '蝙蝠', '史莱姆', '恶魔']
      const monsterCount = GAME_CONSTANTS.MONSTERS_PER_SCENE
      
      this.monsters = []
      
      for (let i = 0; i < monsterCount; i++) {
        const type = monsterTypes[Math.floor(Math.random() * monsterTypes.length)]
        const level = Math.floor(Math.random() * 5) + 1
        const monster = new Monster(type, level)
        monster.id = `monster_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        
        // 随机位置，但避开玩家出生点
        monster.x = Math.random() * 700 + 50
        monster.y = Math.random() * 500 + 50
        
        // 确保不在玩家附近生成
        if (Math.abs(monster.x - 400) < 100 && Math.abs(monster.y - 300) < 100) {
          monster.x += 200
          monster.y += 200
        }
        
        this.monsters.push(monster)
      }
      
      // 添加BOSS
      const bossType = monsterTypes[Math.floor(Math.random() * monsterTypes.length)] + '王'
      const boss = new Monster(bossType, 10)
      boss.isBoss = true
      boss.id = `boss_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      boss.x = 700
      boss.y = 100
      this.monsters.push(boss)
    },

    // 移动玩家
    movePlayer(x, y) {
      if (!this.player || this.player.isDead()) return
      
      this.player.setTarget(x, y)
    },

    // 切换场景
    changeScene(sceneId) {
      const newScene = this.scenes.find(scene => scene.id === sceneId)
      if (newScene) {
        this.currentSceneId = sceneId
        this.spawnMonsters()
      }
    },
    
    // 生成怪物
    showDamage(x, y, damage, isCrit = false, isMiss = false) {
      const damageNumber = {
        id: Date.now() + Math.random(),
        x: x,
        y: y,
        value: isMiss ? 'Miss' : Math.floor(damage),
        isCrit,
        isMiss
      }
      
      this.damageNumbers.push(damageNumber)
      
      // 1秒后移除伤害数字
      setTimeout(() => {
        const index = this.damageNumbers.findIndex(d => d.id === damageNumber.id)
        if (index > -1) {
          this.damageNumbers.splice(index, 1)
        }
      }, 1000)
    },

    // 更新游戏状态
    updateGame() {
      if (!this.isInitialized || !this.player) return
      
      const currentTime = Date.now()
      this.gameTime = currentTime
      
      // 同步 x/y 和 position.x/position.y
      this.player.x = this.player.position.x
      this.player.y = this.player.position.y
      
      // 边界检测
      this.boundary.constrainEntity(this.player, 'player')
      
      // 更新怪物AI并处理死亡
      this.monsters.forEach(monster => {
        if (!monster.isDead()) {
          monster.updateAI(this.player, currentTime)
          this.boundary.constrainEntity(monster, 'monster')
        } else {
          // 怪物死亡，生成掉落
          if (!monster.lootGenerated) {
            monster.lootGenerated = true
            
            // 播放死亡音效
            this.sound.playSound('death')
            
            // 生成物品
            const loot = this.combat.generateLoot(monster)
            loot.forEach(item => {
              this.items.push({
                ...item,
                position: {
                  x: monster.x || monster.position?.x || 0,
                  y: monster.y || monster.position?.y || 0
                }
              })
            })
            
            // 生成道具
            this.generatePropDrops(
              monster.x || monster.position?.x || 0,
              monster.y || monster.position?.y || 0,
              monster.isBoss
            )
            
            // 给玩家经验
            const expGain = monster.isBoss ? 500 : 50
            this.player.experience += expGain
          }
        }
      })
      
      // 碰撞检测和重叠分离
      const allEntities = [this.player, ...this.monsters.filter(m => !m.isDead())]
      this.boundary.separateAllOverlaps(allEntities)
      
      // 更新移动
      this.updateMovement()
      
      // 碰撞检测
      this.updateCollisions()
      
      // 更新战斗系统
      this.combat.update()
      
      // 更新投射物并处理碰撞
      this.updateProjectiles()
      
      // 更新技能系统
      this.skills.updateSkills(this.player, currentTime)
      
      // 移除死亡的怪物
      this.monsters = this.monsters.filter(monster => !monster.isDead())
      
      // 检查是否需要重新生成怪物
      if (this.monsters.length < 10) {
        this.spawnMonsters()
      }
      
      // 检查玩家经验
      this.checkExperience()
    },
    
    // 更新碰撞检测
    updateCollisions() {
      if (!this.combat) return
      
      // 收集所有需要检测碰撞的实体
      const allEntities = []
      
      // 添加玩家
      if (this.player && !this.player.isDead()) {
        allEntities.push(this.player)
      }
      
      // 添加存活的怪物
      const aliveMonsters = this.monsters.filter(monster => !monster.isDead())
      allEntities.push(...aliveMonsters)
      
      // 检查所有实体间的碰撞
      this.combat.checkAllCollisions(allEntities)
    },
    
    // 更新移动
    updateMovement(deltaTime = 16.67) { // 默认60FPS
      if (this.player && !this.player.isDead()) {
        this.player.updateMovement(deltaTime)
      }
      
      this.monsters.forEach(monster => {
        if (!monster.isDead()) {
          monster.updateMovement(deltaTime)
        }
      })
    },

    // 更新投射物
    updateProjectiles() {
      if (!this.projectiles || this.projectiles.length === 0) return
      
      // 更新所有投射物
      this.projectiles.forEach(projectile => {
        if (projectile.alive && projectile.update) {
          projectile.update()
        }
      })
      
      // 处理投射物碰撞
      this.projectiles.forEach(projectile => {
        if (!projectile.alive) return
        
        const hitMonster = projectile.checkCollision ? projectile.checkCollision(this.monsters) : null
        
        if (hitMonster) {
          // 对怪物造成伤害
          this.combat.processAttack(projectile.owner, hitMonster, null)
          
          // 标记投射物为已击中
          projectile.alive = false
        }
      })
      
      // 移除已销毁的投射物
      this.projectiles = this.projectiles.filter(p => p.alive)
    },

    // 检查经验值升级
    checkExperience() {
      if (!this.player) return
      
      const expNeeded = this.player.level * 100
      if (this.player.experience >= expNeeded) {
        this.player.experience -= expNeeded
        this.player.level++
        
        // 升级奖励
        this.player.maxHealth += 20
        this.player.maxMana += 15
        this.player.currentHealth = this.player.maxHealth
        this.player.currentMana = this.player.maxMana
        this.player.strength += 2
        this.player.intelligence += 2
        this.player.agility += 2
        
        this.showDamage(400, 200, `升级到 ${this.player.level}级！`, true, false)
      }
    },

    // 生成道具掉落
    generatePropDrops(x, y, isBoss = false) {
      const propChance = isBoss ? 0.5 : 0.2
      
      if (Math.random() < propChance) {
        const propTypes = [PROP_TYPES.HP_POTION, PROP_TYPES.MP_POTION]
        const type = propTypes[Math.floor(Math.random() * propTypes.length)]
        
        const prop = new Prop(type, x, y)
        this.props.push(prop)
      }
      
      // BOSS必定掉落复活卷轴
      if (isBoss) {
        const scroll = new Prop(PROP_TYPES.RESURRECTION_SCROLL, x + 20, y)
        this.props.push(scroll)
      }
    },

    // 拾取道具
    pickupProp(propIndex) {
      if (propIndex < 0 || propIndex >= this.props.length) return false
      
      const prop = this.props[propIndex]
      
      if (!this.player) return false
      
      // 检查是否可以使用道具
      if (prop.canUseNow(this.player)) {
        const used = prop.use(this.player)
        if (used) {
          this.props.splice(propIndex, 1)
          return true
        }
      }
      
      // 如果不能立即使用，添加到背包
      const added = this.inventory.addItem({
        id: prop.id,
        name: prop.type,
        type: 'prop',
        rarity: ITEM_RARITY.NORMAL,
        icon: prop.icon,
        description: prop.description,
        level: 1,
        affixes: [],
        socketCount: 0,
        sockets: []
      })
      
      if (added) {
        this.props.splice(propIndex, 1)
        return true
      }
      
      return false
    },
  
    // 生成技能石掉落
    generateSkillStoneDrop(x, y) {
      // 随机选择一个技能
      const skillNames = [
        '火球术', '火墙术', '冰球术', '冰墙术', '雷电术', '闪电链',
        '重击', '狂击', '多重攻击',
        '风箭', '毒箭',
        '提高发射物数量', '提升连锁范围', '增强属性',
        '增加移动速度', '增加攻击范围', '增加法术范围',
        '增加攻击速度', '增加施法速度'
      ]
      
      const skillName = skillNames[Math.floor(Math.random() * skillNames.length)]
      const skillType = this.getSkillType(skillName)
      const isActive = !skillType.includes('辅助') && !skillType.includes('光环') // 主动技能判断
      
      const skillStone = {
        id: `skillstone_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: skillName,
        type: skillType,
        level: 1,
        maxLevel: 10,
        icon: this.getSkillIcon(skillName),
        position: { x, y },
        isActive: isActive, // 是否是主动技能
        manaCost: 10, // 基础魔法消耗
        cooldown: 2000, // 基础冷却时间
        damage: 20, // 基础伤害
        lastUsedTime: 0
      }
      
      this.props.push(skillStone)
    },
    
    // 获取技能类型
    getSkillType(skillName) {
      const magicSkills = ['火球术', '火墙术', '冰球术', '冰墙术', '雷电术', '闪电链']
      const meleeSkills = ['重击', '狂击', '多重攻击']
      const rangedSkills = ['风箭', '毒箭']
      
      if (magicSkills.includes(skillName)) return '法术类'
      if (meleeSkills.includes(skillName)) return '近战类'
      if (rangedSkills.includes(skillName)) return '远战类'
      return '辅助类'
    },
    
    // 获取技能图标
    getSkillIcon(skillName) {
      const icons = {
        '火球术': '🔥',
        '火墙术': '🔥',
        '冰球术': '❄️',
        '冰墙术': '🧱',
        '雷电术': '⚡',
        '闪电链': '⚡',
        '重击': '⚔️',
        '狂击': '🗡️',
        '多重攻击': '🪓',
        '风箭': '🏹',
        '毒箭': '☠️',
        '提高发射物数量': '➕',
        '提升连锁范围': '🔗',
        '增强属性': '💪',
        '增加移动速度': '👟',
        '增加攻击范围': '📏',
        '增加法术范围': '📐',
        '增加攻击速度': '⚡',
        '增加施法速度': '🪄'
      }
      return icons[skillName] || '❓'
    },

    // 保存游戏
    saveGame() {
      try {
        const saveData = {
          player: this.player,
          inventory: this.inventory?.items,
          skills: this.skills?.skillSlots,
          currentSceneId: this.currentSceneId,
          gameTime: this.gameTime
        }
        
        localStorage.setItem('rpgGameSave', JSON.stringify(saveData))
        return true
      } catch (error) {
        console.error('保存失败:', error)
        return false
      }
    },

    // 读取游戏
    loadGame() {
      try {
        const saveData = JSON.parse(localStorage.getItem('rpgGameSave'))
        if (!saveData) return false
        
        // 恢复玩家数据
        this.player = saveData.player
        
        // 恢复背包
        this.inventory = new InventorySystem()
        if (saveData.inventory) {
          this.inventory.items = saveData.inventory
        }
        
        // 恢复技能
        this.skills = new SkillSystem()
        if (saveData.skills) {
          this.skills.skillSlots = saveData.skills
        }
        
        // 恢复场景
        if (saveData.currentSceneId !== undefined) {
          this.currentSceneId = saveData.currentSceneId
        }
        
        this.gameTime = saveData.gameTime || 0
        
        return true
      } catch (error) {
        console.error('读取失败:', error)
        return false
      }
    },

    // 重置游戏
    resetGame() {
      this.player = null
      this.monsters = []
      this.currentScene = null
      this.damageNumbers = []
      this.gameTime = 0
      
      if (this.combat) this.combat.cleanup()
      if (this.inventory) this.inventory.clear()
      if (this.skills) this.skills.clearAllSkills()
      
      localStorage.removeItem('rpgGameSave')
    },

    // 装备物品
    equipItem(item, slot) {
      if (!this.player) return
      
      if (this.player.equipment[slot]) {
        this.inventory.addItem(this.player.equipment[slot])
      }
      
      this.player.equipItem(item, slot)
      this.player.recalculateStats()
    },

    // 卸下装备
    unequipItem(slot) {
      if (!this.player) return
      
      const item = this.player.equipment[slot]
      if (item) {
        this.player.unequipItem(slot)
        this.player.recalculateStats()
      }
    },

    // 使用技能
    useSkill(skillIndex, target, mouseX, mouseY) {
      if (!this.player || !this.skills) return false
      
      const skill = this.skills.getSkillInSlot(skillIndex)
      if (!skill) return false
      
      const currentTime = Date.now()
      
      // 检查技能石冷却
      if (skill.lastUsedTime && currentTime - skill.lastUsedTime < skill.cooldown) {
        console.log(`技能 ${skill.name} 还在冷却中`)
        return false
      }
      
      // 检查魔法值
      if (this.player.currentMana < skill.manaCost) {
        console.log('魔法值不足')
        return false
      }
      
      // 计算增强后的技能属性
      const enhancedSkill = skill.enhanced || skill
      
      // 消耗魔法值
      this.player.currentMana -= skill.manaCost
      
      // 设置冷却时间
      skill.lastUsedTime = currentTime
      
      // 执行技能
      let result = 0
      
      if (skill.type === '法术类' && ['火球术', '冰球术', '雷电术'].includes(skill.name)) {
        const playerX = this.player.x || this.player.position?.x || 0
        const playerY = this.player.y || this.player.position?.y || 0
        
        let targetX = mouseX
        let targetY = mouseY
        if (targetX === undefined || targetY === undefined) {
          const nearestMonster = this.getNearestMonster
          if (nearestMonster) {
            targetX = nearestMonster.x || nearestMonster.position?.x || 0
            targetY = nearestMonster.y || nearestMonster.position?.y || 0
          } else {
            targetX = playerX + 500
            targetY = playerY
          }
        }
        
        const baseAngle = Math.atan2(targetY - playerY, targetX - playerX)
        const projectileCount = enhancedSkill.projectileCount || 1
        const angleInterval = 15 * (Math.PI / 180)
        const moveSpeedBonus = this.calculateMoveSpeedBonus()
        const baseSpeed = 12
        const projectileSpeed = baseSpeed * (1 + moveSpeedBonus)
        
        for (let i = 0; i < projectileCount; i++) {
          const angleOffset = (i - (projectileCount - 1) / 2) * angleInterval
          const angle = baseAngle + angleOffset
          
          const projectile = {
            id: `projectile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            x: playerX,
            y: playerY,
            angle: angle,
            damage: enhancedSkill.damage || skill.damage,
            type: skill.name === '风箭' ? 'wind' : 'poison',
            icon: skill.icon || '⚪',
            owner: this.player,
            speed: projectileSpeed,
            radius: 5,
            alive: true,
            creationTime: Date.now(),
            lifetime: 3000,
            hitTargets: new Set(),
            
            update: function() {
              this.x += Math.cos(this.angle) * this.speed
              this.y += Math.sin(this.angle) * this.speed
              
              // 检查是否触碰屏幕边缘
              if (this.x < 0 || this.x > 800 || this.y < 0 || this.y > 600) {
                this.alive = false
                return
              }
              
              if (Date.now() - this.creationTime > this.lifetime) {
                this.alive = false
              }
            },
            
            checkCollision: function(monsters) {
              if (!this.alive || !monsters || monsters.length === 0) return null
              
              for (const monster of monsters) {
                if (monster.isDead()) continue
                if (this.hitTargets.has(monster.id)) continue
                
                const dx = monster.x - this.x
                const dy = monster.y - this.y
                const distance = Math.sqrt(dx * dx + dy * dy)
                
                const collisionRadius = this.radius + 15
                
                if (distance < collisionRadius) {
                  this.hitTargets.add(monster.id)
                  return monster
                }
              }
              
              return null
            }
          }
          
          this.projectiles.push(projectile)
        }
        
        result = projectileCount
      } else if (skill.type === '法术类' && skill.name === '闪电链') {
        const playerX = this.player.x || this.player.position?.x || 0
        const playerY = this.player.y || this.player.position?.y || 0
        
        let targetX = mouseX
        let targetY = mouseY
        if (targetX === undefined || targetY === undefined) {
          const nearestMonster = this.getNearestMonster
          if (nearestMonster) {
            targetX = nearestMonster.x || nearestMonster.position?.x || 0
            targetY = nearestMonster.y || nearestMonster.position?.y || 0
          } else {
            targetX = playerX + 500
            targetY = playerY
          }
        }
        
        const baseAngle = Math.atan2(targetY - playerY, targetX - playerX)
        const playerWidth = 40 // 玩家宽度
        const chainRange = playerWidth * 1.5
        const maxChains = 5
        
        const projectile = {
          id: `lightning_chain_${Date.now()}`,
          x: playerX,
          y: playerY,
          angle: baseAngle,
          damage: enhancedSkill.damage || skill.damage,
          type: 'lightning_chain',
          icon: '⚡',
          owner: this.player,
          speed: 12,
          radius: 5,
          alive: true,
          creationTime: Date.now(),
          lifetime: 3000,
          hitTargets: new Set(),
          chainCount: 0,
          maxChains: maxChains,
          chainRange: chainRange,
          currentTarget: null,
          lastHitTarget: null,
          
          update: function() {
            if (!this.alive) return
            
            if (!this.currentTarget) {
              this.x += Math.cos(this.angle) * this.speed
              this.y += Math.sin(this.angle) * this.speed
              
              // 检查是否触碰屏幕边缘
              if (this.x < 0 || this.x > 800 || this.y < 0 || this.y > 600) {
                this.alive = false
                return
              }
              
              if (Date.now() - this.creationTime > this.lifetime) {
                this.alive = false
              }
            } else {
              this.x = this.currentTarget.x
              this.y = this.currentTarget.y
              
              if (!this.currentTarget.isDead()) {
                this.currentTarget.takeDamage(this.damage)
              }
              
              this.lastHitTarget = this.currentTarget
              this.hitTargets.add(this.currentTarget.id)
              this.chainCount++
              this.currentTarget = null
              
              if (this.chainCount >= this.maxChains) {
                this.alive = false
              }
            }
          },
          
          checkCollision: function(monsters) {
            if (!this.alive || !monsters || monsters.length === 0) return null
            
            for (const monster of monsters) {
              if (monster.isDead()) continue
              if (this.hitTargets.has(monster.id)) continue
              
              const dx = monster.x - this.x
              const dy = monster.y - this.y
              const distance = Math.sqrt(dx * dx + dy * dy)
              
              if (this.currentTarget === null) {
                // 第一次碰撞，找到最近的怪物
                if (distance < this.radius + 15) {
                  this.currentTarget = monster
                  return monster
                }
              } else if (this.lastHitTarget) {
                // 连锁攻击，寻找距离上次被击中怪物1.5倍玩家宽度内的怪物
                const lastHitDx = monster.x - this.lastHitTarget.x
                const lastHitDy = monster.y - this.lastHitTarget.y
                const lastHitDistance = Math.sqrt(lastHitDx * lastHitDx + lastHitDy * lastHitDy)
                
                if (lastHitDistance < this.chainRange) {
                  this.currentTarget = monster
                  return monster
                }
              }
            }
            
            return null
          }
        }
        
        this.projectiles.push(projectile)
        result = 1
      } else if (skill.type === '远战类' && ['风箭', '毒箭'].includes(skill.name)) {
        const playerX = this.player.x || this.player.position?.x || 0
        const playerY = this.player.y || this.player.position?.y || 0
        
        let targetX = mouseX
        let targetY = mouseY
        if (targetX === undefined || targetY === undefined) {
          const nearestMonster = this.getNearestMonster
          if (nearestMonster) {
            targetX = nearestMonster.x || nearestMonster.position?.x || 0
            targetY = nearestMonster.y || nearestMonster.position?.y || 0
          } else {
            targetX = playerX + 500
            targetY = playerY
          }
        }
        
        const baseAngle = Math.atan2(targetY - playerY, targetX - playerX)
        const projectileCount = enhancedSkill.projectileCount || 1
        const angleInterval = 15 * (Math.PI / 180)
        const moveSpeedBonus = this.calculateMoveSpeedBonus()
        const baseSpeed = 12
        const projectileSpeed = baseSpeed * (1 + moveSpeedBonus)
        
        for (let i = 0; i < projectileCount; i++) {
          const angleOffset = (i - (projectileCount - 1) / 2) * angleInterval
          const angle = baseAngle + angleOffset
          
          const projectile = {
            id: `projectile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            x: playerX,
            y: playerY,
            angle: angle,
            damage: enhancedSkill.damage || skill.damage,
            type: skill.spellType || 'normal',
            icon: skill.icon || '⚪',
            owner: this.player,
            speed: projectileSpeed,
            radius: 5,
            alive: true,
            creationTime: Date.now(),
            lifetime: 3000,
            hitTargets: new Set(),
            
            update: function() {
              this.x += Math.cos(this.angle) * this.speed
              this.y += Math.sin(this.angle) * this.speed
              
              // 检查是否触碰屏幕边缘
              if (this.x < 0 || this.x > 800 || this.y < 0 || this.y > 600) {
                this.alive = false
                return
              }
              
              if (Date.now() - this.creationTime > this.lifetime) {
                this.alive = false
              }
            },
            
            checkCollision: function(monsters) {
              if (!this.alive || !monsters || monsters.length === 0) return null
              
              for (const monster of monsters) {
                if (monster.isDead()) continue
                if (this.hitTargets.has(monster.id)) continue
                
                const dx = monster.x - this.x
                const dy = monster.y - this.y
                const distance = Math.sqrt(dx * dx + dy * dy)
                
                const collisionRadius = this.radius + 15
                
                if (distance < collisionRadius) {
                  this.hitTargets.add(monster.id)
                  return monster
                }
              }
              
              return null
            }
          }
          
          this.projectiles.push(projectile)
        }
        
        result = projectileCount
      } else if (target) {
        result = target.takeDamage(enhancedSkill.damage || skill.damage || 20)
      } else {
        const nearestMonster = this.getNearestMonster
        if (nearestMonster) {
          result = nearestMonster.takeDamage(enhancedSkill.damage || skill.damage || 20)
        }
      }
      
      // 播放技能音效
      if (this.sound) {
        this.sound.playSound('fireball')
      }
      
      // 显示伤害数字（仅适用于非投射物技能）
      if (target && typeof result === 'number' && result !== projectileCount) {
        this.showDamage(target.x || target.position?.x || 0, target.y || target.position?.y || 0, result, result > 30)
      }
      
      return result
    },
    
    // 计算移动速度加成
    calculateMoveSpeedBonus() {
      if (!this.player) return 0
      
      let moveSpeedBonus = 0
      
      Object.values(this.player.equipment || {}).forEach(item => {
        if (item && item.sockets && item.sockets.length > 0) {
          item.sockets.forEach(socketData => {
            if (socketData) {
              const skillStone = typeof socketData === 'string' ?
                this.inventory?.items?.find(i => i?.id === socketData) : socketData
              if (skillStone && skillStone.name === '增加移动速度') {
                moveSpeedBonus += 0.1
              }
            }
          })
        }
      })
      
      return moveSpeedBonus
    },

    // 插入技能石到物品
    insertSkillStone(skillStone, item, socketIndex) {
      if (!item || socketIndex < 0 || socketIndex >= item.socketCount) return false
      
      // 检查该孔是否已有技能石
      if (item.sockets[socketIndex]) {
        return false // 该孔已经有技能石了
      }
      
      // 检查技能石是否可用（主动技能不能重复）
      if (skillStone.isActive) {
        // 检查该物品的其他孔是否已有相同技能
        for (let i = 0; i < item.sockets.length; i++) {
          const existingSkill = this.getSkillStoneById(item.sockets[i])
          if (existingSkill && existingSkill.name === skillStone.name) {
            return false // 不能重复插入相同的主动技能
          }
        }
      }
      
      // 插入技能石
      item.sockets[socketIndex] = skillStone.id
      
      // 从技能石列表中移除
      const skillIndex = this.playerSkills.findIndex(s => s.id === skillStone.id)
      if (skillIndex > -1) {
        this.playerSkills.splice(skillIndex, 1)
      }
      
      // 如果是主动技能，添加到技能栏
      if (skillStone.isActive) {
        const emptySlot = this.skillBarSlots.findIndex(slot => slot === null)
        if (emptySlot > -1) {
          this.skillBarSlots[emptySlot] = skillStone
        }
      }
      
      return true
    },
    
    // 从物品中移除技能石
    removeSkillStoneFromItem(item, socketIndex) {
      if (!item || socketIndex < 0 || socketIndex >= item.sockets.length) return null
      
      const skillStoneId = item.sockets[socketIndex]
      if (!skillStoneId) return null
      
      // 获取技能石信息
      const skillStone = this.getSkillStoneById(skillStoneId)
      if (!skillStone) return null
      
      // 从物品中移除
      item.sockets[socketIndex] = null
      
      // 从技能栏中移除（如果是主动技能）
      if (skillStone.isActive) {
        const skillBarIndex = this.skillBarSlots.findIndex(s => s?.id === skillStoneId)
        if (skillBarIndex > -1) {
          this.skillBarSlots[skillBarIndex] = null
        }
      }
      
      // 放回技能石列表
      this.playerSkills.push(skillStone)
      
      return skillStone
    },
    
    // 根据ID获取技能石
    getSkillStoneById(skillStoneId) {
      return this.playerSkills.find(s => s.id === skillStoneId)
    },

    // 计算增强后的技能属性
    calculateEnhancedSkill(skill, sourceItem) {
      if (!skill || !sourceItem) return skill
      
      const enhanced = { ...skill }
      
      let damageBonus = 1
      let manaCostBonus = 1
      let cooldownBonus = 1
      let projectileCountBonus = 0
      
      // 获取被动和光环技能石
      const passiveAndAuraSkillStones = []
      
      if (sourceItem.sockets && sourceItem.sockets.length > 0) {
        sourceItem.sockets.forEach(socketData => {
          if (socketData) {
            const skillStone = typeof socketData === 'string' ?
              this.inventory?.items?.find(i => i?.id === socketData) : socketData
            if (skillStone && !skillStone.isActive) {
              passiveAndAuraSkillStones.push(skillStone)
            }
          }
        })
      }
      
      // 应用被动和光环技能石效果
      passiveAndAuraSkillStones.forEach(skillStone => {
        const name = skillStone.name
        
        switch (name) {
          case '提高发射物数量':
            projectileCountBonus += 1
            break
          case '提升连锁范围':
            enhanced.chainRange = (enhanced.chainRange || 100) + 50
            break
          case '增强属性':
            enhanced.statBonus = enhanced.statBonus || { strength: 0, intelligence: 0, agility: 0 }
            enhanced.statBonus.strength += 5
            enhanced.statBonus.intelligence += 5
            enhanced.statBonus.agility += 5
            break
          case '增加移动速度':
            enhanced.moveSpeedBonus = (enhanced.moveSpeedBonus || 0) + 0.1
            break
          case '增加攻击范围':
            enhanced.attackRange = (enhanced.attackRange || 100) + 20
            break
          case '增加法术范围':
            enhanced.spellRange = (enhanced.spellRange || 100) + 20
            break
          case '增加攻击速度':
            enhanced.attackSpeed = (enhanced.attackSpeed || 1) + 0.1
            break
          case '增加施法速度':
            enhanced.castSpeed = (enhanced.castSpeed || 1) + 0.1
            break
        }
      })
      
      // 应用物品词条效果
      if (sourceItem.affixes && sourceItem.affixes.length > 0) {
        sourceItem.affixes.forEach(affix => {
          switch (affix.type) {
            case 'damage':
              damageBonus += affix.value / 100
              break
            case 'manaCost':
              manaCostBonus -= affix.value / 100
              break
            case 'cooldown':
              cooldownBonus -= affix.value / 100
              break
            case 'attackRange':
              enhanced.attackRange = (enhanced.attackRange || 100) + affix.value
              break
            case 'spellRange':
              enhanced.spellRange = (enhanced.spellRange || 100) + affix.value
              break
            case 'attackSpeed':
              enhanced.attackSpeed = (enhanced.attackSpeed || 1) + affix.value / 100
              break
            case 'castSpeed':
              enhanced.castSpeed = (enhanced.castSpeed || 1) + affix.value / 100
              break
          }
        })
      }
      
      // 计算最终属性
      enhanced.damage = Math.floor((enhanced.damage || 20) * damageBonus)
      enhanced.manaCost = Math.max(1, Math.floor((enhanced.manaCost || 10) * manaCostBonus))
      enhanced.cooldown = Math.max(500, Math.floor((enhanced.cooldown || 2000) * cooldownBonus))
      enhanced.projectileCount = (enhanced.projectileCount || 1) + projectileCountBonus
      
      return enhanced
    },
    
    // 分配技能到技能栏
    assignSkillToBar(skill, slotIndex) {
      if (this.skills) {
        this.skills.addSkillToSlot(skill, slotIndex)
      }
    },

    // 切换物品栏显示
    toggleInventory() {
      this.showInventory = !this.showInventory
    },

    // 切换物品栏折叠
    toggleInventoryCollapse() {
      this.isInventoryCollapsed = !this.isInventoryCollapsed
    },

    // 更新物品栏位置
    updateInventoryPosition(x, y) {
      this.inventoryPosition = { x, y }
    },

    // 更新装备栏位置
    updateEquipmentPosition(x, y) {
      this.equipmentPosition = { x, y }
    },

    // 开始游戏
    startGame() {
      this.isGameRunning = true
      this.isPaused = false
      this.gameTime = 0
    },
    
    // 暂停游戏
    pauseGame() {
      this.isPaused = !this.isPaused
    },
      
      // 检查玩家是否在怪物的攻击范围内
      isMonsterInRange(target) {
        if (!this.player || !target) return false
        
        const playerX = this.player.x || this.player.position?.x || 0
        const playerY = this.player.y || this.player.position?.y || 0
        const targetX = target.x || target.position?.x || 0
        const targetY = target.y || target.position?.y || 0
        
        // 计算距离
        const distance = Math.sqrt(
          Math.pow(playerX - targetX, 2) + 
          Math.pow(playerY - targetY, 2)
        )
        
        // 普通攻击范围：玩家宽度的2倍（80像素）
        const meleeAttackRange = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.MELEE_ATTACK_RANGE
        
        return distance <= meleeAttackRange
      },
    
    // 对特定怪物执行普通攻击，方法无效。不走这个调用。
    performNormalAttackToMonster(target) {
      console.log('=== STORE ATTACK DEBUG ===')
      console.log('performNormalAttackToMonster called for monster:', target)
      console.log('Monster ID:', target.id)
      console.log('Monster type:', target.type)
      console.log('Monster HP:', target.currentHealth, '/', target.maxHealth)
      
      if (!this.player) {
        console.log('No player found')
        return null
      }
      if (!this.combat) {
        console.log('No combat system found')
        return null
      }
      if (this.player.isDead()) {
        console.log('Player is dead')
        return null
      }
      if (!target) {
        console.log('No target found')
        return null
      }
      if (target.isDead()) {
        console.log('Target is dead')
        return null
      }
      
      // 检查目标是否在攻击范围内
      if (!this.isMonsterInRange(target)) {
        console.log('Target is out of range')
        return 0 // 返回0表示未命中或距离太远
      }
      
      // 使用战斗系统处理攻击
      const result = this.combat.processAttack(this.player, target, null)
      console.log('Combat result:', result)
      
      // 播放攻击音效
      if (this.sound && result > 0) {
        console.log('Playing attack sound')
        this.sound.playSound('attack')
      } else if (this.sound && result === 0) {
        console.log('Playing hit sound (miss)')
        this.sound.playSound('hit') // 未命中音效
      }
      
      // 显示伤害数字
      if (result !== null && result !== undefined) {
        console.log('Showing damage:', result)
        this.showDamage(
          target.x || target.position?.x || 0,
          target.y || target.position?.y || 0,
          result
        )
      } else {
        console.log('No damage to show')
      }
      
      return result
    },
    
    // 检查技能是否在冷却中
    isOnCooldown(skill) {
      if (!skill) return false
      const currentTime = Date.now()
      return currentTime - skill.lastUsedTime < skill.cooldown
    },

    // 停止游戏
    stopGame() {
      this.isGameRunning = false
      this.isPaused = false
    }
  }
})