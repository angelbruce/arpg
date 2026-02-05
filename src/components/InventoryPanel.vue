<template>
  <div 
    class="inventory-panel"
    :class="{ 'collapsed': isCollapsed }"
    :style="{ left: inventoryPosition.x + 'px', top: inventoryPosition.y + 'px' }"
    @mousedown="startDrag"
  >
    <div class="panel-header" @click="toggleCollapse">
      <span>🎒 物品栏</span>
    </div>
    
    <div  class="inventory-grid">
      <div
        v-for="slot in inventorySlots"
        :key="slot.index"
        class="inventory-slot"
        :class="{ 
          'has-item': slot.item, 
          'selected': selectedSlot === slot.index,
          'rarity-normal': slot.item && slot.item.rarity === '普通',
          'rarity-magic': slot.item && slot.item.rarity === '魔法',
          'rarity-rare': slot.item && slot.item.rarity === '稀有',
          'rarity-legendary': slot.item && slot.item.rarity === '传奇',
          'skill-stone-selected': selectedSkillStoneSlot === slot.index
        }"
        @click="selectSlot(slot.index)"
        @contextmenu="useItem(slot.index, $event)"
        @mouseenter="showItemTooltip(slot.index)"
        @mouseleave="hideItemTooltip"
      >
         <div v-if="slot.item" 
              class="item-display" 
              :style="{ color: getItemColor(slot.item) }"
              :draggable="true"
              @dragstart="onDragStart(slot.item, $event)"
              @dragend="onDragEnd">
           <div class="item-icon">{{ slot.item.icon || '⚔️' }}</div>
           <div v-if="slot.item.socketCount > 0" class="item-sockets">
             <div v-for="(socket, idx) in (slot.item.sockets || [])" :key="idx" class="socket-dot"></div>
           </div>
         </div>
         <div v-else 
              class="empty-slot"
              @dragover.prevent="onInventorySlotDragOver"
              @dragleave="onInventorySlotDragLeave"
              @drop="onInventorySlotDrop(slot.index, $event)">
         </div>

        <div class="slot-number">{{ slot.index + 1 }}</div>
      </div>
    </div>
    
    <!-- 物品详情提示 -->
    <div v-if="showTooltip && selectedItem" class="item-tooltip">
      <div class="tooltip-header" :style="{ color: getItemColor(selectedItem) }">
        {{ selectedItem.name }}
      </div>
      <div class="tooltip-type" >稀有度: {{ selectedItem.rarity }}</div>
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
            <span class="skill-icon">[{{ socketIndex + 1 }}] </span>
            <span class="skill-name">{{ getSkillName(socketId) }}</span>
            <button @click.stop="removeSkillStone(selectedSlot, socketIndex)" class="remove-skill-btn">取出</button>
          </div>
        </div>
      </div>

      <div class="tooltip-actions">
        <button @click="equipItem(selectedSlot)" class="action-btn" :disabled="!canEquip(selectedItem)">
          装备
        </button>
        <button @click="useSkillStone(selectedSlot)" class="action-btn" :disabled="!selectedItem || selectedItem.socketCount === 0">
          插入技能石
        </button>
        <button @click="dropItem(selectedSlot)" class="action-btn danger">
          丢弃
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useGameStore } from '@/stores/game'

const gameStore = useGameStore()
const selectedSlot = ref(-1)
const showTooltip = ref(false)
const selectedItem = ref(null)
const isDragging = ref(false)
const dragOffset = ref({ x: 0, y: 0 })
const selectedSkillStoneSlot = ref(-1)

const inventory = computed(() => gameStore.playerInventory || [])
const inventoryPosition = computed(() => gameStore.inventoryPosition)
const isCollapsed = computed(() => gameStore.isInventoryCollapsed)

// Create 20x10 grid (200 slots)
const inventorySlots = computed(() => {
  const slots = []
  for (let i = 0; i < 200; i++) {
    slots.push({
      index: i,
      item: inventory.value[i] || null
    })
  }
  return slots
})

const getItemColor = (item) => {
  if (!item) return '#ffffff'
  if (typeof item.getColor === 'function') {
    return item.getColor()
  }
  const colors = {
    '普通': '#ffffff',
    '魔法': '#0080ff',
    '稀有': '#ffd700',
    '传奇': '#ff0000'
  }
  return colors[item.rarity] || '#ffffff'
}

const selectSlot = (index) => {
  selectedSlot.value = index
  const item = inventory.value[index]
  if (item) {
    selectedItem.value = item
    showTooltip.value = true
  } else {
    selectedItem.value = null
    showTooltip.value = false
  }
}

