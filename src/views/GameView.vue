<template>
   <div class="game-view">
    <SkillBar v-if="showSkillBar" @skill-used="onSkillUsed" />
    <div class="game-area" ref="gameArea" @click="handleGameAreaClick" @mousedown="onMouseDown" @contextmenu="onContextMenu" @mousemove="onMouseMove">
      <div class="game-scene">
        <div v-if="player" :class="['player-character', { 'invincible': isPlayerInvincible }]" :style="{ left: (player.x || 400) + 'px', top: (player.y || 300) + 'px', width: '40px', height: '40px' }">
          <div class="character-avatar">{{ getCharacterAvatar(player.class) }}</div>
          <div v-if="player.currentHealth > 0" class="attack-range-indicator"></div>
          <!-- 无敌状态光环效果 -->
        <div v-if="isPlayerInvincible" class="skill-effect effect-aura animation-aura" :style="{ color: 'gold', width: '60px', height: '60px', left: '-10px', top: '-10px', position: 'absolute', zIndex: '-1' }"></div>
        </div>

        <div v-for="damage in gameStore.damageNumbers" :key="damage.id" class="damage-number" :class="{ 'miss': damage.text === 'MISS', 'crit': damage.isCrit }" :style="{ left: (damage.x || 0) + 'px', top: ((damage.y || 0) - 30) + 'px', width: '60px', height: '20px' }">
          <span class="damage-text">{{ damage.text || (damage.value !== undefined ? damage.value : '') }}</span>
        </div>

        
        <!-- @click="attackMonster(monster)"  -->
        <div v-for="monster in (monsters || [])" :key="monster.id" 
        :class="{
          'monster-character': true,
          'poisoned': isMonsterPoisoned(monster),
          [monster.cssClass]: monster.cssClass
        }" 
        :style="{ left: (monster.x || 0) + 'px', top: (monster.y || 0) + 'px', width: '40px', height: '40px' }" 
        @contextmenu="handleMonsterRightClick(monster, $event)" 
        @mouseover="showCursorPointer(monster)" 
        @mouseleave="resetCursorStyle">
          <div class="monster-name">{{ monster.type }}</div>
          <div class="health-bar" v-if="monster.currentHealth && monster.maxHealth">
            <div class="health-fill" :style="{ width: `${(monster.currentHealth / monster.maxHealth) * 100}%` }"></div>
          </div>
          <div class="monster-avatar">{{ monster.avatar || '👹' }}</div>
        </div>

        <!-- 怪物尸体 -->
        <div v-for="corpse in (monsterCorpses || [])" :key="corpse.id" class="monster-corpse" 
        :style="{ left: (corpse.x || 0) + 'px', top: (corpse.y || 0) + 'px', width: '40px', height: '40px' }">
          <div class="corpse-name">{{ corpse.monsterType }}的尸体</div>
          <div class="corpse-avatar">{{ corpse.avatar || '💀' }}</div>
        </div>

        <!-- 玩家宠物 -->
        <div v-for="pet in (pets || [])" :key="pet.id" class="pet-character" 
        :style="{ left: (pet.x || 0) + 'px', top: (pet.y || 0) + 'px', width: '40px', height: '40px' }">
          <div class="pet-name">{{ pet.type }}(宠物)</div>
          <div class="health-bar" v-if="pet.currentHealth && pet.maxHealth">
            <div class="health-fill" :style="{ width: `${(pet.currentHealth / pet.maxHealth) * 100}%` }"></div>
          </div>
          <div class="pet-avatar">{{ pet.avatar || '👹' }}</div>
        </div>

        <div v-for="projectile in projectiles" :key="projectile.id" 
        :class="['projectile', { 'fireball': projectile.type === '火球术', 'iceball': projectile.type === '冰球术', 'lightningball': projectile.type === '雷电术' }]" 
        :data-type="projectile.type"
        :style="{
          left: (projectile.x || 0) + 'px', 
          top: (projectile.y || 0) + 'px',
          transform: (projectile.type === '风箭' || projectile.type === '毒箭') ? `rotate(${projectile.angle || 0}rad)` : 'none'
        }">
          {{ projectile.icon || '⚪' }}
        </div>

        <div v-for="item in items" :key="item.id" class="dropped-item" :style="{ left: (item.position?.x || item.x || 0) + 'px', top: (item.position?.y || item.y || 0) + 'px', borderColor: item.getColor ? item.getColor() : '#ffd700' }" @click="pickupItem(item)" @mouseenter="showDroppedItemTooltip(item, $event)" @mouseleave="hideDroppedItemTooltip">
          {{ item.icon || '⚔️' }}
        </div>

        <div v-for="prop in (props || [])" :key="prop.id" class="dropped-prop" :class="{ 'skill-stone': isSkillStone(prop) }" :style="{ left: (prop.x || 0) + 'px', top: (prop.y || 0) + 'px', borderColor: isSkillStone(prop) ? '#9932cc' : '#00ff80' }" @click="pickupProp(prop)" @mouseenter="isSkillStone(prop) && showPropTooltip(prop, $event)" @mouseleave="isSkillStone(prop) && hidePropTooltip">
          {{ prop.icon }}
        </div>

        <div v-for="obstacle in (obstacles || [])" :key="obstacle.id" class="obstacle" :style="{ left: (obstacle.x || 0) + 'px', top: (obstacle.y || 0) + 'px', width: (obstacle.width || 40) + 'px', height: (obstacle.height || 40) + 'px' }">
          <span>{{ getObstacleIcon(obstacle.type) }}</span>
        </div>

        <!-- 传送点 -->
        <div v-for="teleporter in teleporters" :key="teleporter.id" class="teleporter" 
        :style="{ 
          left: (teleporter.x || 0) + 'px', 
          top: (teleporter.y || 0) + 'px', 
          width: '60px', 
          height: '30px',
          border: '3px solid white',
          borderRadius: '50%',
          backgroundColor: 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '16px',
          cursor: 'default',
          transform: 'rotateX(70deg)', // 透视效果
          boxShadow: '0 0 15px white, 0 0 30px white, 0 0 45px rgba(255, 255, 255, 0.8)'
        }" 
        @mouseenter="showTeleporterTooltip(teleporter, $event)"
        @mouseleave="hideTeleporterTooltip"
        title="传送点 - 进入区域自动传送至: {{ teleporter.name }}">
          <div class="teleporter-core" 
          :style="{
            width: '12px',
            height: '12px',
            backgroundColor: 'white',
            borderRadius: '50%',
            boxShadow: '0 0 8px yellow, 0 0 16px white, 0 0 24px cyan',
            pointerEvents: 'none' // 防止核心元素干扰点击事件
          }"></div>
        </div>

        <!-- 技能特效 -->
        <div v-for="effect in (skillEffects || [])" :key="effect.id" class="skill-effect" :class="['effect-' + effect.type, 'animation-' + effect.animation]" :style="{
          left: (effect.x || 0) + 'px',
          top: (effect.y || 0) + 'px',
          width: (effect.size || 50) + 'px',
          height: (effect.size || 50) + 'px',
          color: effect.color || '#ffffff',
          backgroundColor: effect.color ? effect.color + '20' : 'rgba(255, 255, 255, 0.1)'
        }" :data-skill="effect.name">
          <div v-if="effect.type !== 'aura'" class="effect-icon">{{ effect.icon || '✨' }}</div>
        </div>
        
        <!-- 闪电链连接线条 -->
        <div v-for="effect in (skillEffects || [])" :key="'chain-' + effect.id" v-if="effect?.name === '闪电链' && effect?.source" class="lightning-chain-line" :style="{
          left: (effect?.source?.x || effect?.source?.position?.x || 0) + 'px',
          top: (effect?.source?.y || effect?.source?.position?.y || 0) + 'px',
          backgroundColor: effect?.color || '#ffffff',
          height: Math.sqrt(Math.pow((effect?.x || 0) - (effect?.source?.x || effect?.source?.position?.x || 0), 2) + Math.pow((effect?.y || 0) - (effect?.source?.y || effect?.source?.position?.y || 0), 2)) + 'px',
          transform: 'rotate(' + Math.atan2((effect?.y || 0) - (effect?.source?.y || effect?.source?.position?.y || 0), (effect?.x || 0) - (effect?.source?.x || effect?.source?.position?.x || 0)) + 'rad)'
        }"></div>
        
        <!-- 动态月亮 - 根据当前场景显示不同颜色和位置 -->
        <div 
          class="dynamic-moon" 
          :style="{
            left: (currentSceneMoon?.x || (typeof window !== 'undefined' ? window.innerWidth - 40 : 0)) + 'px', 
            top: (currentSceneMoon?.y || 40) + 'px',
            backgroundColor: currentSceneMoon?.color || '#8B0000',
            boxShadow: `0 0 15px 3px ${currentSceneMoon?.color ? currentSceneMoon.color.replace('#', 'rgba(255, 255, 255, 0.6)') : 'rgba(139, 0, 0, 0.6)'}`
          }"
        ></div>
        
        <!-- 流星效果 -->
        <div class="shooting-star"></div>
        <div class="shooting-star"></div>
        <div class="shooting-star"></div>
        
        <!-- 怪物对话框 -->
        <div v-for="dialogue in monsterDialogues" :key="dialogue.id" class="monster-dialogue" :style="{
          left: ((dialogue.speaker.x || dialogue.speaker.position?.x || 0) - 20) + 'px',
          top: ((dialogue.speaker.y || dialogue.speaker.position?.y || 0) - 60) + 'px'
        }">
          <div class="dialogue-bubble">{{ dialogue.text }}</div>
        </div>
      </div>
    </div>

    <EquipmentPanel v-if="showEquipmentPanel" />
    <InventoryPanel v-if="showInventoryPanel" />

    <div class="hud-stats">
      <div class="hud-bar ">
        <div class="bar-label">❤️</div>
        <div class="bar-container">
          <div class="bar-fill health" :style="{ width: healthPercentage + '%' }"></div>
          <span class="bar-text">{{ currentHealth }}/{{ maxHealth }}</span>
        </div>
      </div>

      <div class="hud-bar mana-bar">
        <div class="bar-label">💙</div>
        <div class="bar-container">
          <div class="bar-fill mana" :style="{ width: manaPercentage + '%' }"></div>
          <span class="bar-text">{{ currentMana }}/{{ maxMana }}</span>
        </div>
      </div>

      <div class="hud-bar exp-bar" @mouseenter="showExpTooltip = true" @mouseleave="showExpTooltip = false">
        <div class="bar-label">⭐</div>
        <div class="bar-container">
          <div class="bar-fill exp" :style="{ width: expPercentage + '%' }"></div>
          <span class="bar-text">Lv.{{ player?.level || 1 }}</span>
        </div>
        <div v-if="showExpTooltip" class="exp-tooltip">
          <div>当前经验: {{ player?.experience || 0 }}</div>
          <div>升级所需: {{ expNeeded }}</div>
        </div>
      </div>

      <div class="hud-scene-name">{{ currentSceneName }}</div>
    </div>

    <div v-if="player && player.currentHealth <= 0" class="death-screen">
      <div class="death-content">
        <h2>你已死亡</h2>
        <p>你被怪物击败了</p>
        <div class="death-timer">{{ deathTimer }}秒后自动复活</div>
      </div>
    </div>

    <div v-if="isPaused" class="pause-menu">
      <div class="pause-content">
        <h2>游戏暂停</h2>
        <div class="pause-actions">
          <button @click="resumeGame" class="resume-btn">继续游戏</button>
          <button @click="saveGame" class="save-btn">保存游戏</button>
          <button @click="loadGame" class="load-btn">读取游戏</button>
          <button @click="exitToMenu" class="exit-btn">退出菜单</button>
        </div>
      </div>
    </div>

    <div v-if="hoveredItem" class="dropped-item-tooltip" :style="{ left: tooltipPosition.x + 'px', top: tooltipPosition.y + 'px' }">
      <div class="tooltip-header" :style="{ color: hoveredItem?.getColor ? hoveredItem.getColor() : '#ffffff' }">
        {{ hoveredItem?.name || '未知物品' }}
      </div>
      <div class="tooltip-info">
        <div class="tooltip-rarity">稀有度: {{ hoveredItem?.rarity || '普通' }}</div>
        <div class="tooltip-level">等级: {{ hoveredItem?.level || 1 }}</div>
        <div v-if="hoveredItem?.type" class="tooltip-type">类型: {{ hoveredItem?.type }}</div>
      </div>
      <div v-if="hoveredItem?.affixes && hoveredItem?.affixes?.length > 0" class="tooltip-affixes">
        <div class="affix-title">词条属性:</div>
        <div v-for="affix in hoveredItem?.affixes" :key="affix?.id" class="affix-item">
          {{ affix?.name }}: {{ affix?.value }}{{ affix?.isPercentage ? '%' : '' }}
        </div>
      </div>
      <div v-if="hoveredItem?.socketCount > 0" class="tooltip-sockets">
          孔位: {{ hoveredItem?.socketCount }}
      </div>
    </div>

    <div v-if="hoveredProp" class="dropped-prop-tooltip" :style="{ left: propTooltipPosition.x + 'px', top: propTooltipPosition.y + 'px' }">
      <div class="tooltip-header" style="color: #9932cc">
        {{ hoveredProp?.name || '未知道具' }}
      </div>
      <div class="tooltip-info">
        <div class="tooltip-type">类型: {{ hoveredProp?.type || '技能' }}</div>
        <div class="tooltip-level">等级: {{ hoveredProp?.level || 1 }}/{{ hoveredProp?.maxLevel || 10 }}</div>
        <div v-if="hoveredProp?.isActive" class="tooltip-active">主动技能</div>
        <div v-else class="tooltip-passive">辅助技能</div>
      </div>
      <div v-if="hoveredProp?.manaCost" class="tooltip-manacost">
        魔法消耗: {{ hoveredProp?.manaCost }}
      </div>
      <div v-if="hoveredProp?.damage" class="tooltip-damage">
        基础伤害: {{ hoveredProp?.damage }}
      </div>
      <div v-if="hoveredProp?.cooldown" class="tooltip-cooldown">
        冷却时间: {{ hoveredProp?.cooldown / 1000 }}秒
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import SkillBar from '@/components/SkillBar.vue'
import EquipmentPanel from '@/components/EquipmentPanel.vue'
import InventoryPanel from '@/components/InventoryPanel.vue'
import { useGameStore } from '@/stores/game'
import { GAME_CONSTANTS } from '@/constants/gameConstants'
import obstacleImages from '@/game/resources/obstacleImages'

