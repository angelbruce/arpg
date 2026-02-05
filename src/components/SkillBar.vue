<template>
  <div class="skill-bar">
    <div class="skill-slots">
      <div
        v-for="(skill, index) in skillSlots"
        :key="index"
        class="skill-slot"
        :class="{ 'has-skill': skill, 'on-cooldown': skill && isOnCooldown(skill) }"
        @click="selectSkill(index)"
        @contextmenu.prevent="openSkillSelector(index)"
      >
        <div class="slot-key">{{ getSlotKey(index) }}</div>
        <div v-if="skill" class="skill-display">
          <span class="skill-icon">{{ skill.icon }}</span>
          <div v-if="isOnCooldown(skill)" class="cooldown-overlay">
            {{ getCooldownTime(skill) }}
          </div>
          <div v-if="skill.manaCost > 0" class="mana-cost">{{ skill.manaCost }}</div>
        </div>
        <div class="skill-selector" v-if="showSkillSelector && selectedSkillSlot === index" @click.stop>
          <div class="skill-selector-header">选择装备技能</div>
          <div
            v-for="equipSkill in equippedActiveSkills"
            :key="equipSkill.id"
            class="equip-skill-option"
            @click="assignEquipSkill(equipSkill, index)"
          >
            <div class="skill-info-main">
              <span class="skill-icon-small">{{ equipSkill.icon }}</span>
              <span class="skill-name-small">{{ equipSkill.name }}</span>
            </div>
            <div class="skill-enhanced-stats">
              <span class="stat-item">伤害: <span class="enhanced">{{ equipSkill.enhanced.damage }}</span> ({{ equipSkill.damage }})</span>
              <span class="stat-item">法力消耗: <span class="enhanced">{{ equipSkill.enhanced.manaCost }}</span> ({{ equipSkill.manaCost }})</span>
              <span class="stat-item">冷却: <span class="enhanced">{{ (equipSkill.enhanced.cooldown / 1000).toFixed(1) }}s</span> ({{ (equipSkill.cooldown / 1000).toFixed(1) }}s)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useGameStore } from '@/stores/game'

const gameStore = useGameStore()
const activeSlot = ref(-1)
const showSkillSelector = ref(false)
const selectedSkillSlot = ref(-1)

const skillSlots = computed(() => gameStore.skillBarSlots)
const player = computed(() => gameStore.player)
const equipment = computed(() => gameStore.playerEquipment || {})
const inventory = computed(() => gameStore.playerInventory || [])
const skillCooldowns = computed(() => gameStore.skillCooldowns)

const currentHealth = computed(() => player.value?.currentHealth || 0)
const maxHealth = computed(() => gameStore.totalHealth || 0)
const currentMana = computed(() => player.value?.currentMana || 0)
const maxMana = computed(() => gameStore.totalMana || 0)

const healthPercentage = computed(() => {
  return maxHealth.value > 0 ? (currentHealth.value / maxHealth.value) * 100 : 0
})

const manaPercentage = computed(() => {
  return maxMana.value > 0 ? (currentMana.value / maxMana.value) * 100 : 0
})

const equippedActiveSkills = computed(() => {
  const skills = []

  Object.values(equipment.value).forEach(item => {
    if (item && item.sockets && item.socketCount > 0) {
      item.sockets.forEach(socketData => {
        if (socketData) {
          console.log('socketData',socketData);
          const skillStone = typeof socketData === 'string' ?
            inventory.value.find(i => i?.id === socketData) : socketData
          if (skillStone && skillStone.isActive) {
            const enhanced = gameStore.calculateEnhancedSkill(skillStone, item)
            skills.push({
              id: skillStone.id,
              name: skillStone.name,
              icon: skillStone.icon,
              type: skillStone.type,
              level: skillStone.level,
              manaCost: skillStone.manaCost,
              cooldown: skillStone.cooldown,
              damage: skillStone.damage,
              sourceItem: item,
              enhanced
            })
          }
        }
      })
    }
  })

  return skills
})

 const getSlotKey = (index) => {
   const keys = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X']
   return keys[index] || ''
 }

const selectSkill = (index) => {
  activeSlot.value = index
  const skill = skillSlots.value[index]
  if (skill && !isOnCooldown(skill)) {
    useSkill(skill, index)
  }
  console.log('selectSkill',skill.name,skill.cooldown)
}

const openSkillSelector = (index) => {
  selectedSkillSlot.value = index
  showSkillSelector.value = true
}