const showItemTooltip = (index) => {
  const item = inventory.value[index]
  if (item) {
    selectedItem.value = item
    showTooltip.value = true
  }
}

const hideItemTooltip = () => {
  if (!selectedSlot.value || selectedSlot.value === -1) {
    showTooltip.value = false
  }
}

// 拖拽开始
const onDragStart = (item, event) => {
  event.dataTransfer.effectAllowed = 'move'

  console.log('InventoryPanel - onDragStart:', {
    itemName: item.name,
    itemType: item.type,
    isSkillStone: isSkillStone(item)
  })

  const dragData = {
    type: isSkillStone(item) ? 'skillStone' : 'item',
    itemId: item.id,
    itemIndex: inventory.value.findIndex(i => i?.id === item.id),
    itemType: item.type
  }

  if(dragData.type === 'skillStone') {
    console.log("onDragStart",item.name,dragData.cooldown)
  }

  event.dataTransfer.setData('text/plain', JSON.stringify(dragData))
  console.log('开始拖拽:', item.name, dragData.type, 'itemType:', dragData.itemType)
}

// 拖拽结束
const onDragEnd = (event) => {
  event.dataTransfer.clearData()
  console.log('拖拽结束')
}

const isSkillStone = (item) => {
  console.log('isSkillStone',item)
  if (!item) return false;
  if (item.type === 'weapon') return false;
  const skillTypes = ['法术类', '近战类', '远战类', '辅助类', 'fireball', 'heal', 'passive', 'aura',]
  return skillTypes.includes(item.type) || item.type?.includes('skill') ||
         (item.icon && ['🔥', '❄️', '⚡', '⚔️', '🗡️', '🪓', '🏹', '☠️'].includes(item.icon))
}

const useItem = (index, event) => {
  event.preventDefault()
  event.stopPropagation()
  const item = inventory.value[index]

  if (!item) return

  if (isSkillStone(item)) {
    selectedSkillStoneSlot.value = index
    console.log('右键选中技能石:', item.name)
    return
  }

  if (selectedSkillStoneSlot.value !== -1) {
    const skillStone = inventory.value[selectedSkillStoneSlot.value]
    const targetItem = item

    if (targetItem.socketCount > 0) {
      const emptySocketIndex = targetItem.sockets ? targetItem.sockets.findIndex(s => s === null || s === undefined) : -1
      if (emptySocketIndex !== -1) {
        if (targetItem.sockets) {
          targetItem.sockets[emptySocketIndex] = { ...skillStone }
        }

        const skillStoneIndex = inventory.value.findIndex(i => i?.id === skillStone.id)
        if (skillStoneIndex > -1) {
          inventory.value.splice(skillStoneIndex, 1)
        }

        if (selectedSkillStoneSlot.value === skillStoneIndex) {
          selectedSkillStoneSlot.value = -1
        }

        console.log('右键插入技能石')
        return
      }
    }
    // alert('目标物品没有空的插槽')
    return
  }

  // alert('请使用右键拖拽将物品装备到装备栏')
}

const canEquip = (item) => {
  if (!item) return false

  console.log('canEquip - Item:', {
    name: item.name,
    type: item.type
  })

  const weaponNames = ['长剑', '法杖', '匕首', '战斧', '弓箭', '剑', '锤', '矛', '斧', '刀', '弓']
  const armorNames = ['护甲', '头盔', '手套', '靴子', '甲', '帽', '手', '靴']
  const accessoryNames = ['项链', '戒指']

  if (item.type === 'weapon' || weaponNames.some(name => item.name.includes(name))) {
    console.log('canEquip - Weapon detected')
    return true
  }
  if (item.type === 'armor' || armorNames.some(name => item.name.includes(name))) {
    console.log('canEquip - Armor detected')
    return true
  }
  if (item.type === 'accessory' || item.type === 'accessory' || accessoryNames.some(name => item.name.includes(name))) {
    console.log('canEquip - Accessory detected')
    return true
  }

  console.log('canEquip - Not equipable')
  return false
}

const equipItem = (index) => {
  const item = inventory.value[index]
  if (!item || !canEquip(item)) return
  
  let slotName = null
  if (item.type === 'weapon') {
    slotName = !gameStore.playerEquipment.weapon1 ? 'weapon1' : 'weapon2'
  } else if (item.type === 'armor') {
    if (item.name.includes('甲') || item.name.includes('袍')) slotName = 'chest'
    else if (item.name.includes('头盔') || item.name.includes('帽')) slotName = 'head'
    else if (item.name.includes('手')) slotName = 'gloves'
    else if (item.name.includes('鞋') || item.name.includes('靴')) slotName = 'boots'
  } else if (item.type === 'accessory') {
    for (let i = 1; i <= 5; i++) {
      if (!gameStore.playerEquipment[`ring${i}`]) {
        slotName = `ring${i}`
        break
      }
    }
    if (!slotName && !gameStore.playerEquipment.necklace) {
      slotName = 'necklace'
    }
  }
  
  if (slotName) {
    gameStore.equipItem(item, slotName)
    const itemIndex = inventory.value.findIndex(i => i?.id === item.id)
    if (itemIndex > -1) {
      inventory.value.splice(itemIndex, 1)
    }
    showTooltip.value = false
    selectedItem.value = null
    selectedSlot.value = -1
  }
}