const router = useRouter()
const gameStore = useGameStore()

const gameArea = ref(null)
const isPaused = ref(false)
const deathTimer = ref(3)
const deathCountdown = ref(null)
const hoveredItem = ref(null)
const tooltipPosition = ref({ x: 0, y: 0 })
const hoveredProp = ref(null)
const propTooltipPosition = ref({ x: 0, y: 0 })
const showEquipmentPanel = ref(false)
const showInventoryPanel = ref(false)
const showSkillBar = ref(true) // 默认显示技能栏
const showExpTooltip = ref(false)
const currentSceneName = computed(() => {
  const sceneInfo = gameStore.getCurrentSceneInfo()
  return sceneInfo ? sceneInfo.name : '未知场景'
})
const mousePosition = ref({ x: 400, y: 300 })
const monsterDialogues = ref([])
// 平滑移动相关变量
const targetPosition = ref(null)
const moveSpeed = 5 // 调整这个值来控制移动速度

// 重力和飞行相关变量
const airTimeStart = ref(null) // 开始在空中的时间
const maxAirTime = 3000 // 最大空中时间（3秒）

const audioContext = ref(null)
const bgmAudio = ref(null)

const player = computed(() => gameStore.player)
const monsters = computed(() => gameStore.monsters)
const items = computed(() => gameStore.items)
const props = computed(() => gameStore.props)
const obstacles = computed(() => gameStore.obstacles)
const projectiles = computed(() => gameStore.projectiles)
const skillEffects = computed(() => gameStore.skillEffects)
const monsterCorpses = computed(() => gameStore.monsterCorpses)
const pets = computed(() => gameStore.pets)
const skillBarSlots = computed(() => gameStore.skillBarSlots)
const equipmentPosition = computed(() => gameStore.equipmentPosition)
const inventoryPosition = computed(() => gameStore.inventoryPosition)
const poisonEffects = computed(() => gameStore.poisonEffects || [])
const teleporters = computed(() => gameStore.getCurrentSceneTeleporters() || [])

const currentHealth = computed(() => player.value?.currentHealth || 0)
const maxHealth = computed(() => gameStore.totalHealth || 0)
const currentMana = computed(() => player.value?.currentMana || 0)
const maxMana = computed(() => gameStore.totalMana || 0)

// 获取当前场景的月亮信息
const currentSceneMoon = computed(() => {
  const currentSceneInfo = gameStore.getCurrentSceneInfo()
  return currentSceneInfo?.moon || null
})