const assignEquipSkill = (equipSkill, skillSlotIndex) => {
  // 将装备中的技能分配到技能栏
  skillSlots.value[skillSlotIndex] = equipSkill
  showSkillSelector.value = false
  console.log('已分配技能:', equipSkill.name, '到槽位:', skillSlotIndex)
  console.log('assignEquipSkill',equipSkill.name,equipSkill.cooldown)
}

const clearSkill = (index) => {
  gameStore.skillBarSlots[index] = null
}

const useSkill = (skill, slotIndex) => {
  if (!player.value) return
  
  console.log('SkillBar.useSkill - 技能:', skill.name, '槽位:', slotIndex)
  // 获取当前鼠标位置
  const mousePos = {
    x: gameStore.mouseX,
    y: gameStore.mouseY
  }
  console.log('SkillBar.useSkill - 鼠标位置:', mousePos)
  // Emit事件给父组件，让父组件调用gameStore.useSkill
  emit('skill-used', skill, slotIndex, mousePos)
}

const isOnCooldown = (skill) => {
  return skillCooldowns.value.has(skill.id) && skillCooldowns.value.get(skill.id) > 0
}

const getCooldownTime = (skill) => {
  const cooldown = skillCooldowns.value.get(skill.id)
  return cooldown > 0 ? Math.ceil(cooldown / 1000) : ''
}

// Handle keyboard input
const handleKeyDown = (e) => {
  const key = e.key.toUpperCase()
  const keys = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X']
  const slotIndex = keys.indexOf(key)
  
  if (slotIndex !== -1) {
    selectSkill(slotIndex)
  }
}
 
onMounted(() => {
  document.addEventListener('keydown', handleKeyDown)
})
 
onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown)
})
 
const emit = defineEmits(['skill-used'])
</script>

<style scoped>
.skill-bar {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(20, 20, 30, 0.95);
  border: 2px solid #444;
  border-radius: 8px;
  padding: 10px;
  z-index: 1000;
}

.skill-slots {
  display: flex;
  gap: 5px;
}

.skill-slot {
  width: 45px;
  height: 45px;
  border: 2px solid #555;
  border-radius: 5px;
  cursor: pointer;
  position: relative;
  background: rgba(50, 50, 50, 0.8);
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.skill-slot:hover {
  border-color: #888;
  transform: translateY(-2px);
}

.skill-slot.has-skill {
  border-color: #666;
  background: rgba(100, 100, 100, 0.8);
}

.skill-slot.on-cooldown {
  border-color: #333;
  background: rgba(50, 30, 30, 0.8);
}

.slot-key {
  position: absolute;
  bottom: 2px;
  right: 4px;
  font-size: 10px;
  color: #ffcc00;
  font-weight: bold;
  text-shadow: 1px 1px 1px rgba(0, 0, 0, 0.8);
  pointer-events: none;
}

.skill-display {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
}

.skill-icon {
  font-size: 24px;
  font-weight: bold;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
}

.cooldown-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 3px;
  color: #ff6666;
  font-weight: bold;
  font-size: 12px;
}

.mana-cost {
  position: absolute;
  top: 2px;
  right: 2px;
  font-size: 9px;
  color: #0080ff;
  font-weight: bold;
  text-shadow: 1px 1px 1px rgba(0, 0, 0, 0.8);
}

.skill-selector {
  position: absolute;
  top: 55px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.98);
  border: 2px solid #555;
  border-radius: 8px;
  padding: 10px;
  min-width: 250px;
  max-width: 350px;
  z-index: 3000;
  max-height: 300px;
  overflow-y: auto;
}

.skill-selector-header {
  font-size: 13px;
  font-weight: bold;
  color: #ffcc00;
  margin-bottom: 8px;
  text-align: center;
}

.equip-skill-option {
  display: flex;
  flex-direction: column;
  padding: 6px;
  background: rgba(50, 50, 50, 0.8);
  border: 1px solid #555;
  border-radius: 4px;
  margin-bottom: 5px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.equip-skill-option:hover {
  background: rgba(80, 80, 80, 0.9);
  border-color: #888;
}

.skill-info-main {
  display: flex;
  align-items: center;
}

.skill-enhanced-stats {
  display: flex;
  flex-direction: column;
  margin-top: 3px;
  margin-left: 24px;
}

.stat-item {
  font-size: 9px;
  color: #aaa;
}

.stat-item .enhanced {
  color: #00ff00;
  font-weight: bold;
}

.skill-icon-small {
  font-size: 14px;
  margin-right: 6px;
  color: #9932cc;
}

.skill-name-small {
  font-size: 11px;
  color: #ccc;
  flex: 1;
}
</style>