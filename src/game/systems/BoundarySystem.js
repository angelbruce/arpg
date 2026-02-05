// Boundary constraints for game entities
export const BOUNDARY_CONSTANTS = {
  // Screen boundaries (assuming 1920x1080 typical resolution)
  SCREEN_WIDTH: 1920,
  SCREEN_HEIGHT: 1080,
  
  // Player size
  PLAYER_WIDTH: 40,
  PLAYER_HEIGHT: 40,
  
  // Safety margin to keep entities fully on screen
  BOUNDARY_MARGIN: 10
}

// Boundary checking utility functions
export class BoundarySystem {
  static isWithinBounds(position, width, height) {
    const { SCREEN_WIDTH, SCREEN_HEIGHT, BOUNDARY_MARGIN } = BOUNDARY_CONSTANTS
    
    return (
      position.x >= BOUNDARY_MARGIN &&
      position.x <= SCREEN_WIDTH - width - BOUNDARY_MARGIN &&
      position.y >= BOUNDARY_MARGIN &&
      position.y <= SCREEN_HEIGHT - height - BOUNDARY_MARGIN
    )
  }
  
  static constrainToBoundary(position, width, height, velocity) {
    const { SCREEN_WIDTH, SCREEN_HEIGHT, BOUNDARY_MARGIN } = BOUNDARY_CONSTANTS
    const constrainedPos = { ...position }
    const constrainedVel = { ...velocity }
    
    // Constrain X position
    if (constrainedPos.x < BOUNDARY_MARGIN) {
      constrainedPos.x = BOUNDARY_MARGIN
      constrainedVel.x = 0 // Stop movement if hitting boundary
    } else if (constrainedPos.x > SCREEN_WIDTH - width - BOUNDARY_MARGIN) {
      constrainedPos.x = SCREEN_WIDTH - width - BOUNDARY_MARGIN
      constrainedVel.x = 0
    }
    
    // Constrain Y position
    if (constrainedPos.y < BOUNDARY_MARGIN) {
      constrainedPos.y = BOUNDARY_MARGIN
      constrainedVel.y = 0 // Stop movement if hitting boundary
    } else if (constrainedPos.y > SCREEN_HEIGHT - height - BOUNDARY_MARGIN) {
      constrainedPos.y = SCREEN_HEIGHT - height - BOUNDARY_MARGIN
      constrainedVel.y = 0
    }
    
    return {
      position: constrainedPos,
      velocity: constrainedVel
    }
  }
  
  static getValidPosition(x, y, width, height) {
    const { SCREEN_WIDTH, SCREEN_HEIGHT, BOUNDARY_MARGIN } = BOUNDARY_CONSTANTS
    
    // Clamp position to valid bounds
    const validX = Math.max(BOUNDARY_MARGIN, Math.min(x, SCREEN_WIDTH - width - BOUNDARY_MARGIN))
    const validY = Math.max(BOUNDARY_MARGIN, Math.min(y, SCREEN_HEIGHT - height - BOUNDARY_MARGIN))
    
    return { x: validX, y: validY }
  }
  
  // 检查两个矩形是否重叠
  static checkOverlap(rect1, rect2) {
    return !(
      rect1.x + rect1.width < rect2.x ||
      rect2.x + rect2.width < rect1.x ||
      rect1.y + rect1.height < rect2.y ||
      rect2.y + rect2.height < rect1.y
    )
  }
  
  // 分离重叠的实体
  static separateEntities(entity1, entity2) {
    const { PLAYER_WIDTH, PLAYER_HEIGHT } = BOUNDARY_CONSTANTS
    const rect1 = {
      x: entity1.x,
      y: entity1.y,
      width: entity1.width || PLAYER_WIDTH,
      height: entity1.height || PLAYER_HEIGHT
    }
    const rect2 = {
      x: entity2.x,
      y: entity2.y,
      width: entity2.width || PLAYER_WIDTH,
      height: entity2.height || PLAYER_HEIGHT
    }
    
    if (!this.checkOverlap(rect1, rect2)) {
      return
    }
    
    // 计算中心点
    const center1 = {
      x: rect1.x + rect1.width / 2,
      y: rect1.y + rect1.height / 2
    }
    const center2 = {
      x: rect2.x + rect2.width / 2,
      y: rect2.y + rect2.height / 2
    }
    
    // 计算分离向量
    const dx = center1.x - center2.x
    const dy = center1.y - center2.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    
    if (distance === 0) {
      // 完全重叠，随机方向分离
      const angle = Math.random() * Math.PI * 2
      const offset = 2
      entity1.x += Math.cos(angle) * offset
      entity1.y += Math.sin(angle) * offset
      entity2.x -= Math.cos(angle) * offset
      entity2.y -= Math.sin(angle) * offset
      return
    }
    
    // 计算重叠距离
    const minDistance = Math.max(rect1.width, rect2.width) / 2 + Math.max(rect1.height, rect2.height) / 2
    const overlap = minDistance - distance
    
    if (overlap > 0) {
      const separationX = (dx / distance) * overlap * 0.5
      const separationY = (dy / distance) * overlap * 0.5
      
      entity1.x += separationX
      entity1.y += separationY
      entity2.x -= separationX
      entity2.y -= separationY
    }
  }
  
  // 批量分离所有重叠的实体
  static separateAllOverlaps(entities) {
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        this.separateEntities(entities[i], entities[j])
      }
    }
  }
}