const showDamage = (x, y, damage) => {
  const damageText = typeof damage === 'number' ? Math.floor(damage).toString() : damage.toString()
  const damageObj = {
    id: `damage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    x: x || 0,
    y: (y || 0) - 30,
    text: damageText
  }

  if (gameStore.damageNumbers) {
    gameStore.damageNumbers.push(damageObj)
    setTimeout(() => {
      const index = gameStore.damageNumbers.findIndex(d => d.id === damageObj.id)
      if (index > -1) {
        gameStore.damageNumbers.splice(index, 1)
      }
    }, 1000)
  }
}

const healthPercentage = computed(() => {
  return maxHealth.value > 0 ? (currentHealth.value / maxHealth.value) * 100 : 0
})

const manaPercentage = computed(() => {
  return maxMana.value > 0 ? (currentMana.value / maxMana.value) * 100 : 0
})

const expPercentage = computed(() => {
  if (!player.value) return 0
  const currentExp = player.value.experience || 0
  const level = player.value.level || 1
  const expNeeded = Math.floor(100 * Math.pow(1.1, level - 1))
  return (currentExp / expNeeded) * 100
})

const expNeeded = computed(() => {
  if (!player.value) return 0
  const level = player.value.level || 1
  return Math.floor(100 * Math.pow(1.1, level - 1))
})

// 检查玩家是否处于无敌状态
const isPlayerInvincible = computed(() => {
  if (!player.value) return false
  return gameStore.isPlayerInvincible?.() || player.value.invincible || false
})

// 检查怪物是否中毒
const isMonsterPoisoned = (monster) => {
  return poisonEffects.value.some(effect => effect.targetId === monster.id)
}

const isOnCooldown = (skill) => {
  if (!skill) return false
  const currentTime = Date.now()
  return currentTime - skill.lastUsedTime < skill.cooldown
}

const getCharacterAvatar = (characterClass) => {
  const avatars = {
    '战士': '⚔️',
    '法师': '🧙',
    '盗贼': '🗡️',
    '萨满': '🔮',
    '德鲁伊': '🌿',
    '亡灵法师': '💀',
    '骑士': '🛡️',
    '牧师': '✨'
  }
  return avatars[characterClass] || '👤'
}

// 启动自动复活倒计时
const startAutoResurrection = () => {
  // 重置倒计时
  deathTimer.value = 3
  
  // 清除任何现有的倒计时
  if (deathCountdown.value) {
    clearInterval(deathCountdown.value)
    deathCountdown.value = null
  }
  
  // 启动新的倒计时
  deathCountdown.value = setInterval(() => {
    deathTimer.value--
    if (deathTimer.value <= 0) {
      // 时间到，自动复活
      autoResurrect()
    }
  }, 1000)
}

// 自动复活
const autoResurrect = () => {
  // 使用store中的复活功能，该功能会将玩家传送回出生点
  if (gameStore.respawnPlayer) {
    gameStore.respawnPlayer();
  } else {
    // 如果store中的复活功能不可用，则执行基本复活
    if (player.value) {
      player.value.currentHealth = player.value.maxHealth
      player.value.currentMana = player.value.maxMana
      // 重置位置到初始出生点
      player.value.x = 100;
      player.value.y = window.innerHeight - 100;
      if (player.value.position) {
        player.value.position.x = 100;
        player.value.position.y = window.innerHeight - 100;
      }
    }
  }
  // 清除倒计时
  if (deathCountdown.value) {
    clearInterval(deathCountdown.value)
    deathCountdown.value = null
  }
  // 重置倒计时显示
  deathTimer.value = 3
}

const resurrect = () => {
  autoResurrect()
}

const restartGame = () => {
  if (confirm('确定要重新开始游戏吗？进度将会丢失。')) {
    router.push('/character-selection')
  }
}

const resumeGame = () => {
  isPaused.value = false
}

const pauseGame = () => {
  isPaused.value = true
}

const saveGame = () => {
  // alert('游戏保存成功！')
  resumeGame()
}

const loadGame = () => {
  // alert('游戏读取成功！')
  resumeGame()
}

const exitToMenu = () => {
  // if (confirm('确定要退出到主菜单吗？')) {
    router.push('/character-selection')
  // }
}

const startDeathCountdown = () => {
  deathTimer.value = 3
  deathCountdown.value = setInterval(() => {
    deathTimer.value--
    if (deathTimer.value <= 0) {
      clearInterval(deathCountdown.value)
      restartGame()
    }
  }, 1000)
}

const onKeyDown = (event) => {
  // 检查玩家是否死亡
  const isPlayerDead = player.value && player.value.currentHealth <= 0;

  if (event.key === 'Escape') {
    if (isPlayerDead) {
      // 如果玩家死亡，按ESC尝试复活
      resurrect();
      return
    }
    isPaused.value = !isPaused.value
    return
  }

  // 如果玩家死亡，允许按R键复活
  if (isPlayerDead && (event.key === 'r' || event.key === 'R')) {
    resurrect();
    return
  }

  if (event.key === 'g' || event.key === 'G') {
    showEquipmentPanel.value = !showEquipmentPanel.value
    return
  }

  if (event.key === 'b' || event.key === 'B') {
    showInventoryPanel.value = !showInventoryPanel.value
    return
  }

  if (event.key === 't' || event.key === 'T') {
    showSkillBar.value = !showSkillBar.value
    return
  }

  if (event.key === ' ' || event.key === 'Space') {
    console.log('onKeyDown performNormalAttack')
    if (player.value && !player.value.isDead() && !isPaused.value && gameStore.performNormalAttack) {
      gameStore.performNormalAttack()
    }
    return
  }

  // 方向键控制移动
  if (player.value && !player.value.isDead() && !isPaused.value) {
    const playerX = player.value.x || player.value.position?.x || 0
    const playerY = player.value.y || player.value.position?.y || 0
    let newX = playerX
    let newY = playerY
    let moved = false

    switch (event.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        newY -= moveSpeed
        moved = true
        break
      case 'ArrowDown':
      case 's':
      case 'S':
        newY += moveSpeed
        moved = true
        break
      case 'ArrowLeft':
      case 'a':
      case 'A':
        newX -= moveSpeed
        moved = true
        break
      case 'ArrowRight':
      case 'd':
      case 'D':
        newX += moveSpeed
        moved = true
        break
    }

    if (moved && gameStore.movePlayer) {
      // 限制玩家只能在合理范围内移动（防止超出边界）
      const boundedNewY = Math.max(50, Math.min(window.innerHeight - 50, newY)); // 限制y坐标在50到屏幕底部-50像素之间
      gameStore.movePlayer(newX, boundedNewY)
    }
  }

  const skillKeys = ['q', 'w', 'e', 'r', 'a', 's', 'd', 'f', 'z', 'x']
  const skillIndex = skillKeys.indexOf(event.key.toLowerCase())

  if (skillIndex !== -1 && player.value && !player.value.isDead() && !isPaused.value) {
    const skill = skillBarSlots.value[skillIndex]
    if (skill && skill.name && !isOnCooldown(skill)) {
      // 直接调用 gameStore.useSkill，传递鼠标位置
      if (gameStore.useSkill) {
        gameStore.useSkill(skillIndex, null, mousePosition.value?.x, mousePosition.value?.y)
      }
    }
  }
}

const onMouseDown = (event) => {
  if (!player.value || player.value.isDead() || isPaused.value) return

  const rect = gameArea.value.getBoundingClientRect()
  const mouseX = event.clientX - rect.left
  const mouseY = event.clientY - rect.top

  mousePosition.value = { x: mouseX, y: mouseY }

  if (event.button === 0) {
    hoveredItem.value = null
    hoveredProp.value = null

    const clickedMonster = monsters.value.find(monster => {
      if (monster.isDead()) return false
      const distance = Math.sqrt(
        Math.pow(mouseX - (monster.x || monster.position?.x || 0), 2) +
        Math.pow(mouseY - (monster.y || monster.position?.y || 0), 2)
      )
      return distance < 50
    })

    if (!clickedMonster) {
      // 设置目标位置用于平滑移动，允许全区域移动
      targetPosition.value = { 
        x: mouseX, 
        y: Math.max(50, Math.min(window.innerHeight - 50, mouseY)) // 限制y坐标在50到屏幕底部-50像素之间
      }
    }
  }

  if (event.button === 2) {
    const attackDistance = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.AREA_ATTACK_RANGE;
    
    const x = player.value.x || player.value.position?.x || 0
    const y = player.value.y || player.value.position?.y || 0


    const clickedMonster = monsters.value.find(monster => {
      if (monster.isDead()) return false


      const rangeDistance = Math.sqrt(
        Math.pow(x - (monster.x || monster.position?.x || 0), 2) +
        Math.pow(y - (monster.y || monster.position?.y || 0), 2)
      )

      if(rangeDistance > attackDistance) return false;

      const distance = Math.sqrt(
        Math.pow(mouseX - (monster.x || monster.position?.x || 0), 2) +
        Math.pow(mouseY - (monster.y || monster.position?.y || 0), 2)
      )

      return distance < GAME_CONSTANTS.PLAYER_WIDTH
    })

    if (clickedMonster) {
      if (gameStore.performNormalAttackToMonster) {
        gameStore.performNormalAttackToMonster(clickedMonster)
      }
    }
  }
}

const onMouseMove = (event) => {
  if (!gameArea.value) return
  
  const rect = gameArea.value.getBoundingClientRect()
  const mouseX = event.clientX - rect.left
  const mouseY = event.clientY - rect.top
  
  // console.log('=== onMouseMove ===')
  // console.log('鼠标位置:', mouseX, mouseY)
  // console.log('gameStore.mouseX (修改前):', gameStore.mouseX)
  // console.log('gameStore.mouseY (修改前):', gameStore.mouseY)
  
  // 更新gameStore中的鼠标位置
  gameStore.mouseX = mouseX
  gameStore.mouseY = mouseY
  
  // 同时更新本地的mousePosition
  mousePosition.value = { x: mouseX, y: mouseY }
  
  // console.log('gameStore.mouseX (修改后):', gameStore.mouseX)
  // console.log('gameStore.mouseY (修改后):', gameStore.mouseY)
}

const onContextMenu = (event) => {
  event.preventDefault()
  event.stopPropagation()

  if (player.value && !player.value.isDead() && !isPaused.value) {
    performAreaAttack()
  }
}

 const onSkillUsed = (skill, slotIndex, mousePos) => {
  console.log('=== GameView.onSkillUsed START ===')
  console.log('Skill used:', skill.name, 'from slot:', slotIndex)
  console.log('传递的mousePos:', mousePos)
  console.log('mousePosition.value:', mousePosition.value)
  console.log('gameStore.mouseX:', gameStore.mouseX)
  console.log('gameStore.mouseY:', gameStore.mouseY)
  
  if (skill && gameStore.useSkill) {
    const target = gameStore.getNearestMonster()
    
    // 优先使用传递的鼠标位置，其次使用本地mousePosition，最后使用gameStore中的鼠标位置
    const finalMousePos = mousePos || mousePosition.value || { x: gameStore.mouseX, y: gameStore.mouseY } || { x: 400, y: 300 }
    
    console.log('传递给useSkill的鼠标位置:', finalMousePos)
    
    gameStore.useSkill(slotIndex, target, finalMousePos)
  }
  
  console.log('=== GameView.onSkillUsed END ===')
}

const handleGameAreaClick = (event) => {
}

const updateEquipmentPosition = (x, y) => {
  gameStore.updateEquipmentPosition(x, y)
}

const updateInventoryPosition = (x, y) => {
  gameStore.updateInventoryPosition(x, y)
}

const pickupItem = (item) => {
  if (item && gameStore.playerInventory) {
    const itemToAdd = {
      ...item,
      getColor: function() {
        const colors = {
          '普通': '#ffffff',
          '魔法': '#0080ff',
          '稀有': '#ffd700',
          '传奇': '#ff0000'
        }
        return colors[this.rarity] || '#ffffff'
      }
    }

    console.log('pickupItem',item)
    gameStore.playerInventory.push(itemToAdd)
    console.log('Picked up item:', item.name, 'Inventory size:', gameStore.playerInventory.length)

    if (gameStore.items) {
      const index = gameStore.items.findIndex(i => i.id === item.id)
      if (index > -1) {
        gameStore.items.splice(index, 1)
      }

      showDamage(
        item.position?.x || item.x || 0,
        item.position?.y || item.y || 0,
        '+1'
      )
      playSound('pickup')
    }
  }
}

const pickupProp = (prop) => {
  if (!prop || !player.value) return

  if (prop.name && prop.icon && !['health', 'mana', 'buff', 'gold'].includes(prop.type)) {
    if (gameStore.playerInventory) {
      const skillStoneToAdd = {
        ...prop,
        getColor: function() {
          return '#9932cc'
        }
      }
      console.log('pickupProp',skillStoneToAdd)
      gameStore.playerInventory.push(skillStoneToAdd)
      showDamage(prop.x, prop.y, `获得技能石: ${prop.name}`)
      playSound('pickup')
    }

    const index = props.value.findIndex(p => p.id === prop.id)
    if (index > -1) {
      props.value.splice(index, 1)
    }
    return
  }

  switch (prop.type) {
    case 'health':
      player.value.currentHealth = 
        player.value.currentHealth + prop.value
      showDamage(prop.x, prop.y, `+${prop.value} HP`)
      playSound('pickup')
      break

    case 'mana':
      player.value.currentMana =
        player.value.currentMana + prop.value
      showDamage(prop.x, prop.y, `+${prop.value} MP`)
      playSound('pickup')
      break

    case 'buff':
      player.value.strength += Math.floor(prop.value * 0.3)
      player.value.intelligence += Math.floor(prop.value * 0.3)
      player.value.agility += Math.floor(prop.value * 0.3)
      showDamage(prop.x, prop.y, 'BUFF!')
      playSound('pickup')
      break

    case 'gold':
      showDamage(prop.x, prop.y, `+${prop.value}G`)
      playSound('pickup')
      break
  }

  const index = props.value.findIndex(p => p.id === prop.id)
  if (index > -1) {
    props.value.splice(index, 1)
  }
}

const attackMonster = (monster) => {
    console.log('attackMonster')
  if (!player.value || player.value.isDead() || isPaused.value || monster.isDead()) return

  playSound('attack')

  const distance = Math.sqrt(
    Math.pow((player.value.x || 0) - (monster.x || monster.position?.x || 0), 2) +
    Math.pow((player.value.y || 0) - (monster.y || monster.position?.y || 0), 2)
  )

  const attackRange = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.MELEE_ATTACK_RANGE
  if (distance <= attackRange) {
    if (gameStore.performNormalAttackToMonster) {
      gameStore.performNormalAttackToMonster(monster)
    } else if (gameStore.performNormalAttack) {
      gameStore.performNormalAttack()
    }
    playSound('hit')
  } else {
    if (gameStore.movePlayer) {
      const moveX = (monster.x || monster.position?.x || 0) - 30
      const moveY = (monster.y || monster.position?.y || 0) - 30
      gameStore.movePlayer(moveX, moveY)
    }
  }
}

const useSkill = (skill, slotIndex, mousePos) => {
  if (!skill || !player.value || player.value.isDead() || isPaused.value) return

  if (isOnCooldown(skill)) {
    console.log('Skill is on cooldown:', skill.name)
    return
  }

  playSound('skill')

  if (gameStore.useSkill) {
    const target = gameStore.getNearestMonster()
    gameStore.useSkill(slotIndex, target, mousePos)
    playSound('hit')
  }
}

const performAreaAttack = () => {
  const attackRange = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.AREA_ATTACK_RANGE
  // const playerX = player.value.x || player.value.position?.x || 0
  // const playerY = player.value.y || player.value.position?.y || 0
  
  // let x = gameStore.mouseX;
  // let y = gameStore.mouseY;
  let x = player.value.x || player.value.position?.x || 0
  let y = player.value.y || player.value.position?.y || 0

  let max = 9999999;

  let onlyMonster = null;
  let monstersInRange = monsters.value.filter(monster => {
    if (!monster || monster.isDead()) return false

    const monsterX = monster.x || monster.position?.x || 0
    const monsterY = monster.y || monster.position?.y || 0

    const distance = Math.sqrt(
      Math.pow(x - monsterX, 2) +
      Math.pow(y - monsterY, 2)
    )

    if( distance <= attackRange ) {
      if(distance < max) {
        max = distance;
        onlyMonster = monster;
        return true;
      } else {
        return false;
      }
    }
  })

  if(onlyMonster)  {
    monstersInRange = [];
    let x = gameStore.mouseX;
    let y = gameStore.mouseY;
    const monsterX = onlyMonster.x || onlyMonster.position?.x || 0
    const monsterY = onlyMonster.y || onlyMonster.position?.y || 0
    const distance = Math.sqrt(
      Math.pow(x - monsterX, 2) +
      Math.pow(y - monsterY, 2)
    )
    if(distance < 0.01) {
      monstersInRange.append(onlyMonster);
    }
  }

  monstersInRange.forEach(monster => {
    console.log('performAreaAttack')
    if (gameStore.performNormalAttackToMonster) {
      gameStore.performNormalAttackToMonster(monster)
    }
  })

  if (monstersInRange.length === 0 && gameStore.performNormalAttack) {
    console.log('No monsters in range, performing normal attack')
    // gameStore.performNormalAttack()
  }
}

const handleMonsterRightClick = (monster, event) => {
  event.preventDefault()
  event.stopPropagation()
  console.log('Monster right clicked:', monster.id, 'Type:', monster.type, 'HP:', monster.currentHealth, '/', monster.maxHealth)
  performAreaAttack()
}

const showCursorPointer = (monster) => {
  if (!monster || !player.value) {
    document.body.style.cursor = 'default'
    return
  }

  const distance = Math.sqrt(
    Math.pow((player.value.x || 0) - (monster.x || monster.position?.x || 0), 2) +
    Math.pow((player.value.y || 0) - (monster.y || monster.position?.y || 0), 2)
  )

  const attackRange = GAME_CONSTANTS.PLAYER_WIDTH * GAME_CONSTANTS.MELEE_ATTACK_RANGE
  if (distance <= attackRange) {
    document.body.style.cursor = 'pointer'
  } else {
    document.body.style.cursor = 'not-allowed'
  }
}

const hideCursorPointer = () => {
  document.body.style.cursor = 'default'
}

const showDroppedItemTooltip = (item, event) => {
  hoveredItem.value = item
  tooltipPosition.value = {
    x: event.clientX + 15,
    y: event.clientY + 15
  }
}

const hideDroppedItemTooltip = () => {
  hoveredItem.value = null
}

const isSkillStone = (prop) => {
  if (!prop) return false
  return prop.name && prop.icon &&
         prop.type &&
         !['health', 'mana', 'buff', 'gold'].includes(prop.type)
}

const showPropTooltip = (prop, event) => {
  hoveredProp.value = prop
  propTooltipPosition.value = {
    x: event.clientX + 15,
    y: event.clientY + 15
  }
}

const hidePropTooltip = () => {
  hoveredProp.value = null
}

// 传送点提示工具函数
const showTeleporterTooltip = (teleporter, event) => {
  // 显示一个自定义提示框
  const tooltip = document.createElement('div')
  tooltip.className = 'teleporter-tooltip'
  tooltip.style.cssText = `
    position: fixed;
    left: ${event.clientX + 15}px;
    top: ${event.clientY + 15}px;
    background: rgba(0, 0, 0, 0.8);
    color: #00ffea;
    padding: 8px 12px;
    border-radius: 4px;
    font-size: 14px;
    z-index: 10000;
    pointer-events: none;
    border: 1px solid #00ffea;
    box-shadow: 0 0 10px rgba(0, 255, 234, 0.5);
  `
  tooltip.innerHTML = `
    <div><strong>${teleporter.name}</strong></div>
    <div style="font-size: 12px; margin-top: 4px;">点击传送至下一场景</div>
  `
  
  document.body.appendChild(tooltip)
  
  // 保存tooltip引用以便移除
  if (!window.teleporterTooltip) {
    window.teleporterTooltip = []
  }
  window.teleporterTooltip.push(tooltip)
}

const hideTeleporterTooltip = () => {
  // 移除所有传送点提示框
  if (window.teleporterTooltip) {
    window.teleporterTooltip.forEach(tooltip => {
      if (tooltip.parentNode) {
        tooltip.parentNode.removeChild(tooltip)
      }
    })
    window.teleporterTooltip = []
  }
}

// 切换场景
const switchToScene = (sceneId) => {
  gameStore.switchToScene(sceneId)
}

// 处理图片加载失败的情况
const handleImageError = (obstacle) => {
  // 图片加载失败时，将障碍物的icon属性设置为对应类型的默认图标
  if (!obstacle.icon) {
    if (obstacle.type === 'tree') {
      obstacle.icon = '🌳'
    } else if (obstacle.type === 'rock') {
      obstacle.icon = '🪨'
    } else if (obstacle.type === 'bush') {
      obstacle.icon = '🌿'
    } else {
      obstacle.icon = '🪨' // 默认图标
    }
  }
}

// 根据障碍物类型返回对应的图标
const getObstacleIcon = (type) => {
  switch (type) {
    case 'tree':
      return '🌳';
    case 'rock':
      return '🪨';
    case 'bush':
      return '🌿';
    default:
      return '🪨'; // 默认图标
  }
}

const initAudio = () => {
  audioContext.value = new (window.AudioContext || window.webkitAudioContext)()
}

const playSound = (soundName) => {
  if (!audioContext.value) return

  const ctx = audioContext.value
  const oscillator = ctx.createOscillator()
  const gainNode = ctx.createGain()

  oscillator.connect(gainNode)
  gainNode.connect(ctx.destination)

  switch (soundName) {
    case 'attack':
      oscillator.type = 'triangle'
      oscillator.frequency.setValueAtTime(200, ctx.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1)
      gainNode.gain.setValueAtTime(0.2, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1)
      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.1)
      break
    case 'skill':
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(400, ctx.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.15)
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15)
      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.15)
      break
    case 'hit':
      oscillator.type = 'square'
      oscillator.frequency.setValueAtTime(150, ctx.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.05)
      gainNode.gain.setValueAtTime(0.2, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05)
      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.05)
      break
    case 'pickup':
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(600, ctx.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.1)
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1)
      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.1)
      break
    case 'levelUp':
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.type = 'sine'
        const freq = 440 + i * 110
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15)
        gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.15)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.15 + 0.2)
        osc.start(ctx.currentTime + i * 0.15)
        osc.stop(ctx.currentTime + i * 0.15 + 0.2)
      }
      return
    case 'death':
      oscillator.type = 'sawtooth'
      oscillator.frequency.setValueAtTime(300, ctx.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.5)
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.5)
      break
  }
}

const playBGM = () => {
  if (!audioContext.value) return

  const ctx = audioContext.value
  bgmAudio.value = {
    oscillators: [],
    gainNode: ctx.createGain(),
    isPlaying: false,
    interval: null
  }

  const bgm = bgmAudio.value
  bgm.gainNode.connect(ctx.destination)
  bgm.gainNode.gain.value = 0.1

  const melody = [220, 261, 330, 293, 220, 261, 392, 330]
  let noteIndex = 0

  const playNote = () => {
    if (!bgm.isPlaying) return

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = melody[noteIndex % melody.length]
    osc.connect(bgm.gainNode)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.3)

    noteIndex++
  }

  bgm.interval = setInterval(playNote, 300)
  bgm.isPlaying = true
}

const stopBGM = () => {
  if (bgmAudio.value) {
    bgmAudio.value.isPlaying = false
    if (bgmAudio.value.interval) {
      clearInterval(bgmAudio.value.interval)
    }
  }
}

// 监听场景变化，切换场景时重置目标位置
const currentScene = computed(() => gameStore.currentScene)
let previousScene = currentScene.value

window.playSound =(sound) => {
    playSound(sound)
}

window.playLevelUpSound = () => {
  playSound('levelUp')
}

window.playDeathSound = () => {
  playSound('death')
}

let gameLoop = null

onMounted(() => {
  // 监听场景变化
  const sceneWatcher = setInterval(() => {
    if (currentScene.value !== previousScene) {
      // 场景发生变化，重置目标位置
      targetPosition.value = null
      previousScene = currentScene.value
      console.log(`场景已切换到: ${currentScene.value}`)
    }
  }, 100); // 每100ms检查一次场景变化

  initAudio()
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('mousedown', onMouseDown)
  window.addEventListener('contextmenu', onContextMenu)

  // 全局函数：显示怪物对话
  window.showMonsterDialogue = (speaker, dialogue) => {
    // 创建对话对象
    const dialogueObj = {
      id: `dialogue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      speaker: speaker,
      text: dialogue,
      timestamp: Date.now(),
      duration: 5000 // 5秒后消失
    }
    
    // 添加到对话列表
    monsterDialogues.value.push(dialogueObj)
    
    // 返回对话框ID，便于后续清理
    return dialogueObj.id
  }

  // 初始化场景数据（仅在未初始化时进行）
  if (!gameStore.sceneData?.value || Object.keys(gameStore.sceneData.value).length === 0) {
    gameStore.initializeScenes()
  }

  // 设置全局gameStore引用，供怪物技能系统使用
  window.gameStore = gameStore

  playBGM()

  // 检测玩家死亡状态并启动自动复活倒计时
  let wasAlive = true;
  
  gameLoop = setInterval(() => {
    gameStore.updateGame()
    
    // 检查玩家是否与传送点碰撞并处理传送
    gameStore.handleTeleporterInteraction()
    
    // 检查玩家死亡状态并启动自动复活倒计时
    if (player.value) {
      const isAlive = player.value.currentHealth > 0;
      
      if (wasAlive && !isAlive) {
        // 玩家刚刚死亡，启动自动复活倒计时
        startAutoResurrection();
      }
      
      wasAlive = isAlive;
    }
    
    // 平滑移动玩家到目标位置
    if (targetPosition.value && player.value && wasAlive) {
      const playerX = player.value.x || player.value.position?.x || 0
      const playerY = player.value.y || player.value.position?.y || 0
      
      const dx = targetPosition.value.x - playerX
      const dy = targetPosition.value.y - playerY
      const distance = Math.sqrt(dx * dx + dy * dy)
      
      if (distance > 2) { // 如果距离大于2像素，则移动
        const moveX = (dx / distance) * moveSpeed
        const moveY = (dy / distance) * moveSpeed
        
        const newX = playerX + moveX
        const newY = playerY + moveY
        
        // 限制玩家只能在合理范围内移动（防止超出边界）
        const boundedNewY = Math.max(50, Math.min(window.innerHeight - 50, newY)); // 限制y坐标在50到屏幕底部-50像素之间
        
        if (gameStore.movePlayer) {
          gameStore.movePlayer(newX, boundedNewY)
        }
      } else {
        // 到达目标位置，清除目标
        targetPosition.value = null
      }
    }
    
    // 清理死亡怪物的对话框和超时的对话框
    const currentTime = Date.now();
    const activeMonsterIds = new Set(); // 存储活跃怪物的ID
    
    // 获取所有活跃怪物的ID
    if (monsters.value && Array.isArray(monsters.value)) {
      for (const monster of monsters.value) {
        if (monster && !monster.isDead?.()) {
          activeMonsterIds.add(monster.id);
        }
      }
    }
    
    // 过滤掉死亡怪物的对话框和超时的对话框
    monsterDialogues.value = monsterDialogues.value.filter(dialogue => {
      // 检查说话的怪物是否还活着
      const isSpeakerAlive = dialogue.speaker && activeMonsterIds.has(dialogue.speaker.id);
      
      // 检查是否超时
      const isTimeout = currentTime - dialogue.timestamp >= dialogue.duration;
      
      // 如果怪物死亡或对话超时，则不保留此对话框
      return isSpeakerAlive && !isTimeout;
    });
    
    // 重力系统：如果玩家在天空中停留超过3秒，自动下落
    if (player.value && wasAlive) {
      const playerY = player.value.y || player.value.position?.y || 0;
      
      // 检查玩家是否在"天空"区域（y坐标小于300）
      if (playerY < 300) {
        // 如果还没有记录空中开始时间，则记录
        if (!airTimeStart.value) {
          airTimeStart.value = currentTime;
        } else if (currentTime - airTimeStart.value > maxAirTime) {
          // 如果在空中时间超过3秒，强制下降到安全区域
          const newPlayerY = Math.min(300, window.innerHeight - 50); // 下降到地面区域
          if (gameStore.movePlayer) {
            const playerX = player.value.x || player.value.position?.x || 0;
            gameStore.movePlayer(playerX, newPlayerY);
          }
          airTimeStart.value = null; // 重置空中时间
        }
      } else {
        // 如果玩家不在天空区域，重置空中时间
        airTimeStart.value = null;
      }
    }
  }, 16)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('mousedown', onMouseDown)
  window.removeEventListener('contextmenu', onContextMenu)
  if (deathCountdown.value) {
    clearInterval(deathCountdown.value)
  }
  if (gameLoop) {
    clearInterval(gameLoop)
  }
})
</script>