const useSkillStone = (index) => {
  const item = inventory.value[index]
  if (!item || item.socketCount === 0) {
    return
  }

  const skillStones = inventory.value.filter(i => isSkillStone(i))

  if (skillStones.length === 0) {
    // alert('物品栏中没有技能石')
    return
  }

  const emptySocketIndex = item.sockets ? item.sockets.findIndex(s => s === null || s === undefined) : -1
  if (emptySocketIndex === -1) {
    // alert('这个物品没有空的插槽了')
    return
  }

  const skillStoneNames = skillStones.map((s, i) => `${i + 1}. ${s.name}`).join('\n')
  const selectedSkillName = prompt(`请选择要插入的技能石（输入序号):\n${skillStoneNames}`)

  if (selectedSkillName === null) return

  const skillStoneIndex = parseInt(selectedSkillName) - 1
  if (isNaN(skillStoneIndex) || skillStoneIndex < 0 || skillStoneIndex >= skillStones.length) {
    // alert('无效的选择')
    return
  }

  const skillStone = skillStones[skillStoneIndex]

  if (item.sockets) {
    item.sockets[emptySocketIndex] = { ...skillStone }
  }

  const stoneIndex = inventory.value.findIndex(i => i?.id === skillStone.id)
  if (stoneIndex > -1) {
    inventory.value.splice(stoneIndex, 1)
  }

  console.log('成功插入技能石')
}

const dropItem = (index) => {
  if (confirm('确定要丢弃这个物品吗？')) {
    const itemIndex = inventory.value.findIndex(i => i?.id === inventory.value[index]?.id)
    if (itemIndex > -1) {
      inventory.value.splice(itemIndex, 1)
    }
    showTooltip.value = false
    selectedItem.value = null
    selectedSlot.value = -1
  }
}

const getSkillName = (skillStoneIdOrData) => {
  if (!skillStoneIdOrData) return ''
  const skillStone = typeof skillStoneIdOrData === 'string' ?
    inventory.value.find(i => i?.id === skillStoneIdOrData) : skillStoneIdOrData
  return skillStone ? skillStone.name : '未知技能'
}

const removeSkillStone = (itemSlotIndex, socketIndex) => {
  const item = inventory.value[itemSlotIndex]
  if (!item || !item.sockets || socketIndex < 0 || socketIndex >= item.sockets.length) return

  const socketData = item.sockets[socketIndex]
  if (!socketData) return

  item.sockets[socketIndex] = null

  const skillStone = typeof socketData === 'string' ?
    inventory.value.find(i => i?.id === socketData) : socketData

  if (skillStone) {
    inventory.value.push({ ...skillStone })
  }

  console.log('已取出技能石')
}

const toggleCollapse = () => {
  gameStore.toggleInventoryCollapse()
}

