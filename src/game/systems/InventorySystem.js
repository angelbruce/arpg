import { GAME_CONSTANTS } from '@/constants/gameConstants'

export class InventorySystem {
  constructor() {
    this.maxSlots = GAME_CONSTANTS.INVENTORY_ROWS * GAME_CONSTANTS.INVENTORY_COLS
    this.items = new Array(this.maxSlots).fill(null)
  }
  
  // 添加物品到背包
  addItem(item) {
    const emptySlot = this.findEmptySlot()
    if (emptySlot !== -1) {
      this.items[emptySlot] = item
      return true
    }
    return false // 背包已满
  }
  
  // 查找空槽位
  findEmptySlot() {
    return this.items.findIndex(item => item === null)
  }
  
  // 移除物品
  removeItem(slotIndex) {
    if (this.isValidSlot(slotIndex) && this.items[slotIndex]) {
      const item = this.items[slotIndex]
      this.items[slotIndex] = null
      return item
    }
    return null
  }
  
  // 移动物品
  moveItem(fromSlot, toSlot) {
    if (this.isValidSlot(fromSlot) && this.isValidSlot(toSlot)) {
      const temp = this.items[toSlot]
      this.items[toSlot] = this.items[fromSlot]
      this.items[fromSlot] = temp
      return true
    }
    return false
  }
  
  // 检查槽位是否有效
  isValidSlot(slotIndex) {
    return slotIndex >= 0 && slotIndex < this.maxSlots
  }
  
  // 获取指定位置的物品
  getItem(slotIndex) {
    if (this.isValidSlot(slotIndex)) {
      return this.items[slotIndex]
    }
    return null
  }
  
  // 获取背包中指定类型的物品数量
  getItemCount(itemType) {
    return this.items.filter(item => item && item.type === itemType).length
  }
  
  // 获取所有物品
  getAllItems() {
    return this.items.filter(item => item !== null)
  }
  
  // 清空背包
  clear() {
    this.items.fill(null)
  }
  
  // 排序物品
  sortItems(sortBy = 'rarity') {
    const items = this.getAllItems()
    
    switch (sortBy) {
      case 'rarity':
        items.sort((a, b) => b.rarity.id - a.rarity.id)
        break
      case 'type':
        items.sort((a, b) => a.type.localeCompare(b.type))
        break
      case 'name':
        items.sort((a, b) => a.name.localeCompare(b.name))
        break
      default:
        break
    }
    
    // 重新填充背包
    this.clear()
    items.forEach(item => this.addItem(item))
  }
}