<style scoped>
.game-view {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: linear-gradient(135deg, #3a3a5e, #2f2f4e);
}

.game-area {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.game-scene {
  position: relative;
  width: 100%;
  height: 100%;
  background: linear-gradient(to bottom, 
    #4a5a8a 0%,     /* 较亮的天空蓝 */
    #5a4a7a 20%,    /* 较亮的紫色 */
    #6a7a9c 40%,    /* 较亮的蓝紫 */
    #8aaac0 60%,    /* 较亮的天蓝色 */
    #8D7B68 70%,    /* 棕色/泥土色 */
    #8D7B68 100%);  /* 棕色/泥土色 */
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  overflow: hidden;
  animation: skyShift 1200s ease-in-out infinite alternate;
  /* 移除雾化效果以增加清晰度 */
  filter: none;
}

/* 轻微的大气效果 */
.game-scene::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, transparent 100%);
  pointer-events: none;
  z-index: 1;
}

/* 星空和云朵效果 */
.game-scene::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 60%;
  background: 
    /* 星星效果 */
    radial-gradient(1.5px 1.5px at 10% 15%, rgba(255, 255, 255, 0.9) 0%, transparent 100%),
    radial-gradient(1px 1px at 25% 8%, rgba(255, 255, 255, 0.7) 0%, transparent 100%),
    radial-gradient(1.2px 1.2px at 40% 12%, rgba(255, 255, 255, 0.8) 0%, transparent 100%),
    radial-gradient(1px 1px at 55% 5%, rgba(255, 255, 255, 0.6) 0%, transparent 100%),
    radial-gradient(1.3px 1.3px at 70% 18%, rgba(255, 255, 255, 0.85) 0%, transparent 100%),
    radial-gradient(1px 1px at 85% 10%, rgba(255, 255, 255, 0.75) 0%, transparent 100%),
    radial-gradient(1.4px 1.4px at 92% 25%, rgba(255, 255, 255, 0.9) 0%, transparent 100%),
    radial-gradient(1px 1px at 5% 30%, rgba(255, 255, 255, 0.65) 0%, transparent 100%),
    radial-gradient(1.1px 1.1px at 18% 40%, rgba(255, 255, 255, 0.7) 0%, transparent 100%),
    radial-gradient(1.3px 1.3px at 35% 35%, rgba(255, 255, 255, 0.75) 0%, transparent 100%),
    /* 云朵效果 */
    radial-gradient(circle at 15% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%),
    radial-gradient(circle at 50% 15%, rgba(255, 255, 255, 0.08) 0%, transparent 50%),
    radial-gradient(circle at 85% 25%, rgba(255, 255, 255, 0.12) 0%, transparent 50%),
    radial-gradient(circle at 30% 35%, rgba(255, 255, 255, 0.07) 0%, transparent 50%),
    radial-gradient(circle at 70% 40%, rgba(255, 255, 255, 0.09) 0%, transparent 50%);
  animation: starTwinkle 4s ease-in-out infinite alternate;
  pointer-events: none;
  z-index: 2;
}