const startDrag = (e) => {
  if (e.target.closest('.inventory-slot') || e.target.closest('.collapse-icon')) return
  e.preventDefault()
  e.stopPropagation()
  
  isDragging.value = true
  dragOffset.value = {
    x: e.clientX - inventoryPosition.value.x,
    y: e.clientY - inventoryPosition.value.y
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
  gameStore.updateInventoryPosition(newPosition.x, newPosition.y)
}

const stopDrag = () => {
  isDragging.value = false
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', stopDrag)
}

// 物品栏拖放接收
const onInventorySlotDragOver = () => {
}

const onInventorySlotDragLeave = () => {
}

const onInventorySlotDrop = (slotIndex, event) => {
  event.preventDefault()
  event.stopPropagation()

  try {
    const dragDataStr = event.dataTransfer.getData('text/plain')
    if (!dragDataStr) return

    const dragData = JSON.parse(dragDataStr)

    console.log('InventoryPanel - onInventorySlotDrop:', {
      slotIndex,
      dragData
    })

    if (dragData.type !== 'item') {
      return
    }

    const sourceItemIndex = dragData.itemIndex
    if (sourceItemIndex < 0 || sourceItemIndex >= inventory.value.length) return

    const sourceItem = inventory.value[sourceItemIndex]
    if (!sourceItem) return

    // 如果是空槽位，直接放入
    if (!inventory.value[slotIndex]) {
      inventory.value[slotIndex] = { ...sourceItem }
      inventory.value.splice(sourceItemIndex, 1)
      console.log('Dropped item to empty slot:', slotIndex)
      return
    }

    // 如果槽位有物品，交换位置
    const targetItem = inventory.value[slotIndex]
    inventory.value[slotIndex] = { ...sourceItem }
    inventory.value[sourceItemIndex] = targetItem

    console.log('Swapped items:', {
      sourceIndex,
      targetIndex: slotIndex,
      sourceItem: sourceItem.name,
      targetItem: targetItem.name
    })
  } catch (e) {
    console.error('Inventory slot drop error:', e)
  }
}

onUnmounted(() => {
  document.removeEventListener('mousemove', onMouseMove)
  document.removeEventListener('mouseup', stopDrag)
})
</script>

<style scoped>
.inventory-panel {
  position: absolute;
  background: rgba(20, 20, 30, 0.95);
  border: 2px solid #444;
  border-radius: 8px;
  padding: 10px;
  user-select: none;
  z-index: 1000;
  transition: all 0.3s ease;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background: rgba(40, 40, 50, 0.8);
  border-radius: 5px;
  margin-bottom: 10px;
  cursor: move;
}

.panel-header span:first-child {
  font-size: 16px;
  font-weight: bold;
  color: #fff;
}

.collapse-icon {
  color: #888;
  cursor: pointer;
}

.inventory-grid {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  grid-template-rows: repeat(20, 1fr);
  gap: 2px;
}

.inventory-slot {
  width: 20px;
  height: 20px;
  border: 1px solid #555;
  border-radius: 2px;
  background: rgba(50, 50, 50, 0.8);
  cursor: pointer;
  position: relative;
  transition: all 0.2s ease;
}

.inventory-slot:hover {
  border-color: #888;
  transform: scale(1.1);
  z-index: 10;
}

.inventory-slot.has-item {
  border-color: #666;
  background: rgba(70, 70, 70, 0.8);
}

.inventory-slot.selected {
  border-color: #fff;
  box-shadow: 0 0 5px rgba(255, 255, 255, 0.5);
}

.inventory-slot.rarity-normal.has-item {
  border-color: #ffffff;
}

.inventory-slot.rarity-magic.has-item {
  border-color: #0080ff;
}

.inventory-slot.rarity-rare.has-item {
  border-color: #ffd700;
}

.inventory-slot.rarity-legendary.has-item {
  border-color: #ff0000;
}

.inventory-slot.skill-stone-selected {
  border-color: #9932cc;
  box-shadow: 0 0 10px rgba(153, 50, 204, 0.5);
  animation: skillPulse 1s infinite;
}

@keyframes skillPulse {
  0%, 100% {
    box-shadow: 0 0 5px rgba(153, 50, 204, 0.3);
  }
  50% {
    box-shadow: 0 0 15px rgba(153, 50, 204, 0.7);
  }
}

.item-display {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.item-icon {
  font-size: 14px;
  font-weight: bold;
  text-align: center;
  line-height: 20px;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
}

.item-sockets {
  position: absolute;
  bottom: 2px;
  right: 2px;
  display: flex;
  gap: 1px;
}

.socket-dot {
  width: 1.8px;
  height: 1.8px;
  background: rgb(252, 250, 248);
  border-radius: 1px;
}

.empty-slot {
  width: 100%;
  height: 100%;
  background: transparent;
}

.slot-number {
  position: absolute;
  bottom: 0;
  right: 0;
  font-size: 8px;
  color: #666;
  pointer-events: none;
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
  justify-content: space-between;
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

.remove-skill-btn {
  padding: 2px 4px;
  font-size: 9px;
  background: rgba(150, 100, 100, 0.8);
  border: 1px solid #666;
  color: #fff;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.remove-skill-btn:hover {
  background: rgba(170, 120, 120, 0.9);
  border-color: #888;
}

.tooltip-actions {
  margin-top: 10px;
  display: flex;
  gap: 5px;
}

.action-btn {
  flex: 1;
  padding: 4px 6px;
  font-size: 10px;
  background: rgba(100, 150, 100, 0.8);
  border: 1px solid #666;
  color: #fff;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: rgba(120, 170, 120, 0.9);
  border-color: #888;
}

.action-btn:disabled {
  background: rgba(80, 80, 80, 0.8);
  color: #666;
  cursor: not-allowed;
}

.action-btn.danger {
  background: rgba(150, 100, 100, 0.8);
}

.action-btn.danger:hover {
  background: rgba(170, 120, 120, 0.9);
}
</style>
