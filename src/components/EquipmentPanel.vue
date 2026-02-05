<template>
  <div 
    class="equipment-panel"
    :style="{ left: equipmentPosition.x + 'px', top: equipmentPosition.y + 'px' }"
    @mousedown="startDrag"
  >
    <div class="panel-header">⚔️ 装备栏</div>
    
    <div class="equipment-sections">
      <!-- 武器区 -->
      <div 
        class="equipment-section" 
        :class="{ 'drag-over': dragOverSection === 'weapons' }"
        @dragover.prevent="onSectionDragOver('weapons')"
        @dragleave="onSectionDragLeave"
        @drop="onSectionDrop('weapons', $event)"
      >
        <div class="section-title">武器</div>
        <div class="section-grid">
          <div 
            class="equipment-slot weapon-slot"
            :class="{ 'has-equipment': equipment.weapon1, 'drag-over': dragOverSlot === 'weapon1' }"
            @click="selectSlot('weapon1')"
            @contextmenu="unequipItem('weapon1', $event)"
            @dragover.prevent="onSlotDragOver('weapon1')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('weapon1', $event)"
          >
            <div class="slot-icon">⚔️</div>
            <div v-if="equipment.weapon1" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.weapon1) }">
                {{ equipment.weapon1.icon || '⚔️' }}
              </div>
              <div v-if="equipment.weapon1.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.weapon1.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'weapon1-' + idx }" @dragover.prevent="onSocketDragOver('weapon1', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('weapon1', idx, $event)" @contextmenu="onSocketRightClick('weapon1', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot weapon-slot"
            :class="{ 'has-equipment': equipment.weapon2, 'drag-over': dragOverSlot === 'weapon2' }"
            @click="selectSlot('weapon2')"
            @contextmenu="unequipItem('weapon2', $event)"
            @dragover.prevent="onSlotDragOver('weapon2')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('weapon2', $event)"
          >
            <div class="slot-icon">⚔️</div>
            <div v-if="equipment.weapon2" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.weapon2) }">
                {{ equipment.weapon2.icon || '⚔️' }}
              </div>
              <div v-if="equipment.weapon2.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.weapon2.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'weapon2-' + idx }" @dragover.prevent="onSocketDragOver('weapon2', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('weapon2', idx, $event)" @contextmenu="onSocketRightClick('weapon2', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 防具区 -->
      <div 
        class="equipment-section" 
        :class="{ 'drag-over': dragOverSection === 'armor' }"
        @dragover.prevent="onSectionDragOver('armor')"
        @dragleave="onSectionDragLeave"
        @drop="onSectionDrop('armor', $event)"
      >
        <div class="section-title">防具</div>
        <div class="section-grid">
          <div 
            class="equipment-slot armor-slot"
            :class="{ 'has-equipment': equipment.head, 'drag-over': dragOverSlot === 'head' }"
            @click="selectSlot('head')"
            @contextmenu="unequipItem('head', $event)"
            @dragover.prevent="onSlotDragOver('head')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('head', $event)"
          >
            <div class="slot-icon">🎩</div>
            <div v-if="equipment.head" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.head) }">
                {{ equipment.head.icon || '🎩' }}
              </div>
              <div v-if="equipment.head.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.head.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'head-' + idx }" @dragover.prevent="onSocketDragOver('head', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('head', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot armor-slot"
            :class="{ 'has-equipment': equipment.chest, 'drag-over': dragOverSlot === 'chest' }"
            @click="selectSlot('chest')"
            @contextmenu="unequipItem('chest', $event)"
            @dragover.prevent="onSlotDragOver('chest')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('chest', $event)"
          >
            <div class="slot-icon">🛡️</div>
            <div v-if="equipment.chest" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.chest) }">
                {{ equipment.chest.icon || '🛡️' }}
              </div>
              <div v-if="equipment.chest.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.chest.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'chest-' + idx }" @dragover.prevent="onSocketDragOver('chest', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('chest', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot armor-slot"
            :class="{ 'has-equipment': equipment.gloves, 'drag-over': dragOverSlot === 'gloves' }"
            @click="selectSlot('gloves')"
            @contextmenu="unequipItem('gloves', $event)"
            @dragover.prevent="onSlotDragOver('gloves')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('gloves', $event)"
          >
            <div class="slot-icon">🧤</div>
            <div v-if="equipment.gloves" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.gloves) }">
                {{ equipment.gloves.icon || '🧤' }}
              </div>
              <div v-if="equipment.gloves.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.gloves.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'gloves-' + idx }" @dragover.prevent="onSocketDragOver('gloves', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('gloves', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot armor-slot"
            :class="{ 'has-equipment': equipment.boots, 'drag-over': dragOverSlot === 'boots' }"
            @click="selectSlot('boots')"
            @contextmenu="unequipItem('boots', $event)"
            @dragover.prevent="onSlotDragOver('boots')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('boots', $event)"
          >
            <div class="slot-icon">👢</div>
            <div v-if="equipment.boots" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.boots) }">
                {{ equipment.boots.icon || '👢' }}
              </div>
              <div v-if="equipment.boots.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.boots.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'boots-' + idx }" @dragover.prevent="onSocketDragOver('boots', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('boots', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 饰品区 -->
      <div 
        class="equipment-section" 
        :class="{ 'drag-over': dragOverSection === 'accessories' }"
        @dragover.prevent="onSectionDragOver('accessories')"
        @dragleave="onSectionDragLeave"
        @drop="onSectionDrop('accessories', $event)"
      >
        <div class="section-title">饰品</div>
        <div class="section-grid">
          <div 
            class="equipment-slot accessory-slot"
            :class="{ 'has-equipment': equipment.necklace, 'drag-over': dragOverSlot === 'necklace' }"
            @click="selectSlot('necklace')"
            @contextmenu="unequipItem('necklace', $event)"
            @dragover.prevent="onSlotDragOver('necklace')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('necklace', $event)"
          >
            <div class="slot-icon">📿</div>
            <div v-if="equipment.necklace" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.necklace) }">
                {{ equipment.necklace.icon || '📿' }}
              </div>
              <div v-if="equipment.necklace.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.necklace.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'necklace-' + idx }" @dragover.prevent="onSocketDragOver('necklace', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('necklace', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot accessory-slot"
            :class="{ 'has-equipment': equipment.ring1, 'drag-over': dragOverSlot === 'ring1' }"
            @click="selectSlot('ring1')"
            @contextmenu="unequipItem('ring1', $event)"
            @dragover.prevent="onSlotDragOver('ring1')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('ring1', $event)"
          >
            <div class="slot-icon">💍</div>
            <div v-if="equipment.ring1" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.ring1) }">
                {{ equipment.ring1.icon || '💍' }}
              </div>
              <div v-if="equipment.ring1.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.ring1.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'ring1-' + idx }" @dragover.prevent="onSocketDragOver('ring1', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('ring1', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot accessory-slot"
            :class="{ 'has-equipment': equipment.ring2, 'drag-over': dragOverSlot === 'ring2' }"
            @click="selectSlot('ring2')"
            @contextmenu="unequipItem('ring2', $event)"
            @dragover.prevent="onSlotDragOver('ring2')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('ring2', $event)"
          >
            <div class="slot-icon">💍</div>
            <div v-if="equipment.ring2" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.ring2) }">
                {{ equipment.ring2.icon || '💍' }}
              </div>
              <div v-if="equipment.ring2.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.ring2.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'ring2-' + idx }" @dragover.prevent="onSocketDragOver('ring2', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('ring2', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot accessory-slot"
            :class="{ 'has-equipment': equipment.ring3, 'drag-over': dragOverSlot === 'ring3' }"
            @click="selectSlot('ring3')"
            @contextmenu="unequipItem('ring3', $event)"
            @dragover.prevent="onSlotDragOver('ring3')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('ring3', $event)"
          >
            <div class="slot-icon">💍</div>
            <div v-if="equipment.ring3" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.ring3) }">
                {{ equipment.ring3.icon || '💍' }}
              </div>
              <div v-if="equipment.ring3.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.ring3.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'ring3-' + idx }" @dragover.prevent="onSocketDragOver('ring3', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('ring3', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot accessory-slot"
            :class="{ 'has-equipment': equipment.ring4, 'drag-over': dragOverSlot === 'ring4' }"
            @click="selectSlot('ring4')"
            @contextmenu="unequipItem('ring4', $event)"
            @dragover.prevent="onSlotDragOver('ring4')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('ring4', $event)"
          >
            <div class="slot-icon">💍</div>
            <div v-if="equipment.ring4" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.ring4) }">
                {{ equipment.ring4.icon || '💍' }}
              </div>
              <div v-if="equipment.ring4.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.ring4.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'ring4-' + idx }" @dragover.prevent="onSocketDragOver('ring4', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('ring4', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>

          <div 
            class="equipment-slot accessory-slot"
            :class="{ 'has-equipment': equipment.ring5, 'drag-over': dragOverSlot === 'ring5' }"
            @click="selectSlot('ring5')"
            @contextmenu="unequipItem('ring5', $event)"
            @dragover.prevent="onSlotDragOver('ring5')"
            @dragleave="onSlotDragLeave"
            @drop="onSlotDrop('ring5', $event)"
          >
            <div class="slot-icon">💍</div>
            <div v-if="equipment.ring5" class="equipment-item-wrapper">
              <div class="equipment-item-icon" :style="{ color: getItemColor(equipment.ring5) }">
                {{ equipment.ring5.icon || '💍' }}
              </div>
              <div v-if="equipment.ring5.socketCount > 0" class="equipment-sockets">
                <div v-for="(socket, idx) in (equipment.ring5.sockets || [])" :key="idx" class="socket-row" :class="{ 'has-skill': socket !== null && socket !== undefined, 'drop-target': dropTarget === 'ring5-' + idx }" @dragover.prevent="onSocketDragOver('ring5', idx, $event)" @dragleave="onSocketDragLeave" @drop="onSocketDrop('ring5', idx, $event)">
                  <div v-if="socket" class="socket-skill-icon" :title="getSkillName(socket)">{{ getSkillIcon(socket) }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 物品提示 -->
    <div v-if="selectedItem" class="item-tooltip">
      <div class="tooltip-header" :style="{ color: getItemColor(selectedItem) }">
        {{ selectedItem.name }}
      </div>
      <div class="tooltip-type">稀有度: {{ selectedItem.rarity }}</div>
      <div class="tooltip-level">等级: {{ selectedItem.level }}</div>
      <div class="tooltip-sockets">孔数: {{ selectedItem.socketCount }}</div>
      
      <div v-if="selectedItem.affixes && selectedItem.affixes.length > 0" class="tooltip-properties">
        <div class="properties-title">词条属性:</div>
        <div v-for="prop in selectedItem.affixes" :key="prop.id" class="property">
          {{ prop.name }}: {{ prop.value }}{{ prop.isPercentage ? '%' : '' }}
        </div>
      </div>

      <!-- 显示已插入的技能石 -->
      <div v-if="selectedItem.sockets && selectedItem.sockets.some(s => s !== null && s !== undefined)" class="tooltip-skills">
        <div class="skills-title">已插入技能石:</div>
        <div v-for="(socketId, socketIndex) in selectedItem.sockets" :key="socketIndex" class="skill-item">
          <div v-if="socketId" class="skill-info">
            <span class="skill-icon">[{{ socketIndex + 1 }}]</span>
            <span class="skill-name">{{ getSkillName(socketId) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useGameStore } from '@/stores/game'

const gameStore = useGameStore()
const selectedSlot = ref(null)
const selectedItem = ref(null)
const dragOverSection = ref(null)
const dragOverSlot = ref(null)
const dropTarget = ref(null)
const isDragging = ref(false)
const dragOffset = ref({ x: 0, y: 0 })

const equipment = computed(() => gameStore.playerEquipment || {})
const equipmentPosition = computed(() => gameStore.equipmentPosition)
const inventory = computed(() => gameStore.playerInventory || [])

const getItemColor = (item) => {
  if (!item) return '#ffffff'
  const colors = {
    '普通': '#ffffff',
    '魔法': '#0080ff',
    '稀有': '#ffd700',
    '传奇': '#ff0000'
  }
  return colors[item.rarity] || '#ffffff'
}

const getSkillName = (socketData) => {
  if (!socketData) return ''
  const skillStone = typeof socketData === 'string' ? null : socketData
  return skillStone ? skillStone.name : '未知技能'
}

const getSkillIcon = (socketData) => {
  if (!socketData) return ''
  const skillStone = typeof socketData === 'string' ? null : socketData
  return skillStone ? skillStone.icon || '❓' : '❓'
}

const selectSlot = (slotName) => {
  selectedSlot.value = slotName
  const item = equipment.value[slotName]
  if (item) {
    selectedItem.value = item
  }
}

const unequipItem = (slotName, event) => {
  event.preventDefault()
  event.stopPropagation()
  // if (confirm('确定要卸下这个装备吗？')) {
    gameStore.unequipItem(slotName)
    selectedItem.value = null
    selectedSlot.value = null
  // }
}

const onSectionDragOver = (section) => {
  dragOverSection.value = section
}

const onSectionDragLeave = () => {
  dragOverSection.value = null
}

  const onSectionDrop = (section, event) => {
    event.preventDefault()
    dragOverSection.value = null

    try {
      const dragDataStr = event.dataTransfer.getData('text/plain')
      if (!dragDataStr) return

      const dragData = JSON.parse(dragDataStr)

      console.log('EquipmentPanel - onSectionDrop:', {
        section,
        dragData
      })

      if (dragData.type !== 'item') {
        // alert('只能将装备放入装备栏')
        return
      }

      const itemIndex = dragData.itemIndex
      if (itemIndex < 0 || itemIndex >= inventory.value.length) return

      const item = inventory.value[itemIndex]
      if (!item) return

      console.log('Item to equip:', {
        name: item.name,
        type: item.type
      })

      let targetSlot = null

      if (section === 'weapons') {
        if (item.type === 'weapon') {
          targetSlot = !equipment.value.weapon1 ? 'weapon1' : 'weapon2'
        }
      } else if (section === 'armor') {
        if (item.type === 'armor') {
          if (item.name.includes('甲') || item.name.includes('袍')) {
            targetSlot = 'chest'
          } else if (item.name.includes('头盔') || item.name.includes('帽')) {
            targetSlot = 'head'
          } else if (item.name.includes('手')) {
            targetSlot = 'gloves'
          } else if (item.name.includes('鞋') || item.name.includes('靴')) {
            targetSlot = 'boots'
          }
        }
      } else if (section === 'accessories') {
        if (item.type === 'accessory') {
          for (let i = 1; i <= 5; i++) {
            if (!equipment.value[`ring${i}`]) {
              targetSlot = `ring${i}`
              break
            }
          }
          if (!targetSlot && !equipment.value.necklace) {
            targetSlot = 'necklace'
          }
        }
      }

      if (targetSlot) {
        const existingItem = gameStore.playerEquipment[targetSlot]
        if (existingItem) {
          inventory.value.push({ ...existingItem })
        }

        gameStore.playerEquipment[targetSlot] = item
        inventory.value.splice(itemIndex, 1)

        selectedItem.value = null
        selectedSlot.value = null

        console.log('Equipped successfully to:', targetSlot)
      } else {
        console.log('Cannot equip - no valid slot found')
        // alert('该物品不能装备到这个区域')
      }
    } catch (e) {
      console.error('Drop error:', e)
    }
  }

  const onSlotDragOver = (slotName) => {
  dragOverSlot.value = slotName
}

const onSlotDragLeave = () => {
  dragOverSlot.value = null
}

const onSlotDrop = (slotName, event) => {
  event.preventDefault()
  dragOverSlot.value = null

  try {
    const dragDataStr = event.dataTransfer.getData('text/plain')
    if (!dragDataStr) return

    const dragData = JSON.parse(dragDataStr)

    if (dragData.type !== 'item') {
      //alert('只能将装备放入装备栏')
      return
    }

    const itemIndex = dragData.itemIndex
    if (itemIndex < 0 || itemIndex >= inventory.value.length) return

    const item = inventory.value[itemIndex]
    if (!item) return

    console.log('EquipmentPanel - onSlotDrop:', {
      slotName,
      itemName: item.name,
      itemType: item.type,
      item
    })

    let canEquip = false

    if (slotName === 'weapon1' || slotName === 'weapon2') {
      canEquip = item.type === 'weapon'
      console.log('Weapon slot check:', canEquip)
    } else if (slotName === 'head' || slotName === 'chest' || slotName === 'gloves' || slotName === 'boots') {
      canEquip = item.type === 'armor'
      console.log('Armor slot check:', canEquip)
    } else if (slotName === 'necklace' || slotName.startsWith('ring')) {
      canEquip = item.type === 'accessory'
      console.log('Accessory slot check:', canEquip)
    }

    if (!canEquip) {
      console.log('Cannot equip item to this slot')
      return
    }

    if (canEquip) {
      const existingItem = gameStore.playerEquipment[slotName]
      if (existingItem) {
        inventory.value.push({ ...existingItem })
      }

      gameStore.playerEquipment[slotName] = item
      inventory.value.splice(itemIndex, 1)

      selectedItem.value = null
      selectedSlot.value = null
    }
  } catch (e) {
    console.error('Drop error:', e)
  }
}

const onSocketDragOver = (slotName, socketIndex, event) => {
  event.preventDefault()
  event.stopPropagation()
  dropTarget.value = `${slotName}-${socketIndex}`
}

const onSocketDragLeave = () => {
  dropTarget.value = null
}

const onSocketDrop = (slotName, socketIndex, event) => {
  event.preventDefault()
  event.stopPropagation()
  dropTarget.value = null

  try {
    const dragDataStr = event.dataTransfer.getData('text/plain')
    if (!dragDataStr) return

    const dragData = JSON.parse(dragDataStr)

    if (dragData.type !== 'skillStone') {
      return
    }

    const itemIndex = dragData.itemIndex
    if (itemIndex < 0 || itemIndex >= inventory.value.length) return

    const skillStone = inventory.value[itemIndex]
    if (!skillStone) return

    console.log('onSocketDrop', skillStone.name,skillStone.cooldown)

    const item = equipment.value[slotName]
    if (!item || !item.sockets || socketIndex < 0 || socketIndex >= item.sockets.length) return

    if (item.sockets[socketIndex] !== null && item.sockets[socketIndex] !== undefined) {
      if (!confirm('插槽已有技能石，是否替换？')) return
    }

    item.sockets[socketIndex] = { ...skillStone }

    inventory.value.splice(itemIndex, 1)
    selectedItem.value = null
    selectedSlot.value = null
  } catch (e) {
    console.error('Socket drop error:', e)
  }
}

const onSocketRightClick = (slotName, socketIndex, event) => {
  event.preventDefault()
  event.stopPropagation()

  try {
    const item = equipment.value[slotName]
    if (!item || !item.sockets || socketIndex < 0 || socketIndex >= item.sockets.length) return

    const skillStone = item.sockets[socketIndex]
    if (!skillStone) return

    console.log('onSocketRightClick - 卸载技能石头:', {
      slotName,
      socketIndex,
      skillName: getSkillName(skillStone)
    })

    // 将技能石头添加到物品栏
    inventory.value.push({ ...skillStone })

    // 从装备插槽中移除技能石头
    item.sockets[socketIndex] = null

    // 更新选中的物品信息
    if (selectedSlot.value === slotName) {
      selectedItem.value = { ...item }
    }

    console.log('技能石头已卸载到物品栏:', getSkillName(skillStone))
  } catch (e) {
    console.error('Socket right click error:', e)
  }
}

const startDrag = (e) => {
  if (e.target.closest('.equipment-slot') || e.target.closest('.socket-row')) return
  isDragging.value = true
  dragOffset.value = {
    x: e.clientX - equipmentPosition.value.x,
    y: e.clientY - equipmentPosition.value.y
  }
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', stopDrag)
}

const onMouseMove = (e) => {
  if (!isDragging.value) return
  const newPosition = {
    x: e.clientX - dragOffset.value.x,
    y: e.clientY - dragOffset.value.y
  }
  gameStore.updateEquipmentPosition(newPosition.x, newPosition.y)
}

const stopDrag = () => {
  isDragging.value = false
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', stopDrag)
}
</script>

<style scoped>
.equipment-panel {
  position: absolute;
  background: rgba(20, 20, 30, 0.95);
  border: 2px solid #444;
  border-radius: 8px;
  padding: 10px;
  user-select: none;
  z-index: 1000;
}

.panel-header {
  font-size: 16px;
  font-weight: bold;
  color: #fff;
  text-align: center;
  padding: 10px;
  background: rgba(40, 40, 50, 0.8);
  border-radius: 5px;
  margin-bottom: 10px;
}

.equipment-sections {
  display: flex;
  gap: 15px;
}

.equipment-section {
  background: rgba(30, 30, 40, 0.8);
  border: 2px solid #555;
  border-radius: 5px;
  padding: 10px;
  transition: all 0.2s ease;
}

.equipment-section.drag-over {
  border-color: #9932cc;
  background: rgba(50, 30, 50, 0.8);
}

.section-title {
  font-size: 14px;
  font-weight: bold;
  color: #ffcc00;
  text-align: center;
  margin-bottom: 10px;
}

.section-grid {
  display: grid;
  grid-template-columns: repeat(2, 100px);
  gap: 10px;
}

.equipment-slot {
  width: 100px;
  height: 150px;
  border: 2px solid #555;
  border-radius: 5px;
  background: rgba(50, 50, 50, 0.8);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  transition: all 0.2s ease;
}

.equipment-slot:hover {
  border-color: #888;
  transform: scale(1.05);
  z-index: 10;
}

.equipment-slot.has-equipment {
  border-color: #666;
  background: rgba(70, 70, 70, 0.8);
}

.equipment-slot.drag-over {
  border-color: #9932cc;
  box-shadow: 0 0 10px rgba(153, 50, 204, 0.5);
}

.slot-icon {
  font-size: 32px;
  opacity: 0.5;
}

.equipment-item-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
}

.equipment-item-icon {
  font-size: 48px;
  font-weight: bold;
  text-align: center;
  line-height: 100px;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}

.equipment-sockets {
  position: absolute;
  bottom: 0;
  right: 0;
  display: flex;
  gap: 2px;
  flex-wrap: wrap;
  max-width: 100px;
  justify-content: flex-end;
}

.socket-row {
  width: 24px;
  height: 24px;
  border: 3px solid #666;
  border-radius: 50%;
  background: rgba(30, 30, 30, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.socket-row.has-skill {
  border-color: #9932cc;
  background: rgba(50, 30, 50, 0.9);
}

.socket-row.drop-target {
  border-color: #ffcc00;
  background: rgba(60, 50, 30, 0.9);
  box-shadow: 0 0 8px rgba(255, 204, 0, 0.5);
}

.socket-row:hover {
  border-color: #ccc;
  transform: scale(1.1);
}

.socket-skill-icon {
  font-size: 14px;
  color: #9932cc;
}

.item-tooltip {
  position: absolute;
  left: -220px;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(0, 0, 0, 0.95);
  border: 1px solid #555;
  border-radius: 5px;
  padding: 12px;
  min-width: 200px;
  max-width: 200px;
  z-index: 2000;
  color: #fff;
}

.tooltip-header {
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 5px;
}

.tooltip-type, .tooltip-level, .tooltip-sockets {
  font-size: 12px;
  color: #aaa;
  margin-bottom: 3px;
}

.tooltip-properties {
  margin-top: 8px;
  border-top: 1px solid #444;
  padding-top: 8px;
}

.properties-title {
  font-size: 11px;
  color: #ffcc00;
  margin-bottom: 4px;
  font-weight: bold;
}

.property {
  font-size: 10px;
  color: #ccc;
  margin-bottom: 2px;
  line-height: 1.3;
}

.tooltip-skills {
  margin-top: 8px;
  border-top: 1px solid #444;
  padding-top: 8px;
}

.skills-title {
  font-size: 11px;
  color: #9932cc;
  margin-bottom: 4px;
  font-weight: bold;
}

.skill-item {
  margin-bottom: 4px;
}

.skill-info {
  display: flex;
  align-items: center;
  font-size: 10px;
  color: #ccc;
}

.skill-icon {
  color: #9932cc;
  margin-right: 5px;
  font-weight: bold;
}

.skill-name {
  flex: 1;
}
</style>