/* 流星效果 */
.shooting-star {
  position: absolute;
  top: 20%;
  left: 10%;
  width: 2px;
  height: 2px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 50%;
  box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.8);
  animation: shoot 30s linear infinite;
  z-index: 3;
}

.shooting-star:nth-child(2) {
  top: 40%;
  left: 20%;
  animation-delay: -10s;
  width: 1.5px;
}

.shooting-star:nth-child(3) {
  top: 60%;
  left: 30%;
  animation-delay: -20s;
  width: 1px;
}

@keyframes shoot {
  0% {
    transform: translateX(0) translateY(0) rotate(45deg);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  100% {
    transform: translateX(100vw) translateY(100vh) rotate(45deg);
    opacity: 0;
  }
}

/* 地面纹理效果 */
.game-scene::backdrop {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  top: 60%;
  background: 
    repeating-linear-gradient(
      45deg,
      #bfa96d,  /* 土黄色 */
      #bfa96d 15px,
      #a68a4f 15px,
      #a68a4f 30px
    ),
    repeating-linear-gradient(
      -45deg,
      #bfa96d,  /* 土黄色 */
      #bfa96d 15px,
      #9d7d48 15px,
      #9d7d48 30px
    );
  background-blend-mode: overlay;
  animation: groundTexture 600s linear infinite;
  pointer-events: none;
  z-index: 0;
}

@keyframes clouds {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

@keyframes clouds2 {
  0% {
    transform: translateX(100%);
  }
  100% {
    transform: translateX(-100%);
  }
}

@keyframes skyShift {
  0% {
    background: linear-gradient(to bottom, #4a5a8a 0%, #5a4a7a 20%, #6a7a9c 40%, #8aaac0 60%, #8D7B68 70%, #8D7B68 100%);
    filter: brightness(1.2) contrast(1.1);
  }
  25% {
    background: linear-gradient(to bottom, #5a6a9a 0%, #6a5a8a 20%, #7a8aac 40%, #9abadd 60%, #A1887F 70%, #A1887F 100%);
    filter: brightness(1.3) contrast(1.15);
  }
  50% {
    background: linear-gradient(to bottom, #6a7aac 0%, #7a6a9a 20%, #8a9bbd 40%, #abcbe0 60%, #BCAAA4 70%, #BCAAA4 100%);
    filter: brightness(1.4) contrast(1.2);
  }
  75% {
    background: linear-gradient(to bottom, #5a6a9a 0%, #6a5a8a 20%, #7a8aac 40%, #9abadd 60%, #A1887F 70%, #A1887F 100%);
    filter: brightness(1.35) contrast(1.18);
  }
  100% {
    background: linear-gradient(to bottom, #4a5a8a 0%, #5a4a7a 20%, #6a7a9c 40%, #8aaac0 60%, #8D7B68 70%, #8D7B68 100%);
    filter: brightness(1.25) contrast(1.12);
  }
}

/* 星星闪烁效果 */
@keyframes stars {
  0% {
    opacity: 0.8;
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 0.8;
  }
}

/* 星星 twinkling 动画 */
@keyframes starTwinkle {
  0% {
    opacity: 0.7;
  }
  50% {
    opacity: 1;
    transform: scale(1.1);
  }
  100% {
    opacity: 0.7;
  }
}

/* 地面纹理动画 */
@keyframes groundTexture {
  0% {
    background-position: 0 0, 0 0;
  }
  100% {
    background-position: 100px 100px, -100px 100px;
  }
}

/* 云朵浮动效果 */
@keyframes cloudFloat {
  0% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
  100% {
    transform: translateY(0px);
  }
}

/* 天空脉冲效果 */
@keyframes skyPulse {
  0% {
    filter: brightness(1) contrast(1);
  }
  50% {
    filter: brightness(1.05) contrast(1.02);
  }
  100% {
    filter: brightness(1) contrast(1);
  }
}

/* 动态月亮样式 */
.dynamic-moon {
  position: absolute;
  width: 60px;
  height: 60px;
  background: transparent; /* 透明背景 */
  border: 4px solid; /* 边框颜色会根据场景变化 */
  border-radius: 50%;
  box-shadow: 
    0 0 15px 3px;  /* 发光效果会根据场景变化 */
  z-index: 5;
  /* 创建月牙形状：遮住部分区域 */
  clip-path: circle(50% at 70% 50%); /* 在右侧遮挡，形成左侧弯月 */
  transform: rotate(20deg); /* 微微旋转，让月牙看起来更自然 */
  animation: 
    sunGlow 4s ease-in-out infinite alternate,
    sunMove 900s linear infinite; /* 缓慢的移动，900秒(15分钟)循环一次 */
}

@keyframes sunGlow {
  0% {
    box-shadow: 
      0 0 15px 3px rgba(139, 0, 0, 0.6),
      0 0 30px 10px rgba(255, 50, 50, 0.3),
      0 0 45px 20px rgba(255, 100, 100, 0.15);
    opacity: 0.8;
  }
  100% {
    box-shadow: 
      0 0 25px 8px rgba(139, 0, 0, 0.8),
      0 0 50px 20px rgba(255, 50, 50, 0.5),
      0 0 75px 30px rgba(255, 100, 100, 0.25);
    opacity: 1;
  }
}

/* 太阳从右到左的缓慢移动 */
@keyframes sunMove {
  0% {
    right: 40px;
    left: auto;
  }
  100% {
    right: auto;
    left: 40px;
  }
}

.player-character, .monster-character {
  position: absolute;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  transition: all 0.1s ease;
  z-index: 10;
}

.player-character {
  background: rgba(100, 150, 200, 0.3);
  border: 2px solid #6496c8;
  box-shadow: 0 0 15px rgba(100, 150, 200, 0.5);
}



.attack-range-indicator {
  position: absolute;
  width: 40px;
  height: 40px;
  border: 1px dashed rgba(255, 255, 0, 0.3);
  border-radius: 50%;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    opacity: 0.3;
  }
  50% {
    opacity: 0.6;
  }
  100% {
    opacity: 0.3;
  }
}

@keyframes aura-pulse {
  0% {
    transform: scale(0.8);
    opacity: 0.4;
    box-shadow: 0 0 10px currentColor, 0 0 20px currentColor;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.8;
    box-shadow: 0 0 20px currentColor, 0 0 40px currentColor;
  }
  100% {
    transform: scale(0.8);
    opacity: 0.4;
    box-shadow: 0 0 10px currentColor, 0 0 20px currentColor;
  }
}

.monster-character {
  background: rgba(200, 100, 100, 0.3);
  border: 2px solid #c86464;
  box-shadow: 0 0 15px rgba(200, 100, 100, 0.5);
  cursor: pointer;
}

.monster-character:hover {
  background: rgba(200, 100, 100, 0.5);
  border-color: #ff8080;
}

.projectile {
  position: absolute;
  font-size: 20px;
  pointer-events: none;
  z-index: 50;
  filter: drop-shadow(0 0 3px rgba(255, 200, 100, 0.8));
  animation: projectileGlow 0.3s ease-in-out infinite alternate;
}

/* 火球术投射物 - 鲜艳的橙红色渐变球体 */
.projectile[data-type="火球术"] {
  font-size: 14px;
  color: transparent; /* 使用渐变背景而不是颜色 */
  background: radial-gradient(circle at center, #ff6347, #ffa500); /* 从番茄红到橙色的更亮渐变 */
  border-radius: 50%; /* 圆形 */
  width: 14px; /* 确保固定宽度 */
  height: 14px; /* 确保固定高度，与宽度相同以形成圆形 */
  display: flex; /* 使用flexbox确保居中对齐 */
  align-items: center; /* 垂直居中 */
  justify-content: center; /* 水平居中 */
  padding: 0; /* 确保无内边距 */
  margin: 1px; /* 微调位置 */
  filter: drop-shadow(0 0 8px rgba(255, 140, 0, 1)) 
          drop-shadow(0 0 16px rgba(255, 165, 0, 0.9)); /* 更亮的橙红发光效果 */
  animation: fireballGlow 0.6s ease-in-out infinite alternate, rotateFast 0.3s linear infinite; /* 添加高速旋转动画 */
  text-shadow: 0 0 10px rgba(255, 165, 0, 1);
  box-shadow: inset 0 0 10px rgba(255, 99, 71, 0.6), /* 内阴影 - 模拟火焰核心 */
              inset 0 0 14px rgba(255, 165, 0, 0.5), /* 内阴影 - 模拟火焰中间层 */
              inset 0 0 18px rgba(255, 215, 0, 0.4), /* 内阴影 - 模拟火焰外层 */
              0 0 8px rgba(255, 140, 0, 0.8), /* 外阴影 - 火焰外缘 */
              0 0 16px rgba(255, 185, 15, 0.7); /* 外阴影 - 火焰辉光 */
}

/* 冰球术投射物 - 结冰色（蓝/青色）渐变球体 */
.projectile[data-type="冰球术"] {
  font-size: 14px;
  color: transparent; /* 使用渐变背景而不是颜色 */
  background: radial-gradient(circle at center, #1e90ff, #87ceeb); /* 从中心向外的渐变 */
  border-radius: 50%; /* 圆形 */
  width: 14px; /* 确保固定宽度 */
  height: 14px; /* 确保固定高度，与宽度相同以形成圆形 */
  display: flex; /* 使用flexbox确保居中对齐 */
  align-items: center; /* 垂直居中 */
  justify-content: center; /* 水平居中 */
  padding: 0; /* 确保无内边距 */
  margin: 1px; /* 微调位置 */
  filter: drop-shadow(0 0 4px rgba(85, 170, 255, 0.8)) 
          drop-shadow(0 0 8px rgba(100, 200, 255, 0.6)); /* 蓝色发光效果 */
  animation: iceballGlow 0.7s ease-in-out infinite alternate, rotateFast 0.3s linear infinite; /* 添加高速旋转动画 */
  text-shadow: 0 0 6px rgba(100, 200, 255, 0.8);
}

/* 雷电术投射物 - 白紫色渐变球体 */
.projectile[data-type="雷电术"] {
  font-size: 14px;
  color: transparent; /* 使用渐变背景而不是颜色 */
  background: radial-gradient(circle at center, #9370db, #d8bfd8); /* 从中心向外的渐变 */
  border-radius: 50%; /* 圆形 */
  width: 14px; /* 确保固定宽度 */
  height: 14px; /* 确保固定高度，与宽度相同以形成圆形 */
  display: flex; /* 使用flexbox确保居中对齐 */
  align-items: center; /* 垂直居中 */
  justify-content: center; /* 水平居中 */
  padding: 0; /* 确保无内边距 */
  margin: 1px; /* 微调位置 */
  filter: drop-shadow(0 0 5px rgba(216, 180, 254, 0.9)) 
          drop-shadow(0 0 10px rgba(180, 100, 255, 0.7)); /* 白紫色发光效果 */
  animation: lightningGlow 0.5s ease-in-out infinite alternate, rotateFast 0.3s linear infinite; /* 添加高速旋转动画 */
  text-shadow: 0 0 8px rgba(180, 100, 255, 0.9);
}

/* 高速旋转动画 */
@keyframes rotateFast {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes fireballGlow {
  from {
    filter: drop-shadow(0 0 8px rgba(255, 85, 85, 0.8)) 
            drop-shadow(0 0 15px rgba(255, 100, 100, 0.6));
    opacity: 0.8;
  }
  to {
    filter: drop-shadow(0 0 12px rgba(255, 85, 85, 1)) 
            drop-shadow(0 0 20px rgba(255, 120, 120, 0.8));
    opacity: 1;
  }
}

@keyframes iceballGlow {
  from {
    filter: drop-shadow(0 0 8px rgba(85, 170, 255, 0.8)) 
            drop-shadow(0 0 15px rgba(100, 200, 255, 0.6));
    opacity: 0.8;
  }
  to {
    filter: drop-shadow(0 0 12px rgba(85, 170, 255, 1)) 
            drop-shadow(0 0 20px rgba(120, 220, 255, 0.8));
    opacity: 1;
  }
}

@keyframes lightningGlow {
  from {
    filter: drop-shadow(0 0 10px rgba(216, 180, 254, 0.9)) 
            drop-shadow(0 0 18px rgba(180, 100, 255, 0.7));
    opacity: 0.9;
  }
  to {
    filter: drop-shadow(0 0 15px rgba(216, 180, 254, 1)) 
            drop-shadow(0 0 25px rgba(200, 120, 255, 0.9));
    opacity: 1;
  }
}

@keyframes projectileGlow {
  from {
    filter: drop-shadow(0 0 3px rgba(255, 200, 100, 0.8));
  }
  to {
    filter: drop-shadow(0 0 6px rgba(255, 200, 100, 1));
  }
}

.obstacle {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  z-index: 2;
  pointer-events: none;
  background: transparent;
  box-shadow: none;
  transition: transform 0.2s ease;
}

.obstacle:hover {
  transform: scale(1.1);
}

/* 障碍物脉冲效果 */
@keyframes obstaclePulse {
  0% {
    box-shadow: 0 4px 12px rgba(139, 69, 19, 0.6);
    filter: brightness(1);
  }
  50% {
    box-shadow: 0 6px 16px rgba(139, 69, 19, 0.8);
    filter: brightness(1.1);
  }
  100% {
    box-shadow: 0 4px 12px rgba(139, 69, 19, 0.6);
    filter: brightness(1);
  }
}

.health-bar {
  position: absolute;
  top: -5px;
  left: 50%;
  width: 40px;
  height: 1px;
  background: #333;
  border-radius: 2px;
  transform: translateX(-50%);
}

.monster-avatar {
  clear:both;
}

.monster-name {
  position: absolute;
  top: -25px;
  font-size: 12px;
  text-align: center;
  width: 100%;
  color: #ffffff;
  text-wrap-mode: nowrap;
}

/* 怪物尸体样式 */
.monster-corpse {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 5;
  opacity: 0.7;
  animation: corpseFade 30s linear forwards;
}

.corpse-name {
  position: absolute;
  top: -25px;
  font-size: 10px;
  text-align: center;
  width: 100%;
  color: #aaaaaa;
  text-wrap-mode: nowrap;
}

.corpse-avatar {
  font-size: 24px;
  filter: grayscale(50%);
  transform: rotate(15deg);
}

@keyframes corpseFade {
  0% {
    opacity: 0.7;
    transform: scale(1);
  }
  90% {
    opacity: 0.7;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(0.8);
  }
}

/* 宠物样式 */
.pet-character {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 8;
  border: 1px solid #4CAF50;
  border-radius: 4px;
  background: rgba(76, 175, 80, 0.1);
}

.pet-name {
  position: absolute;
  top: -25px;
  font-size: 10px;
  text-align: center;
  width: 100%;
  color: #4CAF50;
  text-wrap-mode: nowrap;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
}

.pet-avatar {
  clear:both;
  filter: brightness(1.2) saturate(1.5);
}

.health-fill {
  height: 100%;
  background: linear-gradient(to right, #ff4444, #b60505);
  border-radius: 2px;
}

.dropped-item {
  position: absolute;
  width: 20px;
  height: 20px;
  background: rgba(255, 215, 0, 0.2);
  border: 1px solid #ffd700;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  z-index: 5;
}

.dropped-item:hover {
  transform: scale(1.2);
  background: rgba(255, 215, 0, 0.4);
  box-shadow: 0 0 10px rgba(255, 215, 0, 0.6);
}

.dropped-prop {
  position: absolute;
  width: 24px;
  height: 24px;
  background: rgba(0, 255, 128, 0.2);
  border: 1px solid #00ff80;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  z-index: 6;
}

.dropped-prop.skill-stone {
  background: rgba(153, 50, 204, 0.3);
  border: 2px solid #9932cc;
  animation: skillPulse 2s infinite;
}

@keyframes skillPulse {
  0%, 100% {
    box-shadow: 0 0 5px rgba(153, 50, 204, 0.5);
  }
  50% {
    box-shadow: 0 0 15px rgba(153, 50, 204, 0.8);
  }
}

.damage-number {
  position: absolute;
  color: #ff0000;
  font-size: 14px;
  font-weight: bold;
  pointer-events: none;
  z-index: 1000;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
  animation: fadeUp 1s ease-out forwards;
  white-space: nowrap;
}

.damage-number.miss {
  color: #888888;
}

.damage-number.crit {
  color: #ffff00;
  font-size: 18px;
}

@keyframes fadeUp {
  0% {
    transform: translateY(0);
    opacity: 1;
  }
  100% {
    transform: translateY(-30px);
    opacity: 0;
  }
}

.hud-stats {
  position: fixed;
  top: 2px;
  left: 2px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 1000;
}

.hud-bar {
  display: flex;
  align-items: center;
  gap: 2px;
  background: rgba(0, 0, 0, 0.8);
  border: 2px solid #444;
  border-radius: 5px;
}

.bar-label {
  font-size: 18px;
}

.bar-container {
  width: 100px;
  height: 15px;
  background: rgba(30, 30, 30, 0.9);
  border-radius: 3px;
  position: relative;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  transition: width 0.3s ease;
  position: relative;
}

.bar-fill.health {
  background: linear-gradient(to right, #cc0000, #ff4444);
}

.bar-fill.mana {
  background: linear-gradient(to right, #0044cc, #0088ff);
}

.bar-fill.mana {
  background: linear-gradient(to right, #0044cc, #0088ff);
}

.bar-fill.exp {
  background: linear-gradient(to right, #8b5a2b, #ffd700);
}

.bar-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 11px;
  color: #fff;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
  font-weight: bold;
}

.hud-scene-name {
  position: fixed;
  top: 20px;
  right: 20px;
  font-size: 14px;
  color: #ccc;
  font-weight: bold;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
  z-index: 100;
}

.exp-tooltip {
  position: absolute;
  bottom: 35px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.95);
  border: 1px solid #ffd700;
  border-radius: 5px;
  padding: 8px 12px;
  min-width: 150px;
  z-index: 1000;
  color: #fff;
  font-size: 11px;
  text-align: center;
  pointer-events: none;
}

.exp-tooltip div {
  margin-bottom: 3px;
}

.exp-tooltip div:last-child {
  margin-bottom: 0;
}

.death-screen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.death-content {
  background: rgba(50, 0, 0, 0.9);
  border: 3px solid #ff0000;
  border-radius: 15px;
  padding: 40px;
  text-align: center;
  color: #fff;
  box-shadow: 0 0 30px rgba(255, 0, 0, 0.5);
}

.death-content h2 {
  font-size: 36px;
  margin-bottom: 20px;
  color: #ff0000;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}

.death-content p {
  font-size: 18px;
  margin-bottom: 30px;
  color: #ccc;
}

.death-actions {
  display: flex;
  gap: 20px;
  justify-content: center;
  margin-bottom: 20px;
}

.resurrect-btn, .restart-btn {
  padding: 15px 30px;
  font-size: 16px;
  font-weight: bold;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.resurrect-btn {
  background: linear-gradient(45deg, #4CAF50, #45a049);
  color: #fff;
  box-shadow: 0 4px 15px rgba(76, 175, 80, 0.3);
}

.resurrect-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(76, 175, 80, 0.4);
}

.restart-btn {
  background: linear-gradient(45deg, #ff9800, #f57c00);
  color: #fff;
  box-shadow: 0 4px 15px rgba(255, 152, 0, 0.3);
}

.restart-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 152, 0, 0.4);
}

.death-timer {
  font-size: 24px;
  color: #ffcc00;
  font-weight: bold;
}

.pause-menu {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1800;
}

.pause-content {
  background: rgba(30, 30, 30, 0.95);
  border: 2px solid #555;
  border-radius: 15px;
  padding: 40px;
  text-align: center;
  color: #fff;
  min-width: 300px;
}

.pause-content h2 {
  font-size: 28px;
  margin-bottom: 30px;
  color: #ffcc00;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}

.pause-actions {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.pause-actions button {
  padding: 12px 25px;
  font-size: 14px;
  font-weight: bold;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.resume-btn {
  background: linear-gradient(45deg, #4CAF50, #45a049);
  color: #fff;
}

.save-btn {
  background: linear-gradient(45deg, #2196F3, #1976D2);
  color: #fff;
}

.load-btn {
  background: linear-gradient(45deg, #9C27B0, #7B1FA2);
  color: #fff;
}

.exit-btn {
  background: linear-gradient(45deg, #f44336, #d32f2f);
  color: #fff;
}

.pause-actions button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.dropped-item-tooltip {
  position: fixed;
  background: rgba(0, 0, 0, 0.98);
  border: 2px solid #555;
  border-radius: 8px;
  padding: 12px;
  min-width: 200px;
  max-width: 280px;
  z-index: 9999;
  pointer-events: none;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(10px);
}

.tooltip-header {
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid #444;
}

.tooltip-info {
  font-size: 11px;
  color: #ccc;
  margin-bottom: 8px;
}

.tooltip-rarity,
.tooltip-level,
.tooltip-type {
  margin-bottom: 4px;
}

.tooltip-affixes {
  border-top: 1px solid #444;
  padding-top: 6px;
  margin-top: 6px;
}

.affix-title {
  font-size: 11px;
  color: #ffcc00;
  margin-bottom: 4px;
  font-weight: bold;
}

.affix-item {
  font-size: 10px;
  color: #aaa;
  margin-bottom: 2px;
}

.tooltip-sockets {
  margin-top: 6px;
  font-size: 10px;
  color: #888;
}

.dropped-prop-tooltip {
  position: fixed;
  background: rgba(0, 0, 0, 0.98);
  border: 2px solid #9932cc;
  border-radius: 8px;
  padding: 12px;
  min-width: 180px;
  max-width: 250px;
  z-index: 9999;
  pointer-events: none;
  box-shadow: 0 4px 15px rgba(153, 50, 204, 0.5);
  backdrop-filter: blur(10px);
}

.tooltip-active {
  color: #ffcc00;
  font-weight: bold;
  margin-top: 4px;
}

.tooltip-passive {
  color: #88ccff;
  font-weight: bold;
  margin-top: 4px;
}

.tooltip-manacost,
.tooltip-damage,
.tooltip-cooldown {
  font-size: 11px;
  color: #ccc;
  margin-top: 4px;
}

/* 技能特效样式 */
.skill-effect {
  position: absolute;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  pointer-events: none;
  z-index: 50;
  transform: translate(-50%, -50%);
  box-shadow: 0 0 20px rgba(255, 255, 255, 0.5);
  border: 2px solid rgba(255, 255, 255, 0.3);
}



.skill-effect .effect-icon {
  font-size: 24px;
  text-shadow: 0 0 10px currentColor;
}

/* 冰墙术特效的特殊样式 */
.skill-effect[data-skill="冰墙术"] .effect-icon {
  color: #ffffff !important;
  text-shadow: 0 0 15px #ffffff, 0 0 30px #44aaff;
  filter: brightness(1.5) contrast(1.2);
}

/* 火墙术特效的特殊样式 */
.skill-effect[data-skill="火墙术"] {
  box-shadow: 
    0 0 20px rgba(255, 68, 68, 0.8),
    0 0 40px rgba(255, 68, 68, 0.6),
    0 0 60px rgba(255, 68, 68, 0.4);
  filter: blur(2px);
}

.skill-effect[data-skill="火墙术"] .effect-icon {
  color: #ff4444 !important;
  text-shadow: 
    0 0 10px #ff4444,
    0 0 20px #ff6666,
    0 0 30px #ff8888;
  filter: brightness(1.8) contrast(1.3);
  font-size: 28px;
}

/* 不同类型特效的样式 */
.effect-area {
  border-radius: 50%;
}

.effect-chain {
  border-radius: 0;
  transform: translate(-50%, -50%) rotate(45deg);
}

.effect-summon {
  border-radius: 50%;
  box-shadow: 0 0 30px rgba(136, 68, 255, 0.8);
}

.effect-charm {
  border-radius: 50%;
  box-shadow: 0 0 30px rgba(255, 136, 68, 0.8);
}

.effect-impact {
  border-radius: 50%;
  box-shadow: 0 0 25px rgba(255, 170, 68, 0.8);
}

.effect-combo {
  border-radius: 50%;
  box-shadow: 0 0 20px rgba(255, 68, 68, 0.8);
}

.effect-multi {
  border-radius: 50%;
  box-shadow: 0 0 30px rgba(255, 170, 255, 0.8);
}

.effect-projectile {
  border-radius: 50%;
  box-shadow: 0 0 15px rgba(68, 255, 170, 0.8);
}



/* 闪电链连接线条 */
.lightning-chain-line {
  position: absolute;
  z-index: 49;
  pointer-events: none;
  animation: lightningFlash 1s ease-out;
  opacity: 0;
  background: none;
  transform-origin: top left;
}

.lightning-chain-line::before,
.lightning-chain-line::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, 
    transparent 0%, 
    rgba(255, 255, 255, 0.8) 25%, 
    rgba(255, 255, 255, 1) 50%, 
    rgba(255, 255, 255, 0.8) 75%, 
    transparent 100%);
  animation: lightningBranch 0.3s ease-out infinite alternate;
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
}

.lightning-chain-line::before {
  width: 6px;
  animation-delay: 0s;
  box-shadow: 0 0 10px rgba(255, 255, 255, 0.8), 0 0 20px rgba(255, 255, 255, 0.5);
}

.lightning-chain-line::after {
  width: 4px;
  animation-delay: 0.1s;
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.6), 0 0 15px rgba(255, 255, 255, 0.3);
}

@keyframes lightningFlash {
  0% {
    opacity: 0;
    transform: scaleY(0);
  }
  10% {
    opacity: 1;
    transform: scaleY(1);
  }
  80% {
    opacity: 1;
    transform: scaleY(1);
  }
  100% {
    opacity: 0;
    transform: scaleY(0.8);
  }
}

@keyframes lightningBranch {
  0% {
    opacity: 0.7;
    transform: translateX(-2px) scaleY(0.9) skewX(-5deg);
  }
  25% {
    opacity: 1;
    transform: translateX(2px) scaleY(1) skewX(3deg);
  }
  50% {
    opacity: 0.8;
    transform: translateX(-1px) scaleY(0.95) skewX(-2deg);
  }
  75% {
    opacity: 1;
    transform: translateX(1px) scaleY(1) skewX(1deg);
  }
  100% {
    opacity: 0.7;
    transform: translateX(-2px) scaleY(0.9) skewX(-5deg);
  }
}

/* 动画效果 */
.animation-pulse {
  animation: pulse 1.5s infinite ease-in-out;
}

/* 光环特效样式 */
.effect-aura {
  opacity: 0.7;
  border: 1px solid currentColor;
  box-shadow: 0 0 10px currentColor, 0 0 20px currentColor;
}

.effect-aura.animation-pulse {
  animation: aura-pulse 2s infinite ease-in-out;
}

.animation-flash {
  animation: flash 0.5s ease-out;
}

.animation-summon {
  animation: summon 1s ease-out;
}

.animation-charm {
  animation: charm 2s ease-in-out infinite;
}

.animation-impact {
  animation: impact 0.3s ease-out;
}

.animation-combo {
  animation: combo 0.8s ease-out;
}

.animation-multi {
  animation: multi 1s ease-out;
}

.animation-arrow {
  animation: arrow 1s linear;
}

.animation-poison {
  animation: poison 1s ease-out;
}

.animation-lightning {
  animation: lightning 0.5s ease-out;
}

.animation-lightning-chain {
  animation: lightning-chain 1.5s ease-out;
}

.animation-aura {
  animation: aura 2s ease-in-out infinite;
}

.animation-default {
  animation: pulse 1s infinite;
}

/* 动画关键帧 */
@keyframes flash {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.2);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes summon {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
  }
  100% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes charm {
  0%, 100% {
    opacity: 0.7;
    transform: translate(-50%, -50%) scale(1);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
  }
}

@keyframes impact {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0);
  }
  30% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.3);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes combo {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5);
  }
  25% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.2);
  }
  50% {
    opacity: 0.8;
    transform: translate(-50%, -50%) scale(0.9);
  }
  75% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes multi {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.3);
  }
  30% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.2);
  }
  60% {
    opacity: 0.8;
    transform: translate(-50%, -50%) scale(1.1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes arrow {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5);
  }
}

@keyframes poison {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes lightning {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.3);
  }
  25% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.2);
  }
  50% {
    opacity: 0.8;
    transform: translate(-50%, -50%) scale(1);
  }
  75% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.8);
  }
}

/* 闪电链特效样式 */
.effect-chain {
  position: relative;
  background: linear-gradient(45deg, transparent, rgba(255, 255, 255, 0.8), transparent);
  border-radius: 50%;
  box-shadow: 
    0 0 5px rgba(255, 255, 255, 0.8),
    0 0 10px rgba(255, 255, 255, 0.6),
    0 0 15px rgba(255, 255, 255, 0.4),
    0 0 20px rgba(255, 255, 255, 0.2);
}

.effect-chain::before,
.effect-chain::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: linear-gradient(45deg, transparent, rgba(255, 255, 255, 0.6), transparent);
  border-radius: 50%;
  animation: lightning-branch 1.5s ease-out infinite;
}

.effect-chain::before {
  width: 80%;
  height: 80%;
  animation-delay: 0.2s;
}

.effect-chain::after {
  width: 60%;
  height: 60%;
  animation-delay: 0.4s;
}

/* 闪电链动画 */
@keyframes lightning-chain {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5);
    filter: blur(0px);
  }
  10% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
    filter: blur(1px);
  }
  20% {
    opacity: 0.8;
    transform: translate(calc(-50% + 10px), calc(-50% - 5px)) scale(1);
    filter: blur(0.5px);
  }
  30% {
    opacity: 1;
    transform: translate(calc(-50% - 8px), calc(-50% + 10px)) scale(1.05);
    filter: blur(1.5px);
  }
  40% {
    opacity: 0.7;
    transform: translate(calc(-50% + 5px), calc(-50% - 12px)) scale(0.95);
    filter: blur(0.8px);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
    filter: blur(1px);
  }
  60% {
    opacity: 0.8;
    transform: translate(calc(-50% + 12px), calc(-50% + 8px)) scale(1);
    filter: blur(0.5px);
  }
  70% {
    opacity: 1;
    transform: translate(calc(-50% - 10px), calc(-50% - 5px)) scale(1.05);
    filter: blur(1.5px);
  }
  80% {
    opacity: 0.7;
    transform: translate(calc(-50% + 8px), calc(-50% + 10px)) scale(0.95);
    filter: blur(0.8px);
  }
  90% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.1);
    filter: blur(1px);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.8);
    filter: blur(0px);
  }
}

