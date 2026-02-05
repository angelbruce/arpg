import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { Character, CharacterClass, CharacterFactory } from '@/types/character'
import { Item, ItemFactory, ItemRarity } from '@/types/item'
import { SkillStone, SkillStoneFactory, SkillNames } from '@/types/skill'
import { Monster } from '@/game/entities/Monster'
import { MonsterTypes, getAllMonsterTypes, getBossType } from '@/game/data/MonsterTypes'
import { CombatSystem } from '@/game/systems/CombatSystem'
import { SoundSystem } from '@/game/systems/SoundSystem'

export const useGameStore = defineStore('game', () => {
  // Game state
  const currentScene = ref(1)
  const sceneData = ref({}) // 存储场景数据
  const isGameRunning = ref(false)
  const isPaused = ref(false)
  const gameTime = ref(0)
  const isInitialized = ref(false)
  
  // Combat system
  const combatSystem = ref(null)
  const damageNumbers = ref([])
  
  // Sound system
  const soundSystem = ref(null)
  
  // 初始化音效系统
  const initializeSoundSystem = () => {
    console.log('初始化音效系统')
    soundSystem.value = new SoundSystem()
    soundSystem.value.initialize()
  }
  
  // 怪物对话事件处理
  const onMonsterTalk = (speaker, listener, dialogue) => {
    // 在游戏界面上显示对话框
    console.log(`怪物对话: ${speaker.type} 对 ${listener.type} 说: "${dialogue}"`);
    
    // 可以在这里添加视觉提示，例如在说话的怪物头顶显示对话内容
    if (window.showMonsterDialogue) {
      window.showMonsterDialogue(speaker, dialogue);
    }
  }

  // 播放音效
  const playSound = (soundName, volume = 1.0) => {
    console.log('播放音效:', soundName)
    if (soundSystem.value) {
      soundSystem.value.playSound(soundName, volume)
    } else {
      console.warn('音效系统未初始化，无法播放音效:', soundName)
      // 尝试初始化音效系统
      initializeSoundSystem()
      if (soundSystem.value) {
        soundSystem.value.playSound(soundName, volume)
      }
    }
  }
  
  // Player state
  const player = ref(null)
  const playerEquipment = ref({})
  const playerInventory = ref([])
  const playerSkills = ref([])
  const skillBarSlots = ref(new Array(12).fill(null))
  
  // Game world state
  const monsters = ref([])
  const items = ref([])
  const props = ref([])
  const projectiles = ref([])
  const effects = ref([])
  const skillEffects = ref([])
  const obstacles = ref([])
  const monsterCorpses = ref([])
  const pets = ref([])
  
  // 怪物刷新计时器
  const lastMonsterClearTime = ref(0) // 最后一次清怪的时间
  const MONSTER_RESPAWN_DELAY = 3 * 60 * 1000 // 3分钟 = 180000毫秒
  
  // 中毒状态管理
  const poisonEffects = ref([]) // 存储中毒效果 { targetId, damagePerTick, ticksLeft, totalTicks, source }
  
  // 生命和魔力恢复计时器
  const lastRegenTime = ref(0) // 上次恢复的时间
  const REGEN_INTERVAL = 1000 // 每秒恢复一次（1000ms）
  
  // UI state
  const showInventory = ref(false)
    const showEquipment = ref(true)
    const inventoryPosition = ref({ x: 100, y: 100 })
    const equipmentPosition = ref({ x: 350, y: 50 })
    const isInventoryCollapsed = ref(false)
    const mouseX = ref(100)
    const mouseY = ref(300)
    const skillCooldowns = ref(new Map()) // 技能冷却时间（毫秒）
  
  // Initialize player
  const initializePlayer = (characterClass, name) => {
    console.log('=== INITIALIZE PLAYER DEBUG ===')
    
    // 设置默认鼠标位置
    mouseX.value = 100
    mouseY.value = 300
    
    console.log('初始鼠标位置:', mouseX.value, mouseY.value)
    
    // 先初始化游戏世界（如果还没有初始化）
    if (!isInitialized.value) {
      initializeGameWorld()
    }
    
    player.value = CharacterFactory.createCharacter(characterClass, name)
    
    // 将属性从 attributes 对象展开到根级别，以便战斗系统可以直接访问
    if (player.value.attributes) {
      Object.assign(player.value, player.value.attributes)
    }
    
    // 添加 x, y 属性以兼容 Monster.js
    player.value.x = player.value.position.x
    player.value.y = player.value.position.y
    
    // 确保玩家血量是满的且不是死亡状态
    player.value.currentHealth = player.value.maxHealth
    player.value.currentMana = player.value.maxMana
    if (typeof player.value.isDead === 'function') {
      // 如果是方法，确保返回false
      const originalIsDead = player.value.isDead
      player.value.isDead = function() {
        return this.currentHealth <= 0
      }
    } else {
      // 如果是属性，设置为false
      player.value.isDead = false
    }
    
    // 重写 takeDamage 方法以支持无敌状态
    const originalTakeDamage = player.value.takeDamage;
    player.value.takeDamage = function(damage) {
      // 检查玩家是否处于无敌状态
      if (isPlayerInvincible()) {
        console.log('玩家处于无敌状态，忽略伤害');
        return 0; // 无敌状态下不受到伤害
      }
      
      // 如果不在无敌状态，执行正常的伤害计算
      return originalTakeDamage.call(this, damage);
    }
    
    console.log('Player attributes after initialization:', {
      strength: player.value.strength,
      intelligence: player.value.intelligence,
      agility: player.value.agility,
      armor: player.value.armor,
      blockRate: player.value.blockRate,
      critRate: player.value.critRate,
      critDamageRate: player.value.critDamageRate
    })
    
    initializeEquipment()
    generateStartingItems()
    addInitialSkillStones(characterClass)
    spawnMonsters()
    
    console.log('=== END INITIALIZE PLAYER DEBUG ===')
  }
  
  // 为不同角色添加初始技能石
  const addInitialSkillStones = (characterClass) => {
    console.log('=== ADD INITIAL SKILL STONES ===')
    console.log('Character class:', characterClass)
    
    // 为不同角色准备不同的技能石
    const classSkills = {
      '战士': [
        { name: '重击', slot: 'weapon1' },
        { name: '狂击', slot: 'weapon2' },
        { name: '增强属性', slot: 'weapon1' },
        { name: '增加攻击速度', slot: 'weapon2' }
      ],
      '法师': [
        { name: '火球术', slot: 'weapon1' },
        { name: '冰球术', slot: 'weapon2' },
        { name: '增加施法速度', slot: 'weapon1' },
        { name: '提高发射物数量', slot: 'weapon2' }
      ],
      '盗贼': [
        { name: '风箭', slot: 'weapon1' },
        { name: '毒箭', slot: 'weapon2' },
        { name: '增加移动速度', slot: 'weapon1' },
        { name: '增加攻击速度', slot: 'weapon2' }
      ],
      '萨满': [
        { name: '雷电术', slot: 'weapon1' },
        { name: '闪电链', slot: 'weapon2' },
        { name: '增强属性', slot: 'weapon1' },
        { name: '增加法术范围', slot: 'weapon2' }
      ],
      '德鲁伊': [
        { name: '多重攻击', slot: 'weapon1' },
        { name: '冰球术', slot: 'weapon2' },
        { name: '增强属性', slot: 'weapon1' },
        { name: '增加血量', slot: 'weapon2' }
      ],
      '亡灵法师': [
        { name: '火墙术', slot: 'weapon1' },
        { name: '傀儡术', slot: 'weapon2' },
        { name: '增加魔法值', slot: 'weapon1' },
        { name: '提升召唤傀儡数量', slot: 'weapon2' }
      ],
      '骑士': [
        { name: '重击', slot: 'weapon1' },
        { name: '多重攻击', slot: 'weapon2' },
        { name: '增加血量', slot: 'weapon1' },
        { name: '增加攻击范围', slot: 'weapon2' }
      ],
      '牧师': [
        { name: '冰球术', slot: 'weapon1' },
        { name: '冰墙术', slot: 'weapon2' },
        { name: '增加魔法值', slot: 'weapon1' },
        { name: '增强属性', slot: 'weapon2' }
      ]
    }
    
    // 获取当前角色的技能配置
    const skills = classSkills[characterClass] || []
    console.log('Skills for', characterClass, ':', skills)
    
    // 为每个技能创建技能石并添加到装备中
    skills.forEach((skillConfig) => {
      const skillStone = SkillStoneFactory.createSkillStone(skillConfig.name)
      console.log('Created skill stone:', skillStone.name, 'for slot:', skillConfig.slot)
      
      // 确保装备槽存在
      if (!playerEquipment.value[skillConfig.slot]) {
        // 创建基础装备
        const equipmentItem = {
          id: `equipment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: `${characterClass}的${skillConfig.slot}`,
          type: skillConfig.slot.includes('weapon') ? 'weapon' : 'armor',
          rarity: '魔法',
          level: 1,
          socketCount: 2,
          sockets: [],
          affixes: []
        }
        playerEquipment.value[skillConfig.slot] = equipmentItem
        console.log('Created equipment for slot:', skillConfig.slot)
      }
      
      // 将技能石添加到装备的孔中
      const equipment = playerEquipment.value[skillConfig.slot]
      if (equipment && equipment.sockets) {
        // 找到第一个空的孔
        const emptySocketIndex = equipment.sockets.findIndex(socket => !socket)
        if (emptySocketIndex !== -1) {
          equipment.sockets[emptySocketIndex] = skillStone
          console.log('Added', skillStone.name, 'to', equipment.name, 'socket', emptySocketIndex)
        } else if (equipment.sockets.length < equipment.socketCount) {
          // 如果没有空孔但还有孔位，添加新孔
          equipment.sockets.push(skillStone)
          console.log('Added', skillStone.name, 'to new socket in', equipment.name)
        }
      }
    })
    
    // 根据职业类别添加初始光环
    const classAuras = {
      '战士': '吸血光环',
      '骑士': '吸血光环',
      '法师': '吸魔光环',
      '萨满': '吸魔光环',
      '德鲁伊': '吸魔光环',
      '亡灵法师': '吸魔光环',
      '牧师': '吸魔光环',
      '盗贼': '减速光环'
    }
    
    // 为每个角色添加一个带6个孔的项链
    const necklaceSlot = 'necklace'
    if (!playerEquipment.value[necklaceSlot]) {
      // 创建带6个孔的项链
      const necklaceEquipment = {
        id: `equipment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: `${characterClass}的初始项链`,
        type: 'accessory', // 饰品类型
        rarity: '魔法',
        level: 1,
        socketCount: 6, // 6个孔
        sockets: [],
        affixes: []
      }
      playerEquipment.value[necklaceSlot] = necklaceEquipment
      console.log('Created necklace equipment for:', characterClass)
    }
    
    // 根据职业添加对应的光环技能石到项链的第一个孔中
    const auraName = classAuras[characterClass]
    if (auraName) {
      const necklaceEquipment = playerEquipment.value[necklaceSlot]
      if (necklaceEquipment && necklaceEquipment.sockets) {
        // 创建光环技能石并添加到项链的第一个孔中
        const auraStone = SkillStoneFactory.createSkillStone(auraName)
        const emptySocketIndex = necklaceEquipment.sockets.findIndex(socket => !socket)
        if (emptySocketIndex !== -1) {
          necklaceEquipment.sockets[emptySocketIndex] = auraStone
          console.log('Added', auraStone.name, 'to', necklaceEquipment.name, 'socket', emptySocketIndex)
        } else if (necklaceEquipment.sockets.length < necklaceEquipment.socketCount) {
          necklaceEquipment.sockets.push(auraStone)
          console.log('Added', auraStone.name, 'to new socket in', necklaceEquipment.name)
        }
      }
    }
    
    console.log('=== INITIAL SKILL STONES ADDED ===')
  }
  
  // 生成怪物
  const spawnMonsters = () => {
    monsters.value = []
    
    const monsterTypes = [
      { name: '绿色史莱姆', emoji: '🟢' },
      { name: '蓝色史莱姆', emoji: '🔵' },
      { name: '红色史莱姆', emoji: '🔴' },
      { name: '骷髅战士', emoji: '💀' },
      { name: '僵尸', emoji: '🧟' },
      { name: '野狼', emoji: '🐺' },
      { name: '吸血蝙蝠', emoji: '🦇' },
      { name: '哥布林', emoji: '👺', cssClass: 'detailed-goblin' },
      { name: '蜘蛛', emoji: '🕷️', cssClass: 'detailed-spider' },
      { name: '恶魔', emoji: '👿', cssClass: 'detailed-demon' },
      { name: '鳄鱼', emoji: '🐊', cssClass: 'detailed-crocodile' },
      { name: '蛇', emoji: '🐍', cssClass: 'detailed-snake' },
      { name: '山鬼', emoji: '⛰️' },
      { name: '吸血鬼', emoji: '🧛‍♀️' },
      { name: '牛头人', emoji: '🐮', cssClass: 'detailed-minotaur' },
      { name: '兽人', emoji: '👹' },
      { name: '幽灵', emoji: '👻' },
      { name: '巫妖', emoji: '🧙‍♂️', cssClass: 'detailed-litch' },
      { name: '石像鬼', emoji: '🪨', cssClass: 'detailed-gargoyle' },
      { name: '地狱犬', emoji: '🐕‍🦺', cssClass: 'detailed-hellhound' },
    ]
    
    const monsterCount = 15 // 增加怪物数量到15个
    const playerX = 100 // 玩家初始位置（屏幕左下角）
    const playerY = window.innerHeight - 100
    const minDistance = 60 // 怪物之间的最小距离
    
    // 怪物生成区域：底部区域，模拟地面
    const spawnAreas = [
      { x: 100, y: window.innerHeight - 250, width: 200, height: 200 }, // 左下角
      { x: window.innerWidth - 300, y: window.innerHeight - 250, width: 200, height: 200 }, // 右下角
      { x: window.innerWidth / 2 - 150, y: window.innerHeight - 250, width: 300, height: 200 } // 中下部
    ]
    
    // 生成怪物
    for (let i = 0; i < monsterCount; i++) {
      const monsterType = monsterTypes[Math.floor(Math.random() * monsterTypes.length)]
      const level = Math.floor(Math.random() * 3) + 1
      const monster = new Monster(monsterType.name, level)
      
      // 添加头像图标
      monster.avatar = monsterType.emoji
      // 添加CSS类用于详细图像
      if (monsterType.cssClass) {
        monster.cssClass = monsterType.cssClass
      }
      
      let validPosition = false
      let attempts = 0
      const maxAttempts = 100 // 最大尝试次数
      
      while (!validPosition && attempts < maxAttempts) {
        attempts++
        
        // 随机选择一个生成区域
        const spawnArea = spawnAreas[Math.floor(Math.random() * spawnAreas.length)]
        
        // 在区域内随机生成位置
        let x = spawnArea.x + Math.random() * spawnArea.width
        let y = spawnArea.y + Math.random() * spawnArea.height
        
        // 确保在游戏边界内
        x = Math.max(50, Math.min(window.innerWidth - 50, x))
        y = Math.max(50, Math.min(window.innerHeight - 50, y))
        
        // 检查与其他怪物的距离
        let isOverlapping = false
        for (const existingMonster of monsters.value) {
          const dx = existingMonster.x - x
          const dy = existingMonster.y - y
          const distance = Math.sqrt(dx * dx + dy * dy)
          
          if (distance < minDistance) {
            isOverlapping = true
            break
          }
        }
        
        // 检查与玩家的距离（确保怪物出生在玩家攻击范围外）
        const distanceToPlayer = Math.sqrt(
          Math.pow(x - playerX, 2) +
          Math.pow(y - playerY, 2)
        )
        
        // 检查与太阳的距离（太阳位于右上角，坐标约为x:760, y:40）
        const sunX = window.innerWidth - 40 // 右边距40px
        const sunY = 40 // 上边距40px
        const distanceToSun = Math.sqrt(
          Math.pow(x - sunX, 2) +
          Math.pow(y - sunY, 2)
        )
        
        // 确保怪物远离太阳（至少150像素的距离）
        const minDistanceToSun = 150
        
        if (!isOverlapping && distanceToPlayer > 300 && distanceToSun > minDistanceToSun) { // 确保离玩家足够远，离太阳也足够远
          monster.x = x
          monster.y = y
          validPosition = true
        }
      }
      
      // 如果多次尝试后仍未找到有效位置，使用最后一次尝试的位置
      if (!validPosition) {
        // 随机选择一个生成区域
        const spawnArea = spawnAreas[Math.floor(Math.random() * spawnAreas.length)]
        
        // 在区域内随机生成位置
        monster.x = spawnArea.x + Math.random() * spawnArea.width
        monster.y = spawnArea.y + Math.random() * spawnArea.height
        
        // 确保在游戏边界内
        monster.x = Math.max(50, Math.min(window.innerWidth - 50, monster.x))
        monster.y = Math.max(50, Math.min(window.innerHeight - 50, monster.y))
      }
      
      // 保存原始位置
      monster.originalX = monster.x
      monster.originalY = monster.y
      
      monsters.value.push(monster)
    }
    
    // 添加BOSS
    const boss = new Monster('魔王', 10)
    boss.isBoss = true
    boss.avatar = '👑'
    
    // 为BOSS寻找合适的位置
    let bossValidPosition = false
    let bossAttempts = 0
    
    while (!bossValidPosition && bossAttempts < 50) {
      bossAttempts++
      
      // BOSS在地面区域生成
      let x = window.innerWidth / 2 + Math.random() * 200 - 100
      let y = window.innerHeight - 150 + Math.random() * 100  // 在底部区域生成
      
      // 确保在游戏边界内
      x = Math.max(50, Math.min(window.innerWidth - 50, x))
      y = Math.max(50, Math.min(window.innerHeight - 50, y))
      
      // 检查与其他怪物的距离
      let isOverlapping = false
      for (const existingMonster of monsters.value) {
        const dx = existingMonster.x - x
        const dy = existingMonster.y - y
        const distance = Math.sqrt(dx * dx + dy * dy)
        
        if (distance < minDistance * 1.5) { // BOSS需要更大的空间
          isOverlapping = true
          break
        }
      }
      
      // 检查与太阳的距离（太阳位于右上角，坐标约为x:760, y:40）
      const sunX = window.innerWidth - 40 // 右边距40px
      const sunY = 40 // 上边距40px
      const distanceToSun = Math.sqrt(
        Math.pow(x - sunX, 2) +
        Math.pow(y - sunY, 2)
      )
      
      // 确保BOSS远离太阳（至少150像素的距离）
      const minDistanceToSun = 150
      
      // 检查与玩家的距离
      const distanceToPlayer = Math.sqrt(
        Math.pow(x - playerX, 2) +
        Math.pow(y - playerY, 2)
      )
      
      if (!isOverlapping && distanceToPlayer > 400 && distanceToSun > minDistanceToSun) { // BOSS离玩家更远，同时避开太阳
        boss.x = x
        boss.y = y
        bossValidPosition = true
      }
    }
    
    // 如果多次尝试后仍未找到有效位置，使用默认位置
    if (!bossValidPosition) {
      boss.x = window.innerWidth / 2
      boss.y = 150
    }
    
    boss.originalX = boss.x
    boss.originalY = boss.y
    monsters.value.push(boss)
    
    console.log('怪物生成完成，共生成', monsters.value.length, '个怪物')
  }
  
  // Initialize equipment slots
  const initializeEquipment = () => {
    const slots = [
      'weapon1', 'weapon2', 'head', 'chest', 'gloves', 'boots',
      'necklace', 'ring1', 'ring2', 'ring3', 'ring4', 'ring5',
      'aura' // 添加光环装备槽
    ]
    slots.forEach(slot => {
      playerEquipment.value[slot] = null
    })
  }
  
  // Generate starting items
  const generateStartingItems = () => {
    // Generate some basic items
    for (let i = 0; i < 5; i++) {
      const rarity = Math.random() < 0.8 ? ItemRarity.NORMAL : ItemRarity.MAGIC
      const item = ItemFactory.generateItem(1, rarity)
      playerInventory.value.push(item)
    }
    
    // Generate some basic skill stones
    const basicSkills = [SkillNames.FIREBALL, SkillNames.HEAVY_BLOW, SkillNames.WIND_ARROW]
    basicSkills.forEach(skillName => {
      const skillStone = SkillStoneFactory.createSkillStone(skillName)
      playerSkills.value.push(skillStone)
    })
  }
  
  // Equipment management
  const equipItem = (item, slot) => {
    if (playerEquipment.value[slot]) {
      // Unequip current item and add to inventory
      const currentItem = playerEquipment.value[slot]
      if (currentItem) {
        playerInventory.value.push(currentItem)
      }
    }
    
    // Remove item from inventory
    const index = playerInventory.value.findIndex(i => i.id === item.id)
    if (index > -1) {
      playerInventory.value.splice(index, 1)
    }
    
    // Equip item
    playerEquipment.value[slot] = item
  }
  
  const unequipItem = (slot) => {
    const item = playerEquipment.value[slot]
    if (item) {
      playerInventory.value.push(item)
      playerEquipment.value[slot] = null
    }
  }
  
  // Skill management
  const equipSkillStone = (skillStone, item, socketIndex) => {
    if (!item || !skillStone || socketIndex < 0 || socketIndex >= item.socketCount) {
      return false
    }

    item.sockets[socketIndex] = { ...skillStone }

    const index = playerInventory.value.findIndex(s => s?.id === skillStone.id)
    if (index > -1) {
      playerInventory.value.splice(index, 1)
    }

    return true
  }
  
  const assignSkillToBar = (skillStone, slotIndex) => {
    if (slotIndex >= 0 && slotIndex < skillBarSlots.value.length) {
      skillBarSlots.value[slotIndex] = skillStone
    }
  }
  
  // Computed properties
  const totalHealth = computed(() => {
    if (!player.value) return 0
    let health = player.value.maxHealth
    
    // Add health from equipment affixes
    Object.values(playerEquipment.value).forEach(item => {
      if (item) {
        item.affixes.forEach(affix => {
          if (affix.type === 'health') {
            health += affix.value
          }
        })
      }
    })
    
    return health
  })
  
  const totalMana = computed(() => {
    if (!player.value) return 0
    let mana = player.value.maxMana
    
    // Add mana from equipment affixes
    Object.values(playerEquipment.value).forEach(item => {
      if (item) {
        item.affixes.forEach(affix => {
          if (affix.type === 'mana') {
            mana += affix.value
          }
        })
      }
    })
    
    return mana
  })
  
  // UI management
  const toggleInventory = () => {
    showInventory.value = !showInventory.value
  }
  
  const toggleInventoryCollapse = () => {
    isInventoryCollapsed.value = !isInventoryCollapsed.value
  }
  
  const updateInventoryPosition = (x, y) => {
    inventoryPosition.value = { x, y }
  }
  
  const updateEquipmentPosition = (x, y) => {
    equipmentPosition.value = { x, y }
  }
  
  // Game loop
  const startGame = () => {
    isGameRunning.value = true
    isPaused.value = false
    gameTime.value = 0
  }
  
  const pauseGame = () => {
    isPaused.value = !isPaused.value
  }
  
  const stopGame = () => {
    isGameRunning.value = false
    isPaused.value = false
  }
  
  // 更新游戏状态
   const updateGame = () => {
    if (!isGameRunning.value || isPaused.value || !player.value) return
    
    const currentTime = Date.now()
    gameTime.value = currentTime
    
    // console.log('=== UPDATE GAME DEBUG ===')
    
    // 验证玩家对象
    if (!player.value.position) {
      // console.warn('玩家position对象不存在，初始化')
      player.value.position = { x: 400, y: 300 }
      player.value.x = 400
      player.value.y = 300
    } else {
      // 验证position值
      if (isNaN(player.value.position.x) || isNaN(player.value.position.y)) {
        console.error('玩家position包含NaN，重置')
        player.value.position.x = 400
        player.value.position.y = 300
      }
    }
    
    // 同步 x/y 和 position.x/position.y
    if (!isNaN(player.value.position.x) && !isNaN(player.value.position.y)) {
      player.value.x = player.value.position.x
      player.value.y = player.value.position.y
      // console.log('同步玩家位置:', player.value.x, player.value.y)
    } else {
      // console.error('无法同步玩家位置，position是NaN')
      player.value.x = 400
      player.value.y = 300
    }
    
    // console.log('Player position:', player.value.position)
    // console.log('Player x, y:', player.value.x, player.value.y)

    // 更新投射物
    updateProjectiles()

    // 更新技能特效
    updateSkillEffects()

    // 更新怪物AI
    monsters.value.forEach(monster => {
      if (!monster.isDead() && monster.updateAI) {
        monster.updateAI(player.value, currentTime, monsters.value, obstacles.value, pets.value)
      }
    })
    
    // 更新技能冷却时间
    const deltaTime = 16 // 16ms per frame (60 FPS)
    skillCooldowns.value.forEach((remainingTime, skillId) => {
      const newTime = Math.max(0, remainingTime - deltaTime)
      if (newTime === 0) {
        skillCooldowns.value.delete(skillId)
      } else {
        skillCooldowns.value.set(skillId, newTime)
      }
    })

    // 检查死亡的怪物并生成掉落
    const deadMonsters = monsters.value.filter(monster => monster.isDead())
    deadMonsters.forEach(monster => {
      generateLoot(monster)

      // 给玩家经验
      const expGain = monster.isBoss ? 500 : 50
      player.value.experience += expGain

      // 显示获得经验提示
      showDamage(
        monster.x || monster.position?.x || 0,
        monster.y || monster.position?.y || 0,
        `+${expGain} EXP`
      )

      // 创建尸体
      const corpse = {
        id: `corpse_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        monsterType: monster.type,
        isBoss: monster.isBoss,
        x: monster.x || monster.position?.x || 0,
        y: monster.y || monster.position?.y || 0,
        position: { x: monster.x || monster.position?.x || 0, y: monster.y || monster.position?.y || 0 },
        spawnTime: currentTime,
        despawnTime: currentTime + 30000, // 30秒后消失，增加刷新周期
        avatar: monster.avatar || '💀'
      }
      monsterCorpses.value.push(corpse)
      console.log(`怪物 ${monster.type} 死亡，生成尸体: ${corpse.id}`)
    })

    // 移除死亡的怪物
    monsters.value = monsters.value.filter(monster => !monster.isDead())

    // 更新尸体状态
    updateMonsterCorpses(currentTime)

    // 更新宠物状态
    updatePets(currentTime)

    // 检查玩家升级
    checkExperience()

    // 检查是否需要重新生成怪物
    // 检查是否所有怪物都已死亡
    const allMonstersDead = monsters.value.length === 0
    
    if (allMonstersDead) {
      // 如果所有怪物都死了，记录时间
      if (lastMonsterClearTime.value === 0) {
        lastMonsterClearTime.value = currentTime
      }
    } else {
      // 如果还有怪物活着，重置计时器
      lastMonsterClearTime.value = 0
    }
    
    // 检查是否已经过了3分钟且没有怪物
    if (allMonstersDead && currentTime - lastMonsterClearTime.value >= MONSTER_RESPAWN_DELAY) {
      spawnMonstersForCurrentScene() // 使用场景特定的怪物生成函数
      lastMonsterClearTime.value = 0 // 重置计时器
    }
    
    // 更新空间音效效果
    updateSpatialAudio()
    
    // 更新中毒效果
    updatePoisonEffects(currentTime)
    
    // 更新火墙术伤害效果
    updateFireWallEffects(currentTime)
    
    // 应用光环效果
    applyAuraEffects(currentTime)
    
    // 生命和魔力恢复
    if (currentTime - lastRegenTime.value >= REGEN_INTERVAL) {
      regenerateHealthAndMana()
      lastRegenTime.value = currentTime
    }
  }

  // 计算受技能石增强的伤害
  const calculateEnhancedDamage = (baseDamage, attacker, enhancementType = 'poison_damage') => {
    if (!attacker) return baseDamage
    
    // 这里可以根据技能石配置来增强伤害
    // 简化版本：假设有一个增强系数
    let enhancementMultiplier = 1.0
    
    // 如果攻击者是玩家，考虑装备的技能石效果
    if (attacker === player.value && playerEquipment.value) {
      // 使用所有装备来计算增强效果
      const equipment = Object.values(playerEquipment.value).filter(item => item !== null)
      
      for (const equip of equipment) {
        if (equip) {
          // 使用calculateEnhancedSkill函数来获取增强效果
          const dummySkill = { damage: baseDamage, manaCost: 0, cooldown: 0 }
          const enhancedSkill = calculateEnhancedSkill(dummySkill, equip)
          
          // 应用伤害倍率
          if (enhancedSkill.damageBonusRate) {
            enhancementMultiplier += enhancedSkill.damageBonusRate
          }
          
          // 检查是否有特定类型的伤害增强
          if (enhancementType === 'poison_damage' && enhancedSkill.name && enhancedSkill.name.includes('持续伤害')) {
            enhancementMultiplier += 0.1
          }
        }
      }
    }
    
    return baseDamage * enhancementMultiplier
  }

  // 应用光环效果
  const applyAuraEffects = (currentTime) => {
    if (!player.value || !playerEquipment.value) return
    
    // 检查所有装备的技能石，寻找光环效果
    const equipment = Object.values(playerEquipment.value).filter(item => item !== null)
    
    let hasLifeStealAura = false
    let hasManaStealAura = false
    let hasSlowAura = false
    
    for (const equip of equipment) {
      if (equip && equip.sockets) {
        for (const socket of equip.sockets) {
          if (socket) {
            const skillStone = typeof socket === 'string' ?
              playerInventory.value.find(i => i?.id === socket) : socket
            if (skillStone && skillStone.name === '吸血光环') {
              hasLifeStealAura = true
            } else if (skillStone && skillStone.name === '吸魔光环') {
              hasManaStealAura = true
            } else if (skillStone && skillStone.name === '减速光环') {
              hasSlowAura = true
            }
          }
        }
      }
    }
    
    // 暂存光环状态，用于UI显示或其他用途
    player.value.hasLifeStealAura = hasLifeStealAura
    player.value.hasManaStealAura = hasManaStealAura
    player.value.hasSlowAura = hasSlowAura
    
    // 创建光环视觉特效 - 使用持续性特效，而不是频繁创建新特效
    if (hasLifeStealAura || hasManaStealAura || hasSlowAura) {
      const playerX = player.value.x || player.value.position?.x || 0
      const playerY = player.value.y || player.value.position?.y || 0
      
      // 检查是否已经存在光环特效，如果没有则创建
      const existingAuraEffects = skillEffects.value.filter(effect => 
        effect.name === '吸血光环' || 
        effect.name === '吸魔光环' || 
        effect.name === '减速光环'
      )
      
      // 如果没有现有的光环特效，创建一个
      if (existingAuraEffects.length === 0) {
        // 根据拥有的光环类型创建特效，调整位置以与玩家中心对齐
        // 玩家角色中心是 (playerX + 20, playerY + 20)，所以光环位置也要调整
        const adjustedX = playerX + 20
        const adjustedY = playerY + 20
        if (hasLifeStealAura) {
          createSkillEffect('吸血光环', adjustedX, adjustedY, player.value)
        } else if (hasManaStealAura) {
          createSkillEffect('吸魔光环', adjustedX, adjustedY, player.value)
        } else if (hasSlowAura) {
          createSkillEffect('减速光环', adjustedX, adjustedY, player.value)
        }
      } else {
        // 更新现有光环特效的位置到玩家中心位置
        existingAuraEffects.forEach(effect => {
          // 玩家角色中心是 (playerX + 20, playerY + 20)
          effect.x = playerX + 20
          effect.y = playerY + 20
          // 重置开始时间，使特效持续存在
          effect.startTime = currentTime
        })
      }
    }
    
    // 如果有减速光环，应用减速效果到附近的敌人
    if (hasSlowAura && monsters.value) {
      const playerX = player.value.x || player.value.position?.x || 0
      const playerY = player.value.y || player.value.position?.y || 0
      const auraRange = 200 // 减速光环影响范围200像素
      
      monsters.value.forEach(monster => {
        if (!monster.isDead && !monster.isDead()) {
          const monsterX = monster.x || monster.position?.x || 0
          const monsterY = monster.y || monster.position?.y || 0
          
          const dx = playerX - monsterX
          const dy = playerY - monsterY
          const distance = Math.sqrt(dx * dx + dy * dy)
          
          if (distance <= auraRange) {
            // 应用减速效果，暂时存储原始速度以供恢复
            if (!monster.originalSpeed) {
              monster.originalSpeed = monster.speed || 1.0
            }
            
            // 减速50%
            monster.speed = monster.originalSpeed * 0.5
          } else {
            // 如果怪物超出范围且之前被减速，则恢复原始速度
            if (monster.originalSpeed) {
              monster.speed = monster.originalSpeed
              delete monster.originalSpeed // 清除临时属性
            }
          }
        }
      })
    }
  }

  // 更新中毒效果
  const updatePoisonEffects = (currentTime) => {
    if (!poisonEffects.value || poisonEffects.value.length === 0) return
    
    const updatedPoisonEffects = []
    
    poisonEffects.value.forEach(effect => {
      // 每隔一段时间（如500ms）造成一次伤害
      if (currentTime % 500 < 16) { // 大约每500ms触发一次
        // 根据怪物ID查找目标
        let target = null
        
        // 检查怪物
        const monster = monsters.value.find(m => m.id === effect.targetId)
        if (monster && !monster.isDead()) {
          target = monster
        }
        
        // 如果没找到怪物，检查玩家（如果毒药也可能影响玩家）
        if (!target && player.value && player.value.id === effect.targetId && !player.value.isDead) {
          target = player.value
        }
        
        if (target) {
          // 造成持续伤害
          const baseDamage = effect.damagePerTick
          const enhancedDamage = calculateEnhancedDamage(baseDamage, effect.source, 'poison_damage')
          
          let actualDamage = 0
          if (typeof target.takeDamage === 'function') {
            actualDamage = target.takeDamage(enhancedDamage)
          } else {
            // 如果目标没有takeDamage方法，直接减少血量
            target.currentHealth = Math.max(0, (target.currentHealth || target.maxHealth) - enhancedDamage)
            actualDamage = enhancedDamage
          }
          
          // 显示伤害数字
          const targetX = target.x || target.position?.x || 0
          const targetY = target.y || target.position?.y || 0
          
          showDamage(
            targetX,
            targetY,
            actualDamage,
            false
          )
          
          // 播放中毒音效
          playSound('poison_damage', 0.5)
        }
      }
      
      // 减少剩余tick数
      effect.ticksLeft--
      
      // 如果还有剩余的tick，保留这个效果
      if (effect.ticksLeft > 0) {
        updatedPoisonEffects.push(effect)
      }
    })
    
    // 更新中毒效果数组
    poisonEffects.value = updatedPoisonEffects
  }

  // 更新火墙术伤害效果
  const updateFireWallEffects = (currentTime) => {
    if (!window.fireWallRecords || window.fireWallRecords.length === 0) return
    
    const updatedFireWallRecords = []
    
    window.fireWallRecords.forEach(fireWall => {
      // 检查火墙是否还在持续时间内
      if (currentTime - fireWall.startTime < fireWall.duration) {
        // 对范围内所有怪物造成伤害
        monsters.value.forEach(monster => {
          if (monster.isDead()) return
          
          // 计算怪物到火墙中心的距离
          const dx = (monster.x || monster.position?.x || 0) - fireWall.x
          const dy = (monster.y || monster.position?.y || 0) - fireWall.y
          const distance = Math.sqrt(dx * dx + dy * dy)
          
          // 检查怪物是否在火墙范围内
          if (distance <= fireWall.radius) {
            // 对怪物造成伤害
            const baseDamage = fireWall.damage
            const enhancedDamage = calculateEnhancedDamage(baseDamage, player.value, 'firewall_damage')
            
            let actualDamage = 0
            if (typeof monster.takeDamage === 'function') {
              actualDamage = monster.takeDamage(enhancedDamage)
            } else {
              // 如果怪物没有takeDamage方法，直接减少血量
              monster.currentHealth = Math.max(0, (monster.currentHealth || monster.maxHealth) - enhancedDamage)
              actualDamage = enhancedDamage
            }
            
            // 记录怪物受伤害的时间
            fireWall.affectedMonsters.set(monster.id, currentTime)
            
            // 显示伤害数字
            const targetX = monster.x || monster.position?.x || 0
            const targetY = monster.y || monster.position?.y || 0
            
            showDamage(
              targetX,
              targetY,
              actualDamage,
              false
            )
            
            // 播放火墙伤害音效
            playSound('fire_damage', 0.6)
          } else {
            // 怪物在火墙范围外，检查是否曾经在范围内且仍在持续伤害时间内
            const lastHitTime = fireWall.affectedMonsters.get(monster.id)
            if (lastHitTime && (currentTime - lastHitTime < fireWall.lingeringDuration)) {
              // 对怪物造成离开范围后的持续伤害
              const baseDamage = fireWall.damage * 0.5 // 离开范围后伤害减半
              const enhancedDamage = calculateEnhancedDamage(baseDamage, player.value, 'firewall_lingering_damage')
              
              let actualDamage = 0
              if (typeof monster.takeDamage === 'function') {
                actualDamage = monster.takeDamage(enhancedDamage)
              } else {
                // 如果怪物没有takeDamage方法，直接减少血量
                monster.currentHealth = Math.max(0, (monster.currentHealth || monster.maxHealth) - enhancedDamage)
                actualDamage = enhancedDamage
              }
              
              // 更新最后一次伤害时间
              fireWall.affectedMonsters.set(monster.id, currentTime)
              
              // 显示伤害数字
              const targetX = monster.x || monster.position?.x || 0
              const targetY = monster.y || monster.position?.y || 0
              
              showDamage(
                targetX,
                targetY,
                actualDamage,
                false
              )
              
              // 播放火墙伤害音效
              playSound('fire_damage', 0.6)
            }
          }
        })
        
        // 保留这个火墙记录
        updatedFireWallRecords.push(fireWall)
      } else {
        // 火墙持续时间结束，移除记录
        console.log(`火墙术持续时间结束: ${fireWall.id}`)
      }
    })
    
    // 更新全局火墙记录数组
    window.fireWallRecords = updatedFireWallRecords
  }

  // 生命和魔力恢复
  const regenerateHealthAndMana = () => {
    if (!player.value || player.value.isDead()) return
    
    // 基础恢复量：每秒恢复最大生命值和魔力值的1%
    const baseHealthRegen = player.value.maxHealth * 0.01
    const baseManaRegen = player.value.maxMana * 0.01
    
    // 检查玩家装备中是否有恢复类技能石和装备属性
    let healthRegenBonus = 0
    let manaRegenBonus = 0
    
    if (playerEquipment.value) {
      // 遍历所有装备的插槽
      const equipment = Object.values(playerEquipment.value).filter(item => item !== null)
      
      for (const equip of equipment) {
        if (equip) {
          // 检查装备属性中的恢复词条
          if (equip.properties) {
            for (const prop of equip.properties) {
              if (prop.name === '生命恢复速度提高率' && prop.value) {
                // 装备上的生命恢复速度提高属性
                healthRegenBonus += baseHealthRegen * (prop.value / 100) // 转换为百分比
              } else if (prop.name === '魔法恢复速度提高率' && prop.value) {
                // 装备上的魔法恢复速度提高属性
                manaRegenBonus += baseManaRegen * (prop.value / 100) // 转换为百分比
              }
            }
          }
          
          // 检查装备的插槽中是否有恢复类技能石
          if (equip.sockets) {
            for (const socket of equip.sockets) {
              if (socket) {
                // 查找库存中的技能石
                const skillStone = typeof socket === 'string' ?
                  playerInventory.value.find(i => i?.id === socket) : socket
                  
                if (skillStone) {
                  if (skillStone.name === '每秒生命恢复速度') {
                    // 每秒生命恢复速度技能石，增加基础恢复量的50%
                    healthRegenBonus += baseHealthRegen * 0.5
                  } else if (skillStone.name === '每秒魔力恢复速度') {
                    // 每秒魔力恢复速度技能石，增加基础恢复量的50%
                    manaRegenBonus += baseManaRegen * 0.5
                  }
                }
              }
            }
          }
        }
      }
    }
    
    // 应用恢复
    if (player.value.currentHealth < player.value.maxHealth) {
      const totalHealthRegen = baseHealthRegen + healthRegenBonus
      player.value.currentHealth = Math.min(player.value.maxHealth, player.value.currentHealth + totalHealthRegen)
    }
    
    if (player.value.currentMana < player.value.maxMana) {
      const totalManaRegen = baseManaRegen + manaRegenBonus
      player.value.currentMana = Math.min(player.value.maxMana, player.value.currentMana + totalManaRegen)
    }
  }

  // 更新空间音效效果
  const updateSpatialAudio = () => {
    if (!player.value || !soundSystem.value) return
    
    const playerX = player.value.x || player.value.position?.x || 400
    const playerY = player.value.y || player.value.position?.y || 300
    
    // 根据玩家位置调整环境音效
    // 这里可以实现基于位置的音效调整逻辑
    // 例如，根据玩家靠近某些区域增加特定音效
    const normalizedX = Math.min(1, playerX / 800) // 假设游戏宽度为800
    const normalizedY = Math.min(1, playerY / 600) // 假设游戏高度为600
    
    // 基于位置的环境音效调整
    // 这里可以添加更复杂的空间音效逻辑
  }
  
  // 移动玩家
   const movePlayer = (x, y) => {
    if (!player.value || player.value.isDead()) return
    
    // 验证输入
    if (isNaN(x) || isNaN(y)) {
      console.warn('movePlayer收到NaN参数，忽略:', x, y)
      return
    }
    
    // 检查与障碍物的碰撞
    if (checkObstacleCollision(x, y)) {
      console.log('玩家移动到障碍物位置，忽略:', x, y)
      // 播放障碍物碰撞音效
      if (soundSystem.value) {
        soundSystem.value.playSound('obstacle_collision', 0.5)
      }
      return
    }
    
    // 确保position对象存在
    if (!player.value.position) {
      player.value.position = { x: 400, y: 300 }
    }
    
    player.value.position.x = x
    player.value.position.y = y
    player.value.x = x
    player.value.y = y
    
    console.log('玩家移动到:', x, y)
  }
  
  // 初始化游戏世界
  const initializeGameWorld = () => {
    if (isInitialized.value) return
    
    // 初始化战斗系统
    combatSystem.value = new CombatSystem()
    
    // 初始化音效系统
    initializeSoundSystem()
    
    // 初始化障碍物
    initializeObstacles()
    
    // 标记为已初始化
    isInitialized.value = true
    
    console.log('Game world initialized successfully')
  }
  
  // 初始化障碍物
  const initializeObstacles = () => {
    obstacles.value = []
    
    // 随机生成障碍物 - 只保留树木
    const obstacleCount = 10 // 生成10个随机障碍物（减少数量以改善游戏体验）
    const obstacleTypes = ['tree'] // 只保留树木
    const obstacleIcons = {
      'tree': '🌳'
    }
    
    for (let i = 0; i < obstacleCount; i++) {
      // 随机选择障碍物类型（始终是树）
      const type = obstacleTypes[0]
      
      // 随机生成位置（限制在底部区域，模拟地面生长的树木）
      let x, y
      // 避开中央区域（玩家起始位置附近）并限制在底部区域
      do {
        x = Math.random() * (800 - 100) + 50 // 屏幕宽度800，留出边缘
        y = 300 + Math.random() * 250 + 50 // 限制在底部300-600像素区域（从屏幕垂直中线到最底部）
      } while (
        Math.abs(x - 400) < 100 && Math.abs(y - 300) < 100 // 避开中央100x100区域
      )
      
      // 随机生成尺寸
      let baseWidth, baseHeight
      switch(type) {
        case 'tree':
          baseWidth = 50 + Math.random() * 40  // 50-90 (更大)
          baseHeight = 70 + Math.random() * 50 // 70-120 (更大)
          break
      }
      
      obstacles.value.push({
        id: `obstacle_${Date.now()}_${i}`,
        type: type,
        x: x,
        y: y,
        width: baseWidth,
        height: baseHeight,
        icon: obstacleIcons[type]
      })
    }
    
    console.log('障碍物初始化完成，共生成', obstacles.value.length, '个障碍物')
  }
  
  // 创建技能特效
  const createSkillEffect = (skillName, x, y, target = null, source = null) => {
    const effectConfig = getSkillEffectConfig(skillName)
    
    const effect = {
      id: `effect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: skillName,
      type: effectConfig.type,
      x: x,
      y: y,
      target: target,
      source: source, // 存储前一个怪物的信息
      startTime: Date.now(),
      duration: effectConfig.duration,
      icon: effectConfig.icon,
      color: effectConfig.color,
      size: effectConfig.size,
      animation: effectConfig.animation
    }
    
    skillEffects.value.push(effect)
    return effect
  }
  
  // 获取技能特效配置
  const getSkillEffectConfig = (skillName) => {
    const configs = {
      // 魔法技能特效
      '火墙术': {
        type: 'area',
        duration: 5000,
        icon: '🔥',
        color: '#ff4444',
        size: 100,
        animation: 'pulse'
      },
      '冰墙术': {
        type: 'area',
        duration: 8000,
        icon: '🧱',
        color: '#44aaff',
        size: 100,
        animation: 'static'
      },
      '闪电链': {
        type: 'chain',
        duration: 1500,
        icon: '⚡',
        color: '#ffffff',
        size: 60,
        animation: 'lightning-chain'
      },
      '雷电术': {
        type: 'projectile',
        duration: 1000,
        icon: '⚡',
        color: '#ffff44',
        size: 20,
        animation: 'lightning'
      },
      '傀儡术': {
        type: 'summon',
        duration: 500,
        icon: '🎭',
        color: '#8844ff',
        size: 60,
        animation: 'summon'
      },
      '奴役术': {
        type: 'charm',
        duration: 20000,
        icon: '👹',
        color: '#ff8844',
        size: 50,
        animation: 'charm'
      },
      // 近战技能特效
      '重击': {
        type: 'impact',
        duration: 500,
        icon: '⚔️',
        color: '#ffaa44',
        size: 40,
        animation: 'impact'
      },
      '狂击': {
        type: 'combo',
        duration: 800,
        icon: '🗡️',
        color: '#ff4444',
        size: 30,
        animation: 'combo'
      },
      '多重攻击': {
        type: 'multi',
        duration: 1000,
        icon: '🪓',
        color: '#ffaaff',
        size: 60,
        animation: 'multi'
      },
      // 远战技能特效
      '风箭': {
        type: 'projectile',
        duration: 1000,
        icon: '🏹',
        color: '#44ffaa',
        size: 20,
        animation: 'arrow'
      },
      '毒箭': {
        type: 'projectile',
        duration: 1000,
        icon: '☠️',
        color: '#44ff44',
        size: 20,
        animation: 'poison'
      },
      // 光环技能特效 - 类似复活光环效果，持续发光
      '属性光环': {
        type: 'aura',
        duration: 0,
        icon: '✨',
        color: '#ffffff',
        size: 200,
        animation: 'pulse'
      },
      '攻击光环': {
        type: 'aura',
        duration: 0,
        icon: '⚔️',
        color: '#ffaa44',
        size: 200,
        animation: 'pulse'
      },
      '吸血光环': {
        type: 'aura',
        duration: 0,
        icon: '🩸',
        color: '#ff4444',
        size: 60,
        animation: 'pulse'
      },
      '吸魔光环': {
        type: 'aura',
        duration: 0,
        icon: '💠',
        color: '#44aaff',
        size: 60,
        animation: 'pulse'
      },
      '减速光环': {
        type: 'aura',
        duration: 0,
        icon: '🐌',
        color: '#44aaff',
        size: 60,
        animation: 'pulse'
      },
      '施法速度光环': {
        type: 'aura',
        duration: 0,
        icon: '🪄',
        color: '#8844ff',
        size: 60,
        animation: 'pulse'
      },
      '范围光环': {
        type: 'aura',
        duration: 0,
        icon: '📡',
        color: '#44ffaa',
        size: 60,
        animation: 'pulse'
      },
      '减速光环': {
        type: 'aura',
        duration: 0,
        icon: '🐌',
        color: '#44aaff',
        size: 60,
        animation: 'pulse'
      },
      '减生命恢复光环': {
        type: 'aura',
        duration: 0,
        icon: '💔',
        color: '#ff4444',
        size: 60,
        animation: 'pulse'
      }
    }
    
    return configs[skillName] || {
      type: 'default',
      duration: 500,
      icon: '✨',
      color: '#ffffff',
      size: 30,
      animation: 'default'
    }
  }
  
  // 更新技能特效
  const updateSkillEffects = () => {
    const currentTime = Date.now()
    skillEffects.value = skillEffects.value.filter(effect => {
      // 对于duration为0的特效（如光环），视为永久持续
      const isPermanent = effect.duration === 0
      const isActive = isPermanent || (currentTime - effect.startTime < effect.duration)
      
      // 特殊处理冰墙术效果
      if (isActive && effect.name === '冰墙术') {
        // 检查冰墙范围内的怪物
        const iceWallX = effect.x
        const iceWallY = effect.y
        const iceWallRadius = effect.size || 100
        
        monsters.value.forEach(monster => {
          if (!monster.isDead()) {
            const monsterX = monster.x || monster.position?.x || 0
            const monsterY = monster.y || monster.position?.y || 0
            
            const distance = Math.sqrt(
              Math.pow(monsterX - iceWallX, 2) +
              Math.pow(monsterY - iceWallY, 2)
            )
            
            if (distance <= iceWallRadius) {
              // 应用减速效果
              if (!monster.iceWallSlow) {
                monster.iceWallSlow = true
                monster.originalSpeed = monster.speed || 1.0
                monster.speed = (monster.originalSpeed || 1.0) * 0.5 // 减速50%
                console.log(`怪物 ${monster.type} 进入冰墙范围，速度降低50%`)
              }
              
              // 应用持续伤害（每1秒）
              if (!monster.lastIceWallDamage || currentTime - monster.lastIceWallDamage >= 1000) {
                const iceDamage = 5 // 冰墙持续伤害
                const actualDamage = typeof monster.takeDamage === 'function' ?
                  monster.takeDamage(iceDamage) :
                  (monster.currentHealth = Math.max(0, (monster.currentHealth || 0) - iceDamage))
                
                if (actualDamage > 0) {
                  showDamage(
                    monsterX,
                    monsterY,
                    actualDamage,
                    false
                  )
                  console.log(`冰墙对怪物 ${monster.type} 造成 ${actualDamage} 点持续伤害`)
                }
                
                monster.lastIceWallDamage = currentTime
              }
            } else if (monster.iceWallSlow) {
              // 怪物离开冰墙范围，恢复速度
              monster.speed = monster.originalSpeed || 1.0
              monster.iceWallSlow = false
              console.log(`怪物 ${monster.type} 离开冰墙范围，速度恢复正常`)
            }
          }
        })
      }
      
      return isActive
    })
    
    // 检查所有怪物是否离开冰墙范围
    monsters.value.forEach(monster => {
      if (monster.iceWallSlow) {
        let inIceWallRange = false
        skillEffects.value.forEach(effect => {
          if (effect.name === '冰墙术') {
            const iceWallX = effect.x
            const iceWallY = effect.y
            const iceWallRadius = effect.size || 100
            const monsterX = monster.x || monster.position?.x || 0
            const monsterY = monster.y || monster.position?.y || 0
            
            const distance = Math.sqrt(
              Math.pow(monsterX - iceWallX, 2) +
              Math.pow(monsterY - iceWallY, 2)
            )
            
            if (distance <= iceWallRadius) {
              inIceWallRange = true
            }
          }
        })
        
        if (!inIceWallRange) {
          // 怪物离开所有冰墙范围，恢复速度
          monster.speed = monster.originalSpeed || 1.0
          monster.iceWallSlow = false
          console.log(`怪物 ${monster.type} 离开所有冰墙范围，速度恢复正常`)
        }
      }
    })
  }
  
  // 清理过期特效
  const cleanupSkillEffects = () => {
    const currentTime = Date.now()
    skillEffects.value = skillEffects.value.filter(effect => {
      return currentTime - effect.startTime < effect.duration
    })
  }
  
  // 更新怪物尸体
  const updateMonsterCorpses = (currentTime) => {
    // 移除过期的尸体
    const initialCount = monsterCorpses.value.length
    monsterCorpses.value = monsterCorpses.value.filter(corpse => {
      return currentTime < corpse.despawnTime
    })
    const removedCount = initialCount - monsterCorpses.value.length
    if (removedCount > 0) {
      console.log(`移除了 ${removedCount} 个过期尸体`)
    }
  }
  
  // 更新宠物
  const updatePets = (currentTime) => {
    if (!pets.value || pets.value.length === 0) return
    
    const updatedPets = []
    
    pets.value.forEach(pet => {
      // 检查宠物是否过期
      if (currentTime - pet.spawnTime > (pet.duration || 30000)) {
        console.log(`宠物 ${pet.type} 过期消失`)
        return
      }
      
      // 检查宠物是否死亡
      if (pet.isDead && pet.isDead()) {
        console.log(`宠物 ${pet.type} 死亡`)
        return
      }
      
      // 宠物AI逻辑
      if (player.value) {
        // 首先寻找并攻击怪物
        let nearestMonster = null
        let minDistance = Infinity
        
        monsters.value.forEach(monster => {
          // 检查怪物是否死亡
          if (typeof monster.isDead === 'function' && monster.isDead()) return
          if (!monster.isDead && (monster.currentHealth || 0) <= 0) return
          
          const distance = Math.sqrt(
            Math.pow(pet.x - monster.x, 2) +
            Math.pow(pet.y - monster.y, 2)
          )
          
          if (distance < minDistance && distance <= pet.detectionRange) {
            minDistance = distance
            nearestMonster = monster
          }
        })
        
        if (nearestMonster) {
          // 向怪物移动
          const distanceToMonster = Math.sqrt(
            Math.pow(nearestMonster.x - pet.x, 2) +
            Math.pow(nearestMonster.y - pet.y, 2)
          )
          
          if (distanceToMonster > pet.attackRange) {
            // 向怪物移动
            const dx = nearestMonster.x - pet.x
            const dy = nearestMonster.y - pet.y
            const distance = Math.sqrt(dx * dx + dy * dy)
            if (distance > 0) {
              pet.x += (dx / distance) * pet.speed
              pet.y += (dy / distance) * pet.speed
              pet.position.x = pet.x
              pet.position.y = pet.y
            }
          } else if (currentTime - pet.lastAttackTime >= pet.attackCooldown) {
            // 攻击怪物
            const damage = pet.attack(nearestMonster)
            showDamage(
              nearestMonster.x,
              nearestMonster.y,
              damage,
              false
            )
            pet.lastAttackTime = currentTime
            console.log(`宠物 ${pet.type} 攻击了 ${nearestMonster.type}，造成 ${damage} 点伤害`)
          }
        } else {
          // 没有怪物时跟随玩家
          const distanceToPlayer = Math.sqrt(
            Math.pow(player.value.x - pet.x, 2) +
            Math.pow(player.value.y - pet.y, 2)
          )
          
          const followDistance = 100
          if (distanceToPlayer > followDistance) {
            // 向玩家移动
            const dx = player.value.x - pet.x
            const dy = player.value.y - pet.y
            const distance = Math.sqrt(dx * dx + dy * dy)
            if (distance > 0) {
              pet.x += (dx / distance) * pet.speed
              pet.y += (dy / distance) * pet.speed
              pet.position.x = pet.x
              pet.position.y = pet.y
            }
          }
        }
      }
      
      updatedPets.push(pet)
    })
    
    pets.value = updatedPets
  }
  
  // 检查与障碍物的碰撞
  const checkObstacleCollision = (x, y, radius = 20) => {
    for (const obstacle of obstacles.value) {
      // 不同类型的障碍物有不同的碰撞体积
      let effectiveWidth, effectiveHeight
      switch(obstacle.type) {
        case 'tree':
          // 树木有较小的有效碰撞体积，模拟树干周围的空隙
          effectiveWidth = obstacle.width * 0.6
          effectiveHeight = obstacle.height * 0.6
          break
        case 'rock':
          // 岩石有较大的有效碰撞体积
          effectiveWidth = obstacle.width * 0.9
          effectiveHeight = obstacle.height * 0.9
          break
        case 'bush':
          // 灌木有较小的有效碰撞体积，可以穿过
          effectiveWidth = obstacle.width * 0.4
          effectiveHeight = obstacle.height * 0.4
          break
        default:
          effectiveWidth = obstacle.width * 0.7
          effectiveHeight = obstacle.height * 0.7
      }

      const distanceX = Math.abs(x - (obstacle.x + obstacle.width / 2))
      const distanceY = Math.abs(y - (obstacle.y + obstacle.height / 2))

      if (distanceX <= (effectiveWidth / 2 + radius) && 
          distanceY <= (effectiveHeight / 2 + radius)) {
        // 对于灌木，随机决定是否真正阻挡（50%概率可以通过）
        if (obstacle.type === 'bush' && Math.random() < 0.5) {
          continue
        }
        return true
      }
    }
    return false
  }

  // 检查两个点之间是否有障碍物阻挡
  const checkLineOfSight = (x1, y1, x2, y2) => {
    // 使用线段与矩形碰撞检测算法
    for (const obstacle of obstacles.value) {
      const rectLeft = obstacle.x
      const rectRight = obstacle.x + obstacle.width
      const rectTop = obstacle.y
      const rectBottom = obstacle.y + obstacle.height

      // 检查线段是否与矩形相交
      if (lineIntersectsRect(x1, y1, x2, y2, rectLeft, rectTop, rectRight, rectBottom)) {
        return true
      }
    }
    return false
  }

  // 检查线段是否与矩形相交
  const lineIntersectsRect = (x1, y1, x2, y2, rectLeft, rectTop, rectRight, rectBottom) => {
    // 检查线段的两个端点是否在矩形内
    if (pointInRect(x1, y1, rectLeft, rectTop, rectRight, rectBottom) ||
        pointInRect(x2, y2, rectLeft, rectTop, rectRight, rectBottom)) {
      return true
    }

    // 检查线段是否与矩形的四条边相交
    const edges = [
      // 上边
      { x1: rectLeft, y1: rectTop, x2: rectRight, y2: rectTop },
      // 下边
      { x1: rectLeft, y1: rectBottom, x2: rectRight, y2: rectBottom },
      // 左边
      { x1: rectLeft, y1: rectTop, x2: rectLeft, y2: rectBottom },
      // 右边
      { x1: rectRight, y1: rectTop, x2: rectRight, y2: rectBottom }
    ]

    for (const edge of edges) {
      if (lineSegmentsIntersect(x1, y1, x2, y2, edge.x1, edge.y1, edge.x2, edge.y2)) {
        return true
      }
    }

    return false
  }

  // 检查点是否在矩形内
  const pointInRect = (x, y, rectLeft, rectTop, rectRight, rectBottom) => {
    return x >= rectLeft && x <= rectRight && y >= rectTop && y <= rectBottom
  }

  // 检查两条线段是否相交
  const lineSegmentsIntersect = (x1, y1, x2, y2, x3, y3, x4, y4) => {
    const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1)
    if (denom === 0) {
      return false
    }

    const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom
    const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom

    return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1
  }
  
  // 获取最近的怪物,需要修改位鼠标左边附近的
  const getNearestMonster = (skill = null) => {
    console.log('getNearestMonster')
    if (!player.value || !monsters.value || monsters.value.length === 0) return null
    
    let nearest = null
    let minDistance = Infinity
    
    let x = mouseX.value;
    let y = mouseY.value;
  // let x = player.value.x;
  // let y = player.value.y;

    // 计算最大距离限制
    let maxDistance = Infinity
    if (skill) {
      if (skill.name === '重击') {
        maxDistance = (skill.range || 50) * 3
      } else if (skill.name === '狂击') {
        maxDistance = (skill.range || 50) * 6
      }
    }

    monsters.value.forEach(monster => {
      if (monster.isDead()) return
      
      const distance = Math.sqrt(
        Math.pow(x - monster.x, 2) +
        Math.pow(y - monster.y, 2)
      )
      
      // 检查是否在最大距离限制内
      if (distance <= maxDistance && distance < minDistance) {
        // 检查玩家和怪物之间是否有障碍物阻挡
        const playerX = player.value.position?.x ?? player.value.x ?? 400
        const playerY = player.value.position?.y ?? player.value.y ?? 300
        
        if (!checkLineOfSight(playerX, playerY, monster.x, monster.y)) {
          minDistance = distance
          nearest = monster
        }
      }
    })
    
    return nearest
  }
  
  // 显示伤害数字
  const showDamage = (x, y, damage, isCrit = false) => {
    let damageText = ''
    
    if (typeof damage === 'number') {
      if (damage <= 0) {
        damageText = 'MISS'
      } else {
        damageText = Math.floor(damage).toString()
      }
    } else {
      damageText = damage.toString()
    }
    
    const damageObj = {
      id: `damage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      x: x || 0,
      y: (y || 0) - 30,
      text: damageText,
      value: damage,
      isCrit: isCrit
    }
    
    damageNumbers.value.push(damageObj)
    
    // 1秒后移除伤害数字
    setTimeout(() => {
      const index = damageNumbers.value.findIndex(d => d.id === damageObj.id)
      if (index > -1) {
        damageNumbers.value.splice(index, 1)
      }
    }, 1000)
  }
  
  // 执行普通攻击（无目标）
  const performNormalAttack = () => {
    if (!player.value || player.value.isDead() || !combatSystem.value) return
    
    const target = getNearestMonster()
    if (target && !target.isDead()) {
    console.log('=== performNormalAttack ===')
      performNormalAttackToMonster(target)
    }
  }
  
  // 执行普通攻击到指定怪物
  const performNormalAttackToMonster = (monster) => {
    console.log('[m]',monster)
    if (!player.value || player.value.isDead() || !monster || monster.isDead()) return
    if (!combatSystem.value) return
    
    playSound('attack')
    console.log('=== ATTACK DEBUG ===')
    console.log('Performing normal attack on monster:', monster.type)
    console.log('Player HP:', player.value.currentHealth, '/', player.value.maxHealth)
    console.log('Monster HP:', monster.currentHealth, '/', monster.maxHealth)
    
    console.log('...........................:')
    // 计算伤害
    const damage = combatSystem.value.calculateNormalAttackDamage(player.value)
    
    // 应用伤害
    const actualDamage = monster.takeDamage(damage)
    
    // 显示伤害数字
    const isCrit = damage > actualDamage
    showDamage(
      monster.x,
      monster.y,
      actualDamage,
      isCrit
    )
    
    // 检查玩家是否有吸血光环效果并应用吸血
    if (player.value && playerEquipment.value) {
      // 检查所有装备的技能石，寻找吸血光环效果
      const equipment = Object.values(playerEquipment.value).filter(item => item !== null)
      
      let totalLifeStealRate = 0
      let totalManaStealRate = 0
      
      for (const equip of equipment) {
        if (equip && equip.sockets) {
          for (const socket of equip.sockets) {
            if (socket) {
              const skillStone = typeof socket === 'string' ?
                playerInventory.value.find(i => i?.id === socket) : socket
              if (skillStone && skillStone.name === '吸血光环') {
                totalLifeStealRate += 0.1  // 10%吸血
              } else if (skillStone && skillStone.name === '吸魔光环') {
                totalManaStealRate += 0.05  // 5%吸魔
              }
            }
          }
        }
      }
      
      // 应用吸血效果
      if (totalLifeStealRate > 0 && player.value.currentHealth < player.value.maxHealth) {
        const lifeStealAmount = Math.min(actualDamage * totalLifeStealRate, player.value.maxHealth - player.value.currentHealth)
        player.value.currentHealth = Math.min(player.value.maxHealth, player.value.currentHealth + lifeStealAmount)
        
        // 显示吸血效果
        showDamage(monster.x, monster.y, Math.round(lifeStealAmount), true) // true 表示治疗效果
      }
      
      // 应用吸魔效果
      if (totalManaStealRate > 0 && player.value.currentMana < player.value.maxMana) {
        const manaStealAmount = Math.min(actualDamage * totalManaStealRate, player.value.maxMana - player.value.currentMana)
        player.value.currentMana = Math.min(player.value.maxMana, player.value.currentMana + manaStealAmount)
      }
    }
    
    console.log('Damage dealt:', actualDamage)
    console.log('Monster HP after:', monster.currentHealth, '/', monster.maxHealth)
    console.log('=== END ATTACK DEBUG ===')
  }
  
    // 使用技能
  const useSkill = (slotIndex, target = null, mousePos = null) => {
    console.log('=== USE SKILL START ===')
    console.log('useSkill调用时player.value:', player.value)
    console.log('useSkill调用时player.value.x:', player.value?.x, 'player.value.y:', player.value?.y)
    console.log('useSkill调用时player.value.position:', player.value?.position)
    console.log('useSkill调用时mousePos:', mousePos)
    
    if (!player.value || player.value.isDead()) {
      console.log('玩家不存在或已死亡')
      return
    }
  
    const skill = skillBarSlots.value[slotIndex]
    if (!skill) {
      console.log('技能不存在')
      return
    }
  
    // 检查冷却时间
    const currentTime = Date.now()
    if (skill.lastUsedTime && currentTime - skill.lastUsedTime < skill.cooldown) {
      console.log('Skill is on cooldown:', skill.name)
      return
    }
    
    // 同时检查skillCooldowns
    if (skillCooldowns.value.has(skill.id) && skillCooldowns.value.get(skill.id) > 0) {
      console.log('Skill is on cooldown (from skillCooldowns):', skill.name)
      return
    }

    console.log('Using skill:', skill.name, 'at slot', slotIndex)

    // 检查魔力是否足够
    const manaCost = skill.manaCost || 0
    if (player.value.currentMana < manaCost) {
      console.log('Not enough mana to use skill:', skill.name, 'Current mana:', player.value.currentMana, 'Required:', manaCost)
      return
    }

    // 消耗魔力
    player.value.currentMana = Math.max(0, player.value.currentMana - manaCost)
    console.log('Consumed mana:', manaCost, 'Remaining mana:', player.value.currentMana)

    // 获取安全的玩家位置
    const safePlayerX = player.value.position?.x ?? player.value.x ?? 400
    const safePlayerY = player.value.position?.y ?? player.value.y ?? 300
    
    // 确保玩家位置不会是NaN
    if (isNaN(safePlayerX) || isNaN(safePlayerY)) {
      console.error('玩家位置是NaN！强制重置为默认值')
      player.value.x = 400
      player.value.y = 300
      player.value.position = { x: 400, y: 300 }
      return
    }

    // 同步玩家位置到x/y属性
    player.value.x = safePlayerX
    player.value.y = safePlayerY
    
    console.log('安全玩家位置:', safePlayerX, safePlayerY)

    const enhancedSkill = calculateEnhancedSkill(skill, skill.sourceItem)
    console.log('Enhanced skill damage:', enhancedSkill.damage, '(base:', skill.damage + ')')

    // 投射物技能：火球术、冰球术、雷电术、闪电链、风箭、毒箭
    const projectileSkills = ['火球术', '冰球术', '雷电术', '闪电链', '风箭', '毒箭']
    const isProjectileSkill = projectileSkills.includes(skill.name)

    // 计算朝向鼠标位置的角度
    let angle = 0
    if (mousePos) {
      const mouseX = mousePos.x ?? 400
      const mouseY = mousePos.y ?? 300
      console.log('计算角度 - 玩家位置:', safePlayerX, safePlayerY, '鼠标位置:', mouseX, mouseY)
      // 确保所有值都是有效的数字
      const deltaX = mouseX - safePlayerX
      const deltaY = mouseY - safePlayerY
      // 避免除以零的情况
      if (deltaX !== 0 || deltaY !== 0) {
        angle = Math.atan2(deltaY, deltaX)
      }
      console.log('计算得到的角度:', angle)
    } else if (target && !target.isDead()) {
      const targetX = target.x ?? target.position?.x ?? safePlayerX + 100
      const targetY = target.y ?? target.position?.y ?? safePlayerY
      const deltaX = targetX - safePlayerX
      const deltaY = targetY - safePlayerY
      if (deltaX !== 0 || deltaY !== 0) {
        angle = Math.atan2(deltaY, deltaX)
      }
    }

    if (isProjectileSkill) {
      // 根据技能类型播放不同音效
      if (skill.name === '雷电术' || skill.name === '闪电链') {
        playSound('lightning')
      } else if (skill.name === '火球术') {
        playSound('fireball')
      } else if (skill.name === '冰球术') {
        playSound('iceball')
      } else {
        playSound('skill')
      }
      // 创建投射物
      const projectileCount = Math.floor(enhancedSkill.projectileCount || 1)
      let damage = enhancedSkill.damage || 20
      
      // 闪电链伤害比闪电伤害高出50%
      if (skill.name === '闪电链') {
        damage *= 1.5
      }
      
      console.log('=== 创建投射物前检查 ===')
      console.log('Player.value:', player.value)
      console.log('安全玩家位置:', safePlayerX, safePlayerY)
      console.log('angle:', angle)
      console.log('isNaN(angle):', isNaN(angle))
      
      // 再次验证玩家位置
      if (isNaN(safePlayerX) || isNaN(safePlayerY)) {
        console.error('创建投射物前玩家位置是NaN！取消技能')
        return
      }
      
      if (isNaN(angle)) {
        console.error('角度是NaN！使用默认角度0')
        angle = 0
      }
      
      // 创建技能特效
      createSkillEffect(skill.name, safePlayerX, safePlayerY, target)
 
      for (let i = 0; i < projectileCount; i++) {
        // 如果有多个投射物，计算扇形发射角度
        const spread = 0.3 // 扇形角度范围
        const finalAngle = angle + (i - (projectileCount - 1) / 2) * spread / projectileCount
        
        // 验证最终角度
        const safeAngle = isNaN(finalAngle) ? 0 : finalAngle
        console.log(`投射物 ${i} 角度:`, safeAngle)
 
        const projectile = {
          id: `projectile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: skill.name,
          x: safePlayerX,
          y: safePlayerY,
          damage: damage,
          speed: 12,
          radius: 10,
          angle: safeAngle,
          target: target,
          owner: player.value, // 设置投射物拥有者
          icon: getProjectileIcon(skill.name)
        }
        
        // 验证投射物创建
        if (isNaN(projectile.x) || isNaN(projectile.y) || isNaN(projectile.angle)) {
          console.error('创建的投射物包含NaN！', projectile)
          continue
        }
        
        console.log('投射物已创建:', projectile.id, '图标:', projectile.icon, 'x:', projectile.x, 'y:', projectile.y, '速度:', projectile.speed, '角度:', projectile.angle)
        projectiles.value.push(projectile)
      }
 
      console.log('投射物技能发射完成，当前投射物数量:', projectiles.value.length)
      // 更新冷却时间
      skill.lastUsedTime = currentTime
      skillCooldowns.value.set(skill.id, skill.cooldown)
      console.log('技能冷却时间已设置:', skill.name, '冷却毫秒:', skill.cooldown)
      return
    }

    // 特殊处理傀儡术
    if (skill.name === '傀儡术') {
      // 播放技能音效
      if (skill.type === '近战类') {
        playSound('sword')
      } else {
        playSound('skill')
      }
      
      // 计算召唤物数量
      const skillLevel = skill.level || 1
      const baseMinions = enhancedSkill.minions || 1
      const minionsPerLevel = enhancedSkill.minionsPerLevel || 1
      const maxMinions = baseMinions + (skillLevel - 1) * minionsPerLevel
      console.log(`傀儡术等级: ${skillLevel}, 最大召唤物数量: ${maxMinions}`)
      
      // 查找所有范围内的尸体
      const playerX = safePlayerX
      const playerY = safePlayerY
      const skillRange = enhancedSkill.range || 150 // 使用默认范围150
      
      const availableCorpses = []
      monsterCorpses.value.forEach(corpse => {
        const distance = Math.sqrt(
          Math.pow(playerX - corpse.x, 2) +
          Math.pow(playerY - corpse.y, 2)
        )
        
        if (distance <= skillRange) {
          availableCorpses.push({ corpse, distance })
        }
      })
      
      // 按距离排序，优先使用最近的尸体
      availableCorpses.sort((a, b) => a.distance - b.distance)
      
      if (availableCorpses.length === 0) {
        console.log('No corpse found for puppet skill')
        return
      }
      
      // 生成召唤物
      const summonedCount = Math.min(maxMinions, availableCorpses.length)
      console.log(`找到 ${availableCorpses.length} 个尸体，将召唤 ${summonedCount} 个傀儡`)
      
      for (let i = 0; i < summonedCount; i++) {
        const { corpse } = availableCorpses[i]
        
        // 创建技能特效
        createSkillEffect(skill.name, corpse.x, corpse.y, null)
        
        // 从尸体数组中移除
        const corpseIndex = monsterCorpses.value.findIndex(c => c.id === corpse.id)
        if (corpseIndex > -1) {
          monsterCorpses.value.splice(corpseIndex, 1)
        }
        
        // 创建宠物
        const pet = {
          id: `pet_${Date.now()}_${Math.random().toString(36).substr(2, 9)}_${i}`,
          type: corpse.monsterType,
          isBoss: corpse.isBoss,
          x: corpse.x,
          y: corpse.y,
          position: { x: corpse.x, y: corpse.y },
          maxHealth: corpse.isBoss ? 500 : 100,
          currentHealth: corpse.isBoss ? 500 : 100,
          strength: corpse.isBoss ? 20 : 10,
          intelligence: corpse.isBoss ? 15 : 5,
          agility: corpse.isBoss ? 10 : 8,
          armor: corpse.isBoss ? 10 : 3,
          speed: 1.2, // 增加移动速度
          attackRange: 100, // 增加攻击范围
          detectionRange: 200, // 增加怪物检测范围
          attackSpeed: 1.0,
          lastAttackTime: 0,
          attackCooldown: 1000, // 减少攻击冷却时间
          avatar: corpse.avatar || '👹',
          isPet: true,
          master: player.value,
          spawnTime: currentTime,
          duration: enhancedSkill.duration || 30000 // 30秒持续时间
        }
        
        // 添加isDead方法
        pet.isDead = function() {
          return this.currentHealth <= 0
        }
        
        // 添加takeDamage方法
        pet.takeDamage = function(damage) {
          const actualDamage = Math.max(0, damage - this.armor)
          this.currentHealth = Math.max(0, this.currentHealth - actualDamage)
          return actualDamage
        }
        
        // 添加attack方法
        pet.attack = function(target) {
          const damage = this.strength * 2
          const actualDamage = target.takeDamage(damage)
          
          // 记录对怪物的攻击，用于仇恨系统
          if (target && target.id) {
            if (!this.lastAttackOnMonster) {
              this.lastAttackOnMonster = {}
            }
            this.lastAttackOnMonster.monsterId = target.id
            this.lastAttackOnMonster.damage = actualDamage
            this.lastAttackOnMonster.time = Date.now()
          }
          
          return actualDamage
        }
        
        // 添加getDistanceTo方法
        pet.getDistanceTo = function(target) {
          const dx = target.x - this.x
          const dy = target.y - this.y
          return Math.sqrt(dx * dx + dy * dy)
        }
        
        pets.value.push(pet)
        console.log(`成功复活 ${pet.type} 为宠物 (${i+1}/${summonedCount})`)
      }
      
      // 更新冷却时间
      skill.lastUsedTime = currentTime
      skillCooldowns.value.set(skill.id, skill.cooldown)
      console.log('技能冷却时间已设置:', skill.name, '冷却毫秒:', skill.cooldown)
      return
    }

    // 特殊处理狂击技能
    if (skill.name === '狂击') {
      // 播放技能音效
      if (skill.type === '近战类') {
        playSound('sword')
      } else {
        playSound('skill')
      }
      
      // 如果没有指定目标，使用最近的怪物
      if (!target) {
        target = getNearestMonster(skill)
      }

      // 检查目标是否有效
      if (!target) {
        console.log('No valid target for skill')
        return
      }

      // 检查目标是否已死亡（安全检查）
      if (typeof target.isDead === 'function' ? target.isDead() : (target.currentHealth || 0) <= 0) {
        console.log('Target is dead')
        return
      }
      
      const hitCount = enhancedSkill.hitCount || 4
      const damagePerHit = enhancedSkill.damage || 11
      let totalDamage = 0
      
      // 执行多次攻击
      for (let i = 0; i < hitCount; i++) {
        // 延迟创建特效和造成伤害，模拟连击效果
        setTimeout(() => {
          const targetX = target.x || target.position?.x || 0
          const targetY = target.y || target.position?.y || 0
          
          // 创建技能特效
          createSkillEffect(skill.name, targetX, targetY, target)
          
          // 造成伤害
          const actualDamage = typeof target.takeDamage === 'function' ?
            target.takeDamage(damagePerHit) :
            (target.currentHealth = Math.max(0, (target.currentHealth || 0) - damagePerHit))
          
          totalDamage += actualDamage
          
          showDamage(
            targetX,
            targetY,
            actualDamage,
            false
          )
          
          // 检查玩家是否有吸血光环效果并应用吸血
          if (player.value && playerEquipment.value) {
            // 检查所有装备的技能石，寻找吸血光环效果
            const equipment = Object.values(playerEquipment.value).filter(item => item !== null)
            
            let totalLifeStealRate = 0
            let totalManaStealRate = 0
            
            for (const equip of equipment) {
              if (equip && equip.sockets) {
                for (const socket of equip.sockets) {
                  if (socket) {
                    const skillStone = typeof socket === 'string' ?
                      playerInventory.value.find(i => i?.id === socket) : socket
                    if (skillStone && skillStone.name === '吸血光环') {
                      totalLifeStealRate += 0.1  // 10%吸血
                    } else if (skillStone && skillStone.name === '吸魔光环') {
                      totalManaStealRate += 0.05  // 5%吸魔
                    }
                  }
                }
              }
            }
            
            // 应用吸血效果
            if (totalLifeStealRate > 0 && player.value.currentHealth < player.value.maxHealth) {
              const lifeStealAmount = Math.min(actualDamage * totalLifeStealRate, player.value.maxHealth - player.value.currentHealth)
              player.value.currentHealth = Math.min(player.value.maxHealth, player.value.currentHealth + lifeStealAmount)
              
              // 显示吸血效果
              showDamage(targetX, targetY, Math.round(lifeStealAmount), true) // true 表示治疗效果
            }
            
            // 应用吸魔效果
            if (totalManaStealRate > 0 && player.value.currentMana < player.value.maxMana) {
              const manaStealAmount = Math.min(actualDamage * totalManaStealRate, player.value.maxMana - player.value.currentMana)
              player.value.currentMana = Math.min(player.value.maxMana, player.value.currentMana + manaStealAmount)
            }
          }
          
          console.log(`狂击第 ${i+1} 次伤害: ${actualDamage}`)
        }, i * 100) // 每100毫秒一次攻击
      }
      
      console.log(`狂击总伤害: ${totalDamage}`)
      
      // 更新冷却时间
      skill.lastUsedTime = currentTime
      skillCooldowns.value.set(skill.id, skill.cooldown)
      console.log('技能冷却时间已设置:', skill.name, '冷却毫秒:', skill.cooldown)
      return
    }
    
    // 特殊处理火墙术 - 创建持续伤害区域，对范围内的怪物造成高额持续伤害，
    // 并且即使怪物离开范围后仍持续造成伤害3秒
    if (skill.name === '火墙术') {
      // 播放技能音效
      playSound('fireball')
      
      // 获取鼠标位置或默认玩家位置
      const wallX = mousePos?.x || safePlayerX
      const wallY = mousePos?.y || safePlayerY
      
      // 创建火墙区域效果
      const fireWallEffect = createSkillEffect(skill.name, wallX, wallY, null)
      
      // 记录火墙伤害效果，用于处理持续伤害
      const fireWallDamageRecord = {
        id: `firewall_damage_${Date.now()}`,
        x: wallX,
        y: wallY,
        radius: enhancedSkill.range || 100, // 使用技能范围作为火墙半径
        damage: enhancedSkill.damage || 15,
        duration: 5000, // 火墙持续时间
        startTime: currentTime,
        affectedMonsters: new Map(), // 记录受伤害的怪物及其最后一次受伤时间
        lingeringDuration: 3000 // 离开范围后继续伤害3秒
      }
      
      // 将火墙伤害记录添加到全局数组
      if (!window.fireWallRecords) {
        window.fireWallRecords = []
      }
      window.fireWallRecords.push(fireWallDamageRecord)
      
      console.log(`火墙术已创建，位置(${wallX}, ${wallY})，范围: ${fireWallDamageRecord.radius}，伤害: ${fireWallDamageRecord.damage}`)
      
      // 更新冷却时间
      skill.lastUsedTime = currentTime
      skillCooldowns.value.set(skill.id, skill.cooldown)
      console.log('技能冷却时间已设置:', skill.name, '冷却毫秒:', skill.cooldown)
      return
    }
    
    // 特殊处理多重攻击技能
    if (skill.name === '多重攻击') {
      // 播放技能音效
      if (skill.type === '近战类') {
        playSound('sword')
      } else {
        playSound('skill')
      }
      
      // 计算攻击目标数量
      const skillLevel = skill.level || 1
      const baseTargetCount = 3
      const targetsPerLevel = 1
      const maxTargets = baseTargetCount + (skillLevel - 1) * targetsPerLevel
      
      // 获取玩家位置
      const playerX = safePlayerX
      const playerY = safePlayerY
      
      // 查找周围所有怪物
      const nearbyMonsters = []
      monsters.value.forEach(monster => {
        if (!monster.isDead()) {
          const distance = Math.sqrt(
            Math.pow(playerX - monster.x, 2) +
            Math.pow(playerY - monster.y, 2)
          )
          if (distance <= enhancedSkill.range || distance <= 80) {
            nearbyMonsters.push({ monster, distance })
          }
        }
      })
      
      // 按距离排序，优先攻击最近的怪物
      nearbyMonsters.sort((a, b) => a.distance - b.distance)
      
      // 选择目标数量
      const targetMonsters = nearbyMonsters.slice(0, maxTargets)
      
      if (targetMonsters.length === 0) {
        console.log('No valid targets for multi-strike skill')
        return
      }
      
      const damage = enhancedSkill.damage || 25
      let totalDamage = 0
      
      // 同时攻击多个目标
      targetMonsters.forEach(({ monster }) => {
        const targetX = monster.x || monster.position?.x || 0
        const targetY = monster.y || monster.position?.y || 0
        
        // 创建技能特效
        createSkillEffect(skill.name, targetX, targetY, monster)
        
        // 造成伤害
        const actualDamage = typeof monster.takeDamage === 'function' ?
          monster.takeDamage(damage) :
          (monster.currentHealth = Math.max(0, (monster.currentHealth || 0) - damage))
        
        totalDamage += actualDamage
        
        showDamage(
          targetX,
          targetY,
          actualDamage,
          false
        )
        
        // 如果目标是怪物，标记为被攻击
        if (monster.isMonster && typeof monster.onAttacked === 'function') {
          monster.onAttacked()
        }
        
        console.log(`多重攻击伤害: ${actualDamage} 目标: ${monster.type}`)
      })
      
      console.log(`多重攻击总伤害: ${totalDamage} 攻击目标数: ${targetMonsters.length}`)
      
      // 更新冷却时间
      skill.lastUsedTime = currentTime
      skillCooldowns.value.set(skill.id, skill.cooldown)
      console.log('技能冷却时间已设置:', skill.name, '冷却毫秒:', skill.cooldown)
      return
    }

    // 其他非投射物技能：直接伤害目标
    // 如果没有指定目标，使用最近的怪物
    if (!target) {
      target = getNearestMonster(skill)
    }

    // 检查目标是否有效
    if (!target) {
      console.log('No valid target for skill')
      return
    }

    // 检查目标是否已死亡（安全检查）
    if (typeof target.isDead === 'function' ? target.isDead() : (target.currentHealth || 0) <= 0) {
      console.log('Target is dead')
      return
    }

    // 检查技能目标和玩家之间是否有障碍物阻挡
    const targetX = target.x ?? target.position?.x ?? 0
    const targetY = target.y ?? target.position?.y ?? 0
    
    if (checkLineOfSight(safePlayerX, safePlayerY, targetX, targetY)) {
      console.log('Skill target blocked by obstacle')
      return
    }

    // 播放技能音效
    if (skill.type === '近战类') {
      playSound('sword')
    } else {
      playSound('skill')
    }

    const damage = enhancedSkill.damage || 20
    
    // 创建技能特效
    createSkillEffect(skill.name, targetX, targetY, target)

    const actualDamage = typeof target.takeDamage === 'function' ?
      target.takeDamage(damage) :
      (target.currentHealth = Math.max(0, (target.currentHealth || 0) - damage))
    
    // 如果目标是怪物，标记为被攻击
    if (target.isMonster && typeof target.onAttacked === 'function') {
      target.onAttacked()
    }

    showDamage(
      targetX,
      targetY,
      actualDamage,
      false
    )

    console.log('Skill damage dealt:', actualDamage)

    // 更新冷却时间
    skill.lastUsedTime = currentTime
    skillCooldowns.value.set(skill.id, skill.cooldown)
    console.log('技能冷却时间已设置:', skill.name, '冷却毫秒:', skill.cooldown)
  }

  // 显示怪物技能效果
  const showMonsterSkillEffect = (monster, skill, target, damage) => {
    if (!monster || !skill || !target) return
    
    // 创建技能效果对象
    const effect = {
      id: `monster_skill_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: skill.name,
      x: target.x || target.position?.x || 0,
      y: target.y || target.position?.y || 0,
      sourceX: monster.x,
      sourceY: monster.y,
      type: skill.type,
      damage: damage,
      timestamp: Date.now(),
      startTime: Date.now(), // 添加开始时间
      duration: 1000, // 设置持续时间为1秒
      size: 50, // 设置特效大小
      color: getSkillColor(skill.name), // 根据技能名称获取颜色
      icon: getSkillIcon(skill.name), // 根据技能名称获取图标
      source: 'monster' // 区分是怪物还是玩家释放的技能
    }
    
    // 添加到技能效果数组
    skillEffects.value.push(effect)
    
    // 在目标位置显示伤害数字
    showDamage(
      effect.x,
      effect.y,
      damage,
      false
    )
    
    console.log(`怪物 ${monster.type} 使用了 ${skill.name}，对目标造成 ${damage} 点伤害`)
  }

  // 玩家复活功能
  const respawnPlayer = () => {
    if (!player.value) return false;
    
    // 重置玩家状态
    player.value.currentHealth = player.value.maxHealth;
    player.value.currentMana = player.value.maxMana;
    
    // 获取当前场景的出生点，如果没有则使用默认位置
    const currentSceneInfo = getCurrentSceneInfo();
    const spawnPoint = currentSceneInfo?.spawnPoint || { x: 100, y: window.innerHeight - 100 };
    
    // 重置位置到当前场景的出生点
    player.value.x = spawnPoint.x;
    player.value.y = spawnPoint.y;
    if (player.value.position) {
      player.value.position.x = spawnPoint.x;
      player.value.position.y = spawnPoint.y;
    }
    
    // 重置其他状态
    player.value.invincible = false; // 确保无敌状态关闭
    player.value.isInvincible = false; // 兼容性处理
    
    console.log(`玩家已在场景${currentScene.value}的出生点复活`);
    return true;
  }

  // 处理道具拾取
  const pickupProp = (propIndex) => {
    const prop = props.value[propIndex]
    if (!prop) return false

    // 从列表中移除道具
    props.value.splice(propIndex, 1)
    return true
  }

  // 生成掉落道具
  const generateLoot = (monster) => {
    if (!monster) return

    // 掉落物品数量：BOSS掉落更多，减少一半
    const baseLootCount = monster.isBoss ? Math.floor(Math.random() * 3) + 2 : Math.floor(Math.random() * 1) + 1 // 原来的一半
    const lootCount = Math.max(0, Math.floor(baseLootCount / 2)) // 原来的1/2

    for (let i = 0; i < lootCount; i++) {
      const roll = Math.random() * 100

      // 技能石掉落概率：BOSS 15%，普通怪物 7.5%（原来的一半）
      const skillStoneChance = monster.isBoss ? 15 : 7.5

      if (roll < skillStoneChance) {
        // 掉落技能石
        const skillNames = [
          '火球术', '火墙术', '冰球术', '冰墙术', '雷电术', '闪电链',
          '重击', '狂击', '多重攻击',
          '风箭', '毒箭',
          '提高发射物数量', '提升连锁范围', '增强属性',
          '增加移动速度', '增加攻击范围', '增加法术范围',
          '增加攻击速度', '增加施法速度', '增加魔法值', '增加血量',
          '每秒生命恢复速度', '每秒魔力恢复速度'
        ]

        const skillName = skillNames[Math.floor(Math.random() * skillNames.length)]
        const skill = SkillStoneFactory.createSkillStone(skillName);
        // const skillIcon = getSkillIcon(skillName)
        // const skillType = getSkillType(skillName)
        // const isActive = !skillType.includes('辅助') && !skillType.includes('光环')
        const skillIcon = skill.icon
        const skillType = skill.type
        const isActive = skill.isActive

        const skillStone = {
          id: `skillstone_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: skillName,
          type: skillType,
          level: 1,
          maxLevel: 10,
          icon: skillIcon,
          position: {
            x: monster.x + (Math.random() - 0.5) * 30,
            y: monster.y + (Math.random() - 0.5) * 30
          },
          x: monster.x + (Math.random() - 0.5) * 30,
          y: monster.y + (Math.random() - 0.5) * 30,
          isActive: isActive,
          manaCost: 10,
          cooldown: skill.cooldown,
          damage: 20,
          lastUsedTime: 0,
          getColor: function() {
            return '#8826b9' // 紫色表示技能石
          }
        }

        props.value.push(skillStone)
      } else if (roll < skillStoneChance + 60) {
        // 掉落物品（物品占60%）
        const { ItemFactory, ItemRarity } = require('@/types/item')

        // 根据怪物等级和BOSS状态决定稀有度
        let rarity = ItemRarity.NORMAL
        const rarityRoll = Math.random() * 100

        if (monster.isBoss) {
          // BOSS掉落更高稀有度
          if (rarityRoll < 15) rarity = ItemRarity.LEGENDARY
          else if (rarityRoll < 45) rarity = ItemRarity.RARE
          else if (rarityRoll < 70) rarity = ItemRarity.MAGIC
        } else {
          if (rarityRoll < 2) rarity = ItemRarity.LEGENDARY
          else if (rarityRoll < 10) rarity = ItemRarity.RARE
          else if (rarityRoll < 35) rarity = ItemRarity.MAGIC
        }

        const item = ItemFactory.generateItem(monster.level, rarity)
        item.position = {
          x: monster.x + (Math.random() - 0.5) * 30,
          y: monster.y + (Math.random() - 0.5) * 30
        }
        item.x = item.position.x
        item.y = item.position.y
        items.value.push(item)
      } else {
        // 掉落道具（道具占剩余部分）
        const propTypes = [
          { name: '生命药水', icon: '❤️', type: 'health', value: 50 },
          { name: '魔法药水', icon: '💙', type: 'mana', value: 50 },
          { name: '强化药水', icon: '⚡', type: 'buff', value: 30 },
          { name: '金币', icon: '💰', type: 'gold', value: Math.floor(Math.random() * 100) + 50 }
        ]

        const prop = propTypes[Math.floor(Math.random() * propTypes.length)]
        props.value.push({
          id: `prop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: prop.name,
          icon: prop.icon,
          type: prop.type,
          value: prop.value,
          x: monster.x + (Math.random() - 0.5) * 30,
          y: monster.y + (Math.random() - 0.5) * 30
        })
      }
    }
  }

  const getSkillType = (skillName) => {
    const magicSkills = ['火球术', '火墙术', '冰球术', '冰墙术', '雷电术', '闪电链']
    const meleeSkills = ['重击', '狂击', '多重攻击']
    const rangedSkills = ['风箭', '毒箭']

    if (magicSkills.includes(skillName)) return '法术类'
    if (meleeSkills.includes(skillName)) return '近战类'
    if (rangedSkills.includes(skillName)) return '远战类'
    return '辅助类'
  }

  const getSkillIcon = (skillName) => {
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
      '增加施法速度': '🪄',
      '增加魔法值': '💙',
      '增加血量': '❤️'
    }
    return icons[skillName] || '❓'
  }

  const getSkillColor = (skillName) => {
    const colors = {
      '火球术': '#ff6b35',
      '火墙术': '#ff6b35',
      '冰球术': '#4a90e2',
      '冰墙术': '#7cd1f9',
      '雷电术': '#ffd700',
      '闪电链': '#ffd700',
      '重击': '#a65e2f',
      '狂击': '#d9534f',
      '多重攻击': '#f0ad4e',
      '风箭': '#5cb85c',
      '毒箭': '#563d7c',
      '提高发射物数量': '#5bc0de',
      '提升连锁范围': '#5bc0de',
      '增强属性': '#f0ad4e',
      '增加移动速度': '#5cb85c',
      '增加攻击范围': '#d9534f',
      '增加法术范围': '#5bc0de',
      '增加攻击速度': '#f0ad4e',
      '增加施法速度': '#5bc0de',
      '增加魔法值': '#337ab7',
      '增加血量': '#d9534f'
    }
    return colors[skillName] || '#ffffff' // 默认白色
  }

   const getProjectileIcon = (skillName) => {
    const icons = {
      '火球术': '●', // Red sphere
      '冰球术': '●', // Blue/icy sphere
      '雷电术': '●', // White-purple sphere
      '闪电链': '⚡',
      '毒箭': '☠️',
      '风箭': '➹'
    }
    return icons[skillName] || '●'
  }

   const updateProjectiles = () => {
    if (!projectiles.value || projectiles.value.length === 0) return
    
    // console.log('=== 更新投射物开始 ===')
    // console.log('当前投射物数量:', projectiles.value.length)
    
    const screenBounds = { width: window.innerWidth, height: window.innerHeight }
    const removeProjectiles = []
    
    projectiles.value.forEach(projectile => {
      // 验证投射物属性
      if (!projectile || projectile.id === undefined) {
        // console.warn('发现无效的投射物对象，跳过')
        return
      }
      
      // 检查并修复NaN
      if (isNaN(projectile.x) || isNaN(projectile.y) || isNaN(projectile.angle)) {
        // console.warn('投射物包含NaN，将被删除:', projectile.id, projectile)
        removeProjectiles.push(projectile.id)
        return
      }
      
      // console.log('投射物:', projectile.id, '当前位置:', projectile.x, projectile.y, '角度:', projectile.angle, '速度:', projectile.speed)
      
      // 计算新位置
      const cosAngle = Math.cos(projectile.angle)
      const sinAngle = Math.sin(projectile.angle)
      
      if (isNaN(cosAngle) || isNaN(sinAngle)) {
        console.warn('三角函数计算返回NaN，删除投射物:', projectile.id)
        removeProjectiles.push(projectile.id)
        return
      }
      
      const targetX = projectile.x + cosAngle * projectile.speed
      const targetY = projectile.y + sinAngle * projectile.speed
      
      // 验证新位置
      if (isNaN(targetX) || isNaN(targetY)) {
        // console.warn('新位置是NaN，删除投射物:', projectile.id, 'targetX:', targetX, 'targetY:', targetY)
        removeProjectiles.push(projectile.id)
        return
      }
      
      projectile.x = targetX
      projectile.y = targetY
      
      // console.log('更新后位置:', projectile.x, projectile.y)
      
      // 检查屏幕边界
      const outOfBounds = isNaN(projectile.x) || isNaN(projectile.y) ||
                          projectile.x < -50 || projectile.x > screenBounds.width + 50 ||
                          projectile.y < -50 || projectile.y > screenBounds.height + 50
      // console.log('屏幕边界检查:', outOfBounds, '屏幕尺寸:', screenBounds.width, screenBounds.height)
      
      if (outOfBounds) {
        removeProjectiles.push(projectile.id)
        // console.log('投射物超出边界，将被删除:', projectile.id)
        return
      }
      
      // 检查障碍物碰撞
      if (checkObstacleCollision(projectile.x, projectile.y, projectile.radius ?? 10)) {
        removeProjectiles.push(projectile.id)
        // console.log('投射物碰到障碍物，将被删除:', projectile.id)
        return
      }
      
      // 检查碰撞
      const hitMonster = monsters.value.find(monster => {
        if (!monster || monster.isDead()) return false
        
        // 获取安全的怪物位置
        const monsterX = monster.x ?? monster.position?.x ?? 0
        const monsterY = monster.y ?? monster.position?.y ?? 0
        
        if (isNaN(monsterX) || isNaN(monsterY)) return false
        
        const dx = monsterX - projectile.x
        const dy = monsterY - projectile.y
        const distance = Math.sqrt(dx * dx + dy * dy)
        const collisionDistance = distance < (projectile.radius ?? 10) + 20
        if (collisionDistance) {
          // console.log('碰撞检测 - 投射物位置:', projectile.x, projectile.y, '怪物位置:', monsterX, monsterY, '距离:', distance)
        }
        return collisionDistance
      })
      
      if (hitMonster) {
        const damage = projectile.damage ?? 20
        const actualDamage = typeof hitMonster.takeDamage === 'function' ?
          hitMonster.takeDamage(damage) :
          (hitMonster.currentHealth = Math.max(0, (hitMonster.currentHealth || 0) - damage))
        
        const hitX = hitMonster.x ?? hitMonster.position?.x ?? 0
        const hitY = hitMonster.y ?? hitMonster.position?.y ?? 0
        
        showDamage(
          hitX,
          hitY,
          actualDamage,
          false
        )
        
        // 检查玩家是否有吸血光环效果并应用吸血
        if (player.value && playerEquipment.value) {
          // 检查所有装备的技能石，寻找吸血光环效果
          const equipment = Object.values(playerEquipment.value).filter(item => item !== null)
          
          let totalLifeStealRate = 0
          let totalManaStealRate = 0
          
          for (const equip of equipment) {
            if (equip && equip.sockets) {
              for (const socket of equip.sockets) {
                if (socket) {
                  const skillStone = typeof socket === 'string' ?
                    playerInventory.value.find(i => i?.id === socket) : socket
                  if (skillStone && skillStone.name === '吸血光环') {
                    totalLifeStealRate += 0.1  // 10%吸血
                  } else if (skillStone && skillStone.name === '吸魔光环') {
                    totalManaStealRate += 0.05  // 5%吸魔
                  }
                }
              }
            }
          }
          
          // 应用吸血效果
          if (totalLifeStealRate > 0 && player.value.currentHealth < player.value.maxHealth) {
            const lifeStealAmount = Math.min(actualDamage * totalLifeStealRate, player.value.maxHealth - player.value.currentHealth)
            player.value.currentHealth = Math.min(player.value.maxHealth, player.value.currentHealth + lifeStealAmount)
            
            // 显示吸血效果
            showDamage(hitX, hitY, Math.round(lifeStealAmount), true) // true 表示治疗效果
          }
          
          // 应用吸魔效果
          if (totalManaStealRate > 0 && player.value.currentMana < player.value.maxMana) {
            const manaStealAmount = Math.min(actualDamage * totalManaStealRate, player.value.maxMana - player.value.currentMana)
            player.value.currentMana = Math.min(player.value.maxMana, player.value.currentMana + manaStealAmount)
          }
        }
        
        // 处理连锁效果
        if (projectile.type === '雷电术' || projectile.type === '闪电链') {
          const chainRange = projectile.type === '闪电链' ? 200 : 150 // 闪电链范围更大
          const maxChains = projectile.type === '闪电链' ? 999 : 1 // 闪电链可以连锁多个，雷电术只能连锁1个
          
          // 用于跟踪已被击中的怪物
          const hitMonsters = new Set()
          hitMonsters.add(hitMonster.id)
          
          // 用于存储待处理的怪物
          const queue = [{ monster: hitMonster, distance: 0 }]
          
          let chainCount = 0
          
          // 处理连锁攻击
          while (queue.length > 0 && chainCount < maxChains) {
            const { monster } = queue.shift()
            
            // 查找附近的未被击中的怪物
            const nearbyMonsters = []
            monsters.value.forEach(otherMonster => {
              if (!otherMonster || otherMonster.isDead() || hitMonsters.has(otherMonster.id)) return
              
              const monsterX = otherMonster.x ?? otherMonster.position?.x ?? 0
              const monsterY = otherMonster.y ?? otherMonster.position?.y ?? 0
              
              if (isNaN(monsterX) || isNaN(monsterY)) return
              
              const dx = monsterX - (monster.x ?? monster.position?.x ?? 0)
              const dy = monsterY - (monster.y ?? monster.position?.y ?? 0)
              const distance = Math.sqrt(dx * dx + dy * dy)
              
              if (distance <= chainRange) {
                nearbyMonsters.push({ monster: otherMonster, distance })
              }
            })
            
            // 按距离排序
            nearbyMonsters.sort((a, b) => a.distance - b.distance)
            
            // 执行连锁攻击
            for (const { monster: targetMonster } of nearbyMonsters) {
              if (chainCount >= maxChains) break
              
              const chainDamage = damage // 保持伤害不变
              const chainActualDamage = typeof targetMonster.takeDamage === 'function' ?
                targetMonster.takeDamage(chainDamage) :
                (targetMonster.currentHealth = Math.max(0, (targetMonster.currentHealth || 0) - chainDamage))
              
              const chainX = targetMonster.x ?? targetMonster.position?.x ?? 0
              const chainY = targetMonster.y ?? targetMonster.position?.y ?? 0
              
              showDamage(
                chainX,
                chainY,
                chainActualDamage,
                false
              )
              
              // 创建连锁特效，传递前一个怪物的信息
              const playerX = player.value?.position?.x ?? player.value?.x ?? 400
              const playerY = player.value?.position?.y ?? player.value?.y ?? 300
              createSkillEffect(projectile.type, chainX, chainY, targetMonster, chainCount === 0 ? { x: playerX, y: playerY } : monster)
              
              // 标记为已击中
              hitMonsters.add(targetMonster.id)
              // 添加到队列中继续连锁
              queue.push({ monster: targetMonster, distance: 0 })
              
              chainCount++
            }
          }
        }
        
        // 处理毒类技能的持续伤害效果
        if (projectile.type === '毒箭') {
          // 计算每tick伤害 (总伤害/持续时间/每tick间隔)
          const totalDamage = projectile.damage || 12
          const duration = 3000 // 3秒持续时间
          const tickInterval = 500 // 每500ms一次
          const ticks = duration / tickInterval // 总共6次
          const damagePerTick = totalDamage / ticks // 每次伤害
          
          // 添加中毒效果
          const poisonEffect = {
            targetId: hitMonster.id,
            damagePerTick: damagePerTick,
            ticksLeft: ticks,
            totalTicks: ticks,
            source: projectile.owner // 投射物来源
          }
          
          poisonEffects.value.push(poisonEffect)
          
          // 创建中毒视觉特效
          createSkillEffect('poison', hitMonster.x, hitMonster.y, hitMonster)
        }
        
        removeProjectiles.push(projectile.id)
        // console.log('投射物击中怪物，将被删除:', projectile.id)
      }
    })
    
    // console.log('要删除的投射物数量:', removeProjectiles.length, '投射物ID:', removeProjectiles)
    
    const beforeCount = projectiles.value.length
    projectiles.value = projectiles.value.filter(p => !removeProjectiles.includes(p.id))
    const afterCount = projectiles.value.length
    
    // console.log('删除前数量:', beforeCount, '删除后数量:', afterCount)
    // console.log('=== 更新投射物结束 ===')
  }
 
  const calculateEnhancedSkill = (skill, sourceItem) => {
    if (!skill || !sourceItem) return skill

    const enhanced = { ...skill }

    let damageBonus = 1
    let manaCostBonus = 1
    let cooldownBonus = 1
    let projectileCountBonus = 0
    let chainRangeBonus = 0
    let attackRangeBonus = 0
    let spellRangeBonus = 0
    let attackSpeedBonus = 0
    let castSpeedBonus = 0
    let statBonus = { strength: 0, intelligence: 0, agility: 0 }

    const passiveAndAuraSkillStones = []

    if (sourceItem.sockets && sourceItem.sockets.length > 0) {
      sourceItem.sockets.forEach(socketData => {
        if (socketData) {
          const skillStone = typeof socketData === 'string' ?
            playerInventory.value.find(i => i?.id === socketData) : socketData
          if (skillStone && !skillStone.isActive) {
            passiveAndAuraSkillStones.push(skillStone)
          }
        }
      })
    }

    passiveAndAuraSkillStones.forEach(skillStone => {
      const name = skillStone.name

      switch (name) {
        case '提高发射物数量':
          projectileCountBonus += 1
          break
        case '提升连锁范围':
          chainRangeBonus += 50
          break
        case '增强属性':
          statBonus.strength += 5
          statBonus.intelligence += 5
          statBonus.agility += 5
          break
        case '增加移动速度':
          projectileCountBonus += 0.1
          break
        case '增加攻击范围':
          attackRangeBonus += 20
          break
        case '增加法术范围':
          spellRangeBonus += 20
          break
        case '增加攻击速度':
          attackSpeedBonus += 0.1
          break
        case '增加施法速度':
          castSpeedBonus += 0.1
          break
        case '吸血光环':
          // 吸血光环：攻击时按一定比例回复生命
          enhanced.lifeStealRate = (enhanced.lifeStealRate || 0) + 0.1  // 10%吸血
          break
        case '吸魔光环':
          // 吸魔光环：攻击时按一定比例回复魔法
          enhanced.manaStealRate = (enhanced.manaStealRate || 0) + 0.05  // 5%吸魔
          break
        case '减速光环':
          // 减速光环：降低周围敌人移动速度
          enhanced.slowEffect = (enhanced.slowEffect || 0) + 0.5  // 50%减速
          break
        case '攻击光环':
          // 攻击光环：提升周围友军攻击力
          enhanced.damageBonusRate = (enhanced.damageBonusRate || 0) + 0.1  // 10%伤害加成
          break
        case '属性光环':
          // 属性光环：提升周围友军属性
          statBonus.strength += 3
          statBonus.intelligence += 3
          statBonus.agility += 3
          break
        case '攻速光环':
          // 攻速光环：提升周围友军攻击速度
          attackSpeedBonus += 0.1  // 10%攻速加成
          break
        case '施法速度光环':
          // 施法速度光环：提升周围友军施法速度
          castSpeedBonus += 0.1  // 10%施法速度加成
          break
        case '范围光环':
          // 范围光环：提升周围友军攻击范围
          attackRangeBonus += 30  // 30像素范围加成
          spellRangeBonus += 30  // 30像素法术范围加成
          break
      }
    })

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
          case 'strength':
            statBonus.strength += affix.value
            break
          case 'intelligence':
            statBonus.intelligence += affix.value
            break
          case 'agility':
            statBonus.agility += affix.value
            break
          case 'attackRange':
            attackRangeBonus += affix.value
            break
          case 'spellRange':
            spellRangeBonus += affix.value
            break
          case 'attackSpeed':
            attackSpeedBonus += affix.value / 100
            break
          case 'castSpeed':
            castSpeedBonus += affix.value / 100
            break
        }
      })
    }

    const allRelatedItems = Object.values(playerEquipment.value).filter(item => item !== null && item !== sourceItem)
    const affixTypes = {}
    const itemTypes = []

    allRelatedItems.forEach(item => {
      if (item.type) {
        itemTypes.push(item.type)
      }
      if (item.affixes && item.affixes.length > 0) {
        item.affixes.forEach(affix => {
          if (!affixTypes[affix.type]) {
            affixTypes[affix.type] = { count: 0, value: 0 }
          }
          affixTypes[affix.type].count++
          affixTypes[affix.type].value += affix.value
        })
      }
    })

    const weaponCount = allRelatedItems.filter(i => i.type === 'weapon').length
    const armorCount = allRelatedItems.filter(i => i.type === 'armor').length
    const accessoryCount = allRelatedItems.filter(i => i.type === 'accessory').length

    if (weaponCount > 0) {
      damageBonus += weaponCount * 0.05
      attackSpeedBonus += weaponCount * 0.02
    }
    if (armorCount > 0) {
      statBonus.strength += armorCount * 2
      statBonus.intelligence += armorCount * 2
      statBonus.agility += armorCount * 2
    }
    if (accessoryCount > 0) {
      manaCostBonus -= accessoryCount * 0.02
      cooldownBonus -= accessoryCount * 0.02
    }

    Object.keys(affixTypes).forEach(type => {
      const { count, value } = affixTypes[type]
      if (count >= 2) {
        const stackBonus = Math.floor(count / 2) * 0.5
        switch (type) {
          case 'damage':
            damageBonus += stackBonus
            break
          case 'manaCost':
            manaCostBonus -= stackBonus * 0.3
            break
          case 'cooldown':
            cooldownBonus -= stackBonus * 0.3
            break
          case 'strength':
            statBonus.strength += stackBonus * 2
            break
          case 'intelligence':
            statBonus.intelligence += stackBonus * 2
            break
          case 'agility':
            statBonus.agility += stackBonus * 2
            break
        }
      }
    })

    enhanced.damage = Math.floor(enhanced.damage * damageBonus)
    enhanced.manaCost = Math.max(1, Math.floor(enhanced.manaCost * manaCostBonus))
    enhanced.cooldown = Math.max(500, Math.floor(enhanced.cooldown * cooldownBonus))
    enhanced.range = enhanced.range // 保留原始range属性
    enhanced.duration = enhanced.duration // 保留原始duration属性
    enhanced.projectileCount = (enhanced.projectileCount || 1) + projectileCountBonus
    enhanced.chainRange = (enhanced.chainRange || 100) + chainRangeBonus
    enhanced.attackRange = (enhanced.attackRange || 100) + attackRangeBonus
    enhanced.spellRange = (enhanced.spellRange || 100) + spellRangeBonus
    enhanced.attackSpeed = (enhanced.attackSpeed || 1) + attackSpeedBonus
    enhanced.castSpeed = (enhanced.castSpeed || 1) + castSpeedBonus
    enhanced.statBonus = statBonus

    return enhanced
  }


  const checkExperience = () => {
    if (!player.value) return

    const expNeeded = Math.floor(100 * Math.pow(1.1, player.value.level - 1))
    if (player.value.experience >= expNeeded) {
      player.value.experience -= expNeeded
      player.value.level++

      // 根据职业给予不同的技能点数
      const skillPointsPerLevel = {
        '战士': 3,
        '法师': 5,
        '盗贼': 4,
        '萨满': 4,
        '德鲁伊': 3,
        '亡灵法师': 4,
        '骑士': 2,
        '牧师': 4
      }
      
      // 初始化技能点数（如果未定义）
      if (player.value.skillPoints === undefined) {
        player.value.skillPoints = 0
      }
      
      // 添加新获得的技能点数
      const classSkillPoints = skillPointsPerLevel[player.value.class] || 3
      player.value.skillPoints += classSkillPoints

      player.value.maxHealth += 20
      player.value.maxMana += 15
      player.value.currentHealth = player.value.maxHealth
      player.value.currentMana = player.value.maxMana
      player.value.strength += 2
      player.value.intelligence += 2
      player.value.agility += 2

      showDamage(400, 200, `升级到 ${player.value.level}级！`)
      console.log('PLAYER INFO',player)

      if (window.playLevelUpSound) {
        window.playLevelUpSound()
      }
    }
  }

  // 安全获取窗口尺寸的辅助函数
  const getWindowSize = () => {
    if (typeof window !== 'undefined') {
      return {
        width: window.innerWidth || 0,
        height: window.innerHeight || 0
      };
    }
    return { width: 0, height: 0 };
  };

  // 初始化场景数据
  const initializeScenes = () => {
    // 保存当前场景状态
    const previousScene = currentScene.value;
    
    // 定义场景数据
    sceneData.value = {
      1: {
        id: 1,
        name: '新手村',
        description: '安全的新手区域',
        moon: { 
          x: () => getWindowSize().width - 40, 
          y: 40, 
          color: '#FFD700' 
        }, // 黄色月亮
        spawnPoint: { 
          x: 100, 
          y: () => getWindowSize().height - 100 
        }, // 初始出生点
        teleporters: [
          {
            id: 'teleporter-next',
            x: () => getWindowSize().width - 100,
            y: () => getWindowSize().height - 100,
            destination: 2,
            direction: 'next',
            name: '前往森林',
            icon: '➡️'
          }
        ]
      },
      2: {
        id: 2,
        name: '幽暗森林',
        description: '充满危险怪物的森林',
        moon: { 
          x: () => getWindowSize().width / 2, 
          y: 60, 
          color: '#32CD32' 
        }, // 绿色月亮
        spawnPoint: { 
          x: 50, 
          y: () => getWindowSize().height - 100 
        }, // 从左侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: 50,
            y: () => getWindowSize().height - 100,
            destination: 1,
            direction: 'prev',
            name: '返回新手村',
            icon: '⬅️'
          },
          {
            id: 'teleporter-next',
            x: () => getWindowSize().width - 100,
            y: 50,
            destination: 3,
            direction: 'next',
            name: '前往洞穴',
            icon: '➡️'
          }
        ]
      },
      3: {
        id: 3,
        name: '地下洞穴',
        description: '黑暗潮湿的洞穴，藏有宝藏',
        moon: { 
          x: 40, 
          y: 40, 
          color: '#4682B4' 
        }, // 蓝色月亮
        spawnPoint: { 
          x: 50, 
          y: () => getWindowSize().height - 100 
        }, // 从左侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: () => getWindowSize().width - 100,
            y: 50,
            destination: 2,
            direction: 'prev',
            name: '返回森林',
            icon: '⬅️'
          },
          {
            id: 'teleporter-next',
            x: () => getWindowSize().width - 100,
            y: () => getWindowSize().height - 100,
            destination: 4,
            direction: 'next',
            name: '前往沼泽',
            icon: '➡️'
          }
        ]
      },
      4: {
        id: 4,
        name: '邪恶沼泽',
        description: '充满毒气和危险生物的沼泽地',
        moon: { 
          x: () => getWindowSize().width / 2, 
          y: 30, 
          color: '#800080' 
        }, // 紫色月亮
        spawnPoint: { 
          x: 50, 
          y: () => getWindowSize().height - 100 
        }, // 从左侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: 50,
            y: () => getWindowSize().height - 100,
            destination: 3,
            direction: 'prev',
            name: '返回洞穴',
            icon: '⬅️'
          },
          {
            id: 'teleporter-next',
            x: () => getWindowSize().width - 100,
            y: 50,
            destination: 5,
            direction: 'next',
            name: '前往火焰山脉',
            icon: '➡️'
          }
        ]
      },
      5: {
        id: 5,
        name: '火焰山脉',
        description: '炽热的火山地带，熔岩四溢',
        moon: { 
          x: () => getWindowSize().width - 60, 
          y: () => getWindowSize().height / 2, 
          color: '#FF4500' 
        }, // 红色月亮
        spawnPoint: { 
          x: 50, 
          y: () => getWindowSize().height - 100 
        }, // 从左侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: 50,
            y: 50,
            destination: 4,
            direction: 'prev',
            name: '返回沼泽',
            icon: '⬅️'
          },
          {
            id: 'teleporter-next',
            x: () => getWindowSize().width - 100,
            y: () => getWindowSize().height - 100,
            destination: 6,
            direction: 'next',
            name: '前往冰封峡谷',
            icon: '➡️'
          }
        ]
      },
      6: {
        id: 6,
        name: '冰封峡谷',
        description: '严寒刺骨的冰雪峡谷',
        moon: { 
          x: 60, 
          y: () => getWindowSize().height - 60, 
          color: '#F0F8FF' 
        }, // 白色月亮
        spawnPoint: { 
          x: 50, 
          y: () => getWindowSize().height - 100 
        }, // 从左侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: 50,
            y: () => getWindowSize().height - 100,
            destination: 5,
            direction: 'prev',
            name: '返回火焰山脉',
            icon: '⬅️'
          },
          {
            id: 'teleporter-next',
            x: () => getWindowSize().width - 100,
            y: 50,
            destination: 7,
            direction: 'next',
            name: '前往暗影神殿',
            icon: '➡️'
          }
        ]
      },
      7: {
        id: 7,
        name: '暗影神殿',
        description: '古老神秘的黑暗神殿',
        moon: { 
          x: () => getWindowSize().width / 2, 
          y: () => getWindowSize().height / 2, 
          color: '#4B0082' 
        }, // 深紫色月亮
        spawnPoint: { 
          x: 50, 
          y: () => getWindowSize().height - 100 
        }, // 从左侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: 50,
            y: 50,
            destination: 6,
            direction: 'prev',
            name: '返回冰封峡谷',
            icon: '⬅️'
          },
          {
            id: 'teleporter-next',
            x: () => getWindowSize().width - 100,
            y: () => getWindowSize().height - 100,
            destination: 8,
            direction: 'next',
            name: '前往毒雾湿地',
            icon: '➡️'
          }
        ]
      },
      8: {
        id: 8,
        name: '毒雾湿地',
        description: '弥漫着致命毒雾的危险湿地',
        moon: { 
          x: () => getWindowSize().width - 60, 
          y: () => getWindowSize().height - 60, 
          color: '#32CD32' 
        }, // 毒绿色月亮
        spawnPoint: { 
          x: 50, 
          y: () => getWindowSize().height - 100 
        }, // 从左侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: 50,
            y: () => getWindowSize().height - 100,
            destination: 7,
            direction: 'prev',
            name: '返回暗影神殿',
            icon: '⬅️'
          },
          {
            id: 'teleporter-next',
            x: 60,
            y: 60,
            destination: 9,
            direction: 'next',
            name: '前往雷电荒地',
            icon: '➡️'
          }
        ]
      },
      9: {
        id: 9,
        name: '雷电荒地',
        description: '雷电交加的荒芜之地',
        moon: { 
          x: 60, 
          y: () => getWindowSize().height / 2, 
          color: '#00BFFF' 
        }, // 亮蓝色月亮
        spawnPoint: { 
          x: () => getWindowSize().width - 50, 
          y: () => getWindowSize().height - 100 
        }, // 从右侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: () => getWindowSize().width - 60,
            y: 60,
            destination: 8,
            direction: 'prev',
            name: '返回毒雾湿地',
            icon: '⬅️'
          },
          {
            id: 'teleporter-next',
            x: () => getWindowSize().width / 2,
            y: 50,
            destination: 10,
            direction: 'next',
            name: '前往混沌领域',
            icon: '➡️'
          }
        ]
      },
      10: {
        id: 10,
        name: '混沌领域',
        description: '终极挑战之地，充满了最强大的敌人',
        moon: { 
          x: () => getWindowSize().width / 2, 
          y: 40, 
          color: '#9370DB' 
        }, // 彩虹色月亮（紫罗兰色）
        spawnPoint: { 
          x: 50, 
          y: () => getWindowSize().height - 100 
        }, // 从左侧进入
        teleporters: [
          {
            id: 'teleporter-prev',
            x: () => getWindowSize().width / 2,
            y: () => getWindowSize().height - 50,
            destination: 9,
            direction: 'prev',
            name: '返回雷电荒地',
            icon: '⬅️'
          }
        ]
      }
    }
    
    // 恢复之前的场景状态（如果不是初始状态）
    if (previousScene !== 1) {
      currentScene.value = previousScene;
    }
    
    console.log('场景数据初始化完成')
  }

  // 获取当前场景信息
  const getCurrentSceneInfo = () => {
    const scene = sceneData.value[currentScene.value] || null
    if (!scene) return null
    
    // 处理函数类型的值，执行函数以获取实际值
    const processedScene = { ...scene }
    
    // 处理月亮位置
    if (scene.moon) {
      processedScene.moon = { ...scene.moon }
      if (typeof scene.moon.x === 'function') {
        processedScene.moon.x = scene.moon.x()
      }
      if (typeof scene.moon.y === 'function') {
        processedScene.moon.y = scene.moon.y()
      }
    }
    
    // 处理出生点位置
    if (scene.spawnPoint) {
      processedScene.spawnPoint = { ...scene.spawnPoint }
      if (typeof scene.spawnPoint.x === 'function') {
        processedScene.spawnPoint.x = scene.spawnPoint.x()
      }
      if (typeof scene.spawnPoint.y === 'function') {
        processedScene.spawnPoint.y = scene.spawnPoint.y()
      }
    }
    
    // 处理传送点位置
    if (scene.teleporters && Array.isArray(scene.teleporters)) {
      processedScene.teleporters = scene.teleporters.map(teleporter => {
        const processedTeleporter = { ...teleporter }
        if (typeof teleporter.x === 'function') {
          processedTeleporter.x = teleporter.x()
        }
        if (typeof teleporter.y === 'function') {
          processedTeleporter.y = teleporter.y()
        }
        return processedTeleporter
      })
    }
    
    return processedScene
  }

  // 获取当前场景的传送点
  const getCurrentSceneTeleporters = () => {
    const currentSceneInfo = getCurrentSceneInfo()
    return currentSceneInfo ? currentSceneInfo.teleporters || [] : []
  }

  // 切换到指定场景
  const switchToScene = (sceneId) => {
    if (!sceneData.value[sceneId]) {
      console.error(`场景 ${sceneId} 不存在`)
      return false
    }

    const targetScene = sceneData.value[sceneId]
    
    // 更新当前场景
    currentScene.value = sceneId
    
    // 将玩家传送到目标场景的出生点，并确保距离传送点有一定距离
    if (player.value) {
      const spawnPoint = targetScene.spawnPoint || { x: 100, y: window.innerHeight - 100 }
      
      // 计算一个避开传送点的位置
      let adjustedSpawnX = spawnPoint.x
      let adjustedSpawnY = spawnPoint.y
      
      // 获取当前场景的传送点信息
      const teleporters = targetScene.teleporters || []
      
      // 如果出生点与传送点太接近，调整位置
      for (const teleporter of teleporters) {
        const distance = Math.sqrt(
          Math.pow(adjustedSpawnX - teleporter.x, 2) +
          Math.pow(adjustedSpawnY - teleporter.y, 2)
        )
        
        // 如果距离传送点太近（小于50像素），调整位置
        if (distance < 50) {
          // 计算从传送点指向反方向的向量
          const angle = Math.atan2(spawnPoint.y - teleporter.y, spawnPoint.x - teleporter.x)
          const adjustedDistance = 60 // 调整到距离传送点60像素的位置
          
          adjustedSpawnX = teleporter.x + Math.cos(angle) * adjustedDistance
          adjustedSpawnY = teleporter.y + Math.sin(angle) * adjustedDistance
          
          // 确保在游戏边界内
          adjustedSpawnX = Math.max(30, Math.min(window.innerWidth - 30, adjustedSpawnX))
          adjustedSpawnY = Math.max(30, Math.min(window.innerHeight - 30, adjustedSpawnY))
        }
      }
      
      player.value.x = adjustedSpawnX
    player.value.y = adjustedSpawnY
    if (player.value.position) {
      player.value.position.x = adjustedSpawnX
      player.value.position.y = adjustedSpawnY
    }
    
    // 设置3秒无敌时间
    startInvincibility(3000) // 3000ms = 3秒
  }
  
  // 重新生成该场景的怪物
  spawnMonstersForCurrentScene()
    
    // 清除物品和道具
    items.value = []
    props.value = []
    
    console.log(`切换到场景: ${targetScene.name} (ID: ${sceneId})`)
    return true
  }

  // 生成当前场景的怪物
  const spawnMonstersForCurrentScene = () => {
    // 清除现有怪物
    monsters.value = []
    
    // 根据当前场景生成相应怪物
    const sceneMonsters = {
      1: [ // 新手村 - 较弱的怪物
        { name: '绿色史莱姆', emoji: '🟢' },
        { name: '蓝色史莱姆', emoji: '🔵' },
        { name: '骷髅战士', emoji: '💀' }
      ],
      2: [ // 幽暗森林 - 中等强度怪物
        { name: '野狼', emoji: '🐺' },
        { name: '吸血蝙蝠', emoji: '🦇' },
        { name: '哥布林', emoji: '👺', cssClass: 'detailed-goblin' },
        { name: '蜘蛛', emoji: '🕷️', cssClass: 'detailed-spider' }
      ],
      3: [ // 地下洞穴 - 更强的怪物
        { name: '恶魔', emoji: '👿', cssClass: 'detailed-demon' },
        { name: '山鬼', emoji: '⛰️' },
        { name: '吸血鬼', emoji: '🧛‍♀️' },
        { name: '牛头人', emoji: '🐮', cssClass: 'detailed-minotaur' },
        { name: '幽灵', emoji: '👻' },
        { name: '巫妖', emoji: '🧙‍♂️', cssClass: 'detailed-litch' }
      ],
      4: [ // 邪恶沼泽 - 魔法怪物增多
        { name: '毒蛇', emoji: '🐍' },
        { name: '食人花', emoji: '🌺' },
        { name: '毒蛙', emoji: '🐸' },
        { name: '沼泽怪', emoji: '🐊' },
        { name: '腐烂僵尸', emoji: '🧟' },
        { name: '毒雾精灵', emoji: '💨' }
      ],
      5: [ // 火焰山脉 - 高阶魔法怪物
        { name: '火焰蜥蜴', emoji: '🦎' },
        { name: '熔岩巨人', emoji: '🗿' },
        { name: '烈焰鸟', emoji: '🦅' },
        { name: '火山恶魔', emoji: '🌋' },
        { name: '岩浆虫', emoji: '🐛' },
        { name: '火元素', emoji: '🔥' }
      ],
      6: [ // 冰封峡谷 - 精英魔法怪物
        { name: '雪狼', emoji: '🐺' },
        { name: '冰霜巨人', emoji: '🧊' },
        { name: '冰晶龙', emoji: '🐉' },
        { name: '暴风雪女妖', emoji: '❄️' },
        { name: '冰熊', emoji: '🐻' },
        { name: '寒冰元素', emoji: '💧' }
      ],
      7: [ // 暗影神殿 - 高级魔法怪物
        { name: '暗影刺客', emoji: '👤' },
        { name: '暗影法师', emoji: '🔮' },
        { name: '暗影骑士', emoji: '⚔️' },
        { name: '暗影龙', emoji: '黑龙' },
        { name: '暗影恶魔', emoji: '😈' },
        { name: '暗影亡灵', emoji: ' skeleton' }
      ],
      8: [ // 毒雾湿地 - 精英怪物
        { name: '剧毒蜘蛛', emoji: '🕷️' },
        { name: '毒液怪', emoji: '🤢' },
        { name: '毒雾巨蟒', emoji: '🐍' },
        { name: '毒菌怪', emoji: '🍄' },
        { name: '毒蝎', emoji: '🦂' },
        { name: '毒藤怪', emoji: '🌿' }
      ],
      9: [ // 雷电荒地 - 大师级怪物
        { name: '雷电鸟', emoji: '🦅' },
        { name: '雷云巨人', emoji: '☁️' },
        { name: '闪电龙', emoji: '🐉' },
        { name: '雷电元素', emoji: '⚡' },
        { name: '风暴恶魔', emoji: '🌪️' },
        { name: '雷霆骑士', emoji: '⚔️' }
      ],
      10: [ // 混沌领域 - 传奇怪物
        { name: '混沌龙', emoji: '🐉' },
        { name: '混沌恶魔', emoji: '👹' },
        { name: '混沌元素', emoji: '🌀' },
        { name: '混沌法师', emoji: '🔮' },
        { name: '混沌骑士', emoji: '👑' },
        { name: '混沌主宰', emoji: '⚡' }
      ]
    }
    
    // 根据场景难度调整怪物数量
    const monsterCount = Math.min(8 + currentScene.value * 2, 30) // 从10个到30个怪物
    
    const currentSceneMonsters = sceneMonsters[currentScene.value] || sceneMonsters[1]
    const playerX = player.value ? (player.value.x || player.value.position?.x || 100) : 100
    const playerY = player.value ? (player.value.y || player.value.position?.y || (window.innerHeight - 100)) : window.innerHeight - 100
    const minDistance = 60 // 怪物之间的最小距离
    
    // 怪物生成区域
    const spawnAreas = [
      { x: 100, y: window.innerHeight - 250, width: 200, height: 200 }, // 左下角
      { x: window.innerWidth - 300, y: window.innerHeight - 250, width: 200, height: 200 }, // 右下角
      { x: window.innerWidth / 2 - 150, y: window.innerHeight - 250, width: 300, height: 200 } // 中下部
    ]
    
    // 生成怪物
    for (let i = 0; i < monsterCount; i++) {
      const monsterType = currentSceneMonsters[Math.floor(Math.random() * currentSceneMonsters.length)]
      const level = Math.floor(currentScene.value * 1.5) + Math.floor(Math.random() * 2) // 根据场景调整怪物等级
      const monster = new Monster(monsterType.name, level)
      
      // 添加头像图标
      monster.avatar = monsterType.emoji
      // 添加CSS类用于详细图像
      if (monsterType.cssClass) {
        monster.cssClass = monsterType.cssClass
      }
      
      // 根据场景进度增加魔法怪物的比例，越往后场景释放技能的怪物越多
      if (currentScene.value > 3 && Math.random() < 0.15 * (currentScene.value - 2)) {
        // 在高级场景中，有一定概率给怪物赋予技能
        monster.hasSkills = true
      }
      
      let validPosition = false
      let attempts = 0
      const maxAttempts = 100 // 最大尝试次数
      
      while (!validPosition && attempts < maxAttempts) {
        attempts++
        
        // 随机选择一个生成区域
        const spawnArea = spawnAreas[Math.floor(Math.random() * spawnAreas.length)]
        
        // 在区域内随机生成位置
        let x = spawnArea.x + Math.random() * spawnArea.width
        let y = spawnArea.y + Math.random() * spawnArea.height
        
        // 确保在游戏边界内
        x = Math.max(50, Math.min(window.innerWidth - 50, x))
        y = Math.max(50, Math.min(window.innerHeight - 50, y))
        
        // 检查与其他怪物的距离
        let isOverlapping = false
        for (const existingMonster of monsters.value) {
          const dx = existingMonster.x - x
          const dy = existingMonster.y - y
          const distance = Math.sqrt(dx * dx + dy * dy)
          
          if (distance < minDistance) {
            isOverlapping = true
            break
          }
        }
        
        // 检查与玩家的距离（确保怪物出生在玩家攻击范围外）
        const distanceToPlayer = Math.sqrt(
          Math.pow(x - playerX, 2) +
          Math.pow(y - playerY, 2)
        )
        
        // 检查与太阳的距离（太阳位于右上角，坐标约为x:760, y:40）
        const sunX = window.innerWidth - 40 // 右边距40px
        const sunY = 40 // 上边距40px
        const distanceToSun = Math.sqrt(
          Math.pow(x - sunX, 2) +
          Math.pow(y - sunY, 2)
        )
        
        // 确保怪物远离太阳（至少150像素的距离）
        const minDistanceToSun = 150
        
        if (!isOverlapping && distanceToPlayer > 300 && distanceToSun > minDistanceToSun) { // 确保离玩家足够远，离太阳也足够远
          monster.x = x
          monster.y = y
          validPosition = true
        }
      }
      
      // 如果多次尝试后仍未找到有效位置，使用最后一次尝试的位置
      if (!validPosition) {
        // 随机选择一个生成区域
        const spawnArea = spawnAreas[Math.floor(Math.random() * spawnAreas.length)]
        
        // 在区域内随机生成位置
        monster.x = spawnArea.x + Math.random() * spawnArea.width
        monster.y = spawnArea.y + Math.random() * spawnArea.height
        
        // 确保在游戏边界内
        monster.x = Math.max(50, Math.min(window.innerWidth - 50, monster.x))
        monster.y = Math.max(50, Math.min(window.innerHeight - 50, monster.y))
      }
      
      // 保存原始位置
      monster.originalX = monster.x
      monster.originalY = monster.y
      
      monsters.value.push(monster)
    }
    
    // 为较高等级场景添加BOSS
    if (currentScene.value >= 2) {
      const bossTypes = {
        2: { name: '森林守护者', emoji: '🌲' },
        3: { name: '洞穴巨魔', emoji: '👹' },
        4: { name: '沼泽领主', emoji: '🐊' },
        5: { name: '火焰巨人', emoji: '🌋' },
        6: { name: '冰霜女王', emoji: '👸' },
        7: { name: '暗影主宰', emoji: '👤' },
        8: { name: '毒雾巨蟒', emoji: '🐍' },
        9: { name: '雷电之神', emoji: '⚡' },
        10: { name: '混沌之主', emoji: '🌀' }
      }
      
      const bossInfo = bossTypes[currentScene.value]
      if (bossInfo) {
        const boss = new Monster(bossInfo.name, currentScene.value * 3) // BOSS等级更高
        boss.isBoss = true
        boss.maxHealth = boss.maxHealth * (1 + currentScene.value * 0.7) // BOSS血量随场景大幅增加
        boss.currentHealth = boss.maxHealth
        boss.strength = boss.strength * (1 + currentScene.value * 0.4) // BOSS攻击力更高
        boss.avatar = bossInfo.emoji
        
        // 在高级场景中，BOSS更可能拥有技能
        if (currentScene.value >= 5) {
          boss.hasSkills = true
        }
        
        // 为BOSS寻找合适的位置
        let bossValidPosition = false
        let bossAttempts = 0
        
        while (!bossValidPosition && bossAttempts < 50) {
          bossAttempts++
          
          // BOSS在地面区域生成
          let x = window.innerWidth / 2 + Math.random() * 200 - 100
          let y = window.innerHeight - 150 + Math.random() * 100  // 在底部区域生成
          
          // 确保在游戏边界内
          x = Math.max(50, Math.min(window.innerWidth - 50, x))
          y = Math.max(50, Math.min(window.innerHeight - 50, y))
          
          // 检查与其他怪物的距离
          let isOverlapping = false
          for (const existingMonster of monsters.value) {
            const dx = existingMonster.x - x
            const dy = existingMonster.y - y
            const distance = Math.sqrt(dx * dx + dy * dy)
            
            if (distance < minDistance * 1.5) { // BOSS需要更大的空间
              isOverlapping = true
              break
            }
          }
          
          // 检查与太阳的距离（太阳位于右上角，坐标约为x:760, y:40）
          const sunX = window.innerWidth - 40 // 右边距40px
          const sunY = 40 // 上边距40px
          const distanceToSun = Math.sqrt(
            Math.pow(x - sunX, 2) +
            Math.pow(y - sunY, 2)
          )
          
          // 确保BOSS远离太阳（至少150像素的距离）
          const minDistanceToSun = 150
          
          // 检查与玩家的距离
          const distanceToPlayer = Math.sqrt(
            Math.pow(x - playerX, 2) +
            Math.pow(y - playerY, 2)
          )
          
          if (!isOverlapping && distanceToPlayer > 400 && distanceToSun > minDistanceToSun) { // BOSS离玩家更远，同时避开太阳
            boss.x = x
            boss.y = y
            bossValidPosition = true
          }
        }
        
        // 如果多次尝试后仍未找到有效位置，使用默认位置
        if (!bossValidPosition) {
          boss.x = window.innerWidth / 2
          boss.y = 150
        }
        
        boss.originalX = boss.x
        boss.originalY = boss.y
        monsters.value.push(boss)
      }
    }
    
    console.log(`场景 ${currentScene.value} 怪物生成完成，共生成 ${monsters.value.length} 个怪物`)
  }

  // 开始无敌状态
  const startInvincibility = (duration = 3000) => {
    if (!player.value) return
    
    // 设置无敌状态
    player.value.invincible = true
    player.value.invincibilityEndTime = Date.now() + duration
    
    console.log(`玩家进入无敌状态，持续 ${duration}ms`)
  }

  // 检查无敌状态
  const isPlayerInvincible = () => {
    if (!player.value) return false
    
    // 如果设置了无敌结束时间，检查是否已过期
    if (player.value.invincibilityEndTime) {
      if (Date.now() >= player.value.invincibilityEndTime) {
        // 无敌时间已过，取消无敌状态
        player.value.invincible = false
        player.value.invincibilityEndTime = null
        return false
      }
      return player.value.invincible
    }
    
    return player.value.invincible || false
  }

  // 检查玩家是否与传送点碰撞（椭圆形检测）
  const checkTeleporterCollision = () => {
    if (!player.value) return null
    
    const playerX = player.value.x || player.value.position?.x || 0
    const playerY = player.value.y || player.value.position?.y || 0
    const teleporters = getCurrentSceneTeleporters()
    
    for (const teleporter of teleporters) {
      // 椭圆碰撞检测：将坐标标准化到椭圆比例
      const dx = playerX - teleporter.x
      const dy = playerY - teleporter.y
      
      // 传送阵尺寸：width=60px, height=30px
      // 因此半长轴a=30, 半短轴b=15
      const a = 30 // 半长轴
      const b = 15 // 半短轴
      
      // 椭圆公式: (x^2/a^2) + (y^2/b^2) <= 1
      const ellipseTest = (dx * dx) / (a * a) + (dy * dy) / (b * b)
      
      // 如果玩家在椭圆内部或附近
      if (ellipseTest <= 1.5) { // 使用1.5倍的容差来增加检测范围
        return teleporter
      }
    }
    
    return null
  }

  // 添加传送冷却时间控制
  let lastTeleportTime = 0
  const TELEPORT_COOLDOWN = 1000 // 1秒冷却时间

  // 处理传送点交互
  const handleTeleporterInteraction = () => {
    const currentTime = Date.now()
    
    // 检查传送冷却时间
    if (currentTime - lastTeleportTime < TELEPORT_COOLDOWN) {
      return false
    }
    
    const teleporter = checkTeleporterCollision()
    if (teleporter) {
      // 播放传送音效
      playSound('teleport', 0.7)
      
      // 切换到目标场景
      const success = switchToScene(teleporter.destination)
      
      if (success) {
        // 更新上次传送时间
        lastTeleportTime = currentTime
      }
      
      return success
    }
    
    return false
  }

  
  return {
    // State
    currentScene,
    sceneData,
    isGameRunning,
    isPaused,
    gameTime,
    isInitialized,
    player,
    playerEquipment,
    playerInventory,
    playerSkills,
    skillBarSlots,
    monsters,
    items,
    props,
    projectiles,
    effects,
    skillEffects,
    obstacles,
    monsterCorpses,
    pets,
    showInventory,
    showEquipment,
    inventoryPosition,
    equipmentPosition,
    isInventoryCollapsed,
    damageNumbers,
    combatSystem,
    soundSystem,
    mouseX,
    mouseY,
    skillCooldowns,

    // Computed
    totalHealth,
    totalMana,

    // Methods
    initializePlayer,
    equipItem,
    unequipItem,
    equipSkillStone,
    assignSkillToBar,
    toggleInventory,
    toggleInventoryCollapse,
    updateInventoryPosition,
    updateEquipmentPosition,
    startGame,
    pauseGame,
    stopGame,
    updateGame,
    movePlayer,
    initializeGameWorld,
    initializeObstacles,
    checkObstacleCollision,
    performNormalAttack,
    performNormalAttackToMonster,
    useSkill,
    getNearestMonster,
    showDamage,
    pickupProp,
    generateLoot,
    checkExperience,
    calculateEnhancedSkill,
    initializeSoundSystem,
    playSound,
    onMonsterTalk,
    showMonsterSkillEffect,
    respawnPlayer,
    // Scene management
    initializeScenes,
    getCurrentSceneInfo,
    getCurrentSceneTeleporters,
    switchToScene,
    handleTeleporterInteraction,
    checkTeleporterCollision,
    startInvincibility,
    isPlayerInvincible
  }
})