/* 闪电分支动画 */
@keyframes lightning-branch {
  0% {
    opacity: 0;
    transform: translate(calc(-50% + 5px), calc(-50% - 3px)) scale(0.5);
    filter: blur(0.5px);
  }
  25% {
    opacity: 0.8;
    transform: translate(calc(-50% - 3px), calc(-50% + 5px)) scale(1);
    filter: blur(1px);
  }
  50% {
    opacity: 0.6;
    transform: translate(calc(-50% + 3px), calc(-50% + 3px)) scale(0.8);
    filter: blur(0.8px);
  }
  75% {
    opacity: 0.8;
    transform: translate(calc(-50% - 5px), calc(-50% - 5px)) scale(1);
    filter: blur(1px);
  }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + 3px), calc(-50% + 3px)) scale(0.5);
    filter: blur(0.5px);
  }
}

@keyframes aura {
  0%, 100% {
    opacity: 0.5;
    transform: translate(-50%, -50%) scale(1);
  }
  50% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.05);
  }
}



/* 中毒怪物的视觉效果 - 显示为绿色 */
.monster-character.poisoned {
  background: rgba(50, 200, 50, 0.5) !important; /* 绿色背景 */
  border: 2px solid #4caf50 !important; /* 绿色边框 */
  box-shadow: 0 0 15px rgba(50, 200, 50, 0.6); /* 绿色发光效果 */
}

.monster-character.poisoned .monster-avatar {
  filter: hue-rotate(120deg) saturate(1.8); /* 调整色调为绿色 */
}

/* 详细怪物样式 */
.detailed-spider {
  background: radial-gradient(circle, #5d4037 0%, #3e2723 70%, #1b0000 100%) !important;
  border: 2px solid #4e342e !important;
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(139, 69, 19, 0.7) !important;
}

.detailed-spider::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.2);
  pointer-events: none;
}

.detailed-demon {
  background: radial-gradient(circle, #8b0000 0%, #4b0000 70%, #2a0000 100%) !important;
  border: 2px solid #b22222 !important;
  box-shadow: 0 0 15px rgba(139, 0, 0, 0.8) !important;
  position: relative;
}

.detailed-demon::after {
  content: '';
  position: absolute;
  top: -5px;
  left: 5px;
  width: 10px;
  height: 10px;
  background: #8b4513;
  border-radius: 50%;
  box-shadow: 15px 0 0 #8b4513;
  pointer-events: none;
}

.detailed-snake {
  background: linear-gradient(45deg, #228B22 0%, #32CD32 50%, #228B22 100%) !important;
  border: 2px solid #006400 !important;
  border-radius: 20px;
  box-shadow: 0 0 8px rgba(34, 139, 34, 0.6) !important;
}

.detailed-minotaur {
  background: linear-gradient(to bottom, #8B4513 0%, #A0522D 50%, #6b3a0e 100%) !important;
  border: 2px solid #5d2906 !important;
  box-shadow: 0 0 12px rgba(139, 69, 19, 0.7) !important;
}

.detailed-gargoyle {
  background: linear-gradient(to bottom, #696969 0%, #808080 50%, #a9a9a9 100%) !important;
  border: 2px solid #2f2f2f !important;
  box-shadow: 0 0 10px rgba(128, 128, 128, 0.6) !important;
}

.detailed-goblin {
  background: linear-gradient(to bottom, #556b2f 0%, #6b8e23 50%, #8fbc8f 100%) !important;
  border: 2px solid #2e8b57 !important;
  box-shadow: 0 0 8px rgba(85, 107, 47, 0.6) !important;
}

.detailed-crocodile {
  background: linear-gradient(to bottom, #228b22 0%, #3cb371 50%, #2e8b57 100%) !important;
  border: 2px solid #006400 !important;
  box-shadow: 0 0 10px rgba(34, 139, 34, 0.6) !important;
}

.detailed-litch {
  background: radial-gradient(circle, #4b0082 0%, #2f004f 70%, #1a002a 100%) !important;
  border: 2px solid #6a0dad !important;
  box-shadow: 0 0 15px rgba(106, 13, 173, 0.8) !important;
  position: relative;
}

.detailed-litch::before {
  content: '';
  position: absolute;
  top: 5px;
  left: 5px;
  right: 5px;
  bottom: 5px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: inherit;
  pointer-events: none;
}

.detailed-hellhound {
  background: radial-gradient(circle, #8B0000 0%, #5D0000 70%, #3B0000 100%) !important;
  border: 2px solid #CD5C5C !important;
  box-shadow: 0 0 12px rgba(205, 92, 92, 0.6) !important;
  position: relative;
}

.detailed-hellhound::before {
  content: '';
  position: absolute;
  top: 5px;
  left: 5px;
  right: 5px;
  bottom: 5px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: inherit;
  pointer-events: none;
}

/* 怪物对话框样式 */
.monster-dialogue {
  position: absolute;
  z-index: 1000;
  pointer-events: none;
}

.dialogue-bubble {
  position: relative;
  background: rgba(0, 0, 0, 0.8);
  color: #ffffff;
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 12px;
  max-width: 200px;
  word-wrap: break-word;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
  border: 1px solid #444;
  animation: fadeInOut 5s ease-in-out forwards;
}

.dialogue-bubble::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 20px;
  border-width: 5px;
  border-style: solid;
  border-color: rgba(0, 0, 0, 0.8) transparent transparent transparent;
}

@keyframes fadeInOut {
  0% { opacity: 0; transform: translateY(10px); }
  10% { opacity: 1; transform: translateY(0); }
  90% { opacity: 1; transform: translateY(0); }
  100% { opacity: 0; transform: translateY(-10px); }
}

/* 传送点样式 */
.teleporter {
  position: absolute;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  animation: teleporterPulse 2s infinite alternate, teleporterRotate 4s linear infinite;
  z-index: 10;
}

.teleporter:hover {
  transform: scale(1.2);
  box-shadow: 0 0 25px 5px #00ffea, inset 0 0 15px #00ffea !important;
}

/* 传送点脉冲动画 */
@keyframes teleporterPulse {
  0% {
    box-shadow: 0 0 10px 2px #00ffea, inset 0 0 8px #00ffea;
    background-color: rgba(0, 255, 234, 0.2);
  }
  100% {
    box-shadow: 0 0 20px 4px #00ffea, inset 0 0 15px #00ffea;
    background-color: rgba(0, 255, 234, 0.4);
  }
}

/* 传送点旋转动画 */
@keyframes teleporterRotate {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

/* 传送点提示框样式 */
.teleporter-tooltip {
  position: fixed;
  background: rgba(0, 0, 0, 0.8);
  color: #00ffea;
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 14px;
  z-index: 10000;
  pointer-events: none;
  border: 1px solid #00ffea;
  box-shadow: 0 0 10px rgba(0, 255, 234, 0.5);
  backdrop-filter: blur(4px);
}
</style>