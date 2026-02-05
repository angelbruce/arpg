import { BOUNDARY_CONSTANTS } from './BoundarySystem.js'

// Movement system constants
export const MOVEMENT_CONSTANTS = {
  // Movement speeds (pixels per frame)
  PLAYER_SPEED: 3,
  MONSTER_SPEED: 1.5,
  
  // Input handling
  KEYS: {
    UP: ['ArrowUp', 'KeyW', 'Keyw'],
    DOWN: ['ArrowDown', 'KeyS', 'Keys'],
    LEFT: ['ArrowLeft', 'KeyA', 'Keya'],
    RIGHT: ['ArrowRight', 'KeyD', 'Keyd']
  }
}

export class MovementSystem {
  constructor() {
    this.keys = new Set()
    this.lastUpdateTime = Date.now()
  }
  
  // Handle keyboard input
  handleKeyDown(event) {
    const key = event.code
    MOVEMENT_CONSTANTS.KEYS.UP.forEach(k => {
      if (key === k) this.keys.add('up')
    })
    MOVEMENT_CONSTANTS.KEYS.DOWN.forEach(k => {
      if (key === k) this.keys.add('down')
    })
    MOVEMENT_CONSTANTS.KEYS.LEFT.forEach(k => {
      if (key === k) this.keys.add('left')
    })
    MOVEMENT_CONSTANTS.KEYS.RIGHT.forEach(k => {
      if (key === k) this.keys.add('right')
    })
  }
  
  handleKeyUp(event) {
    const key = event.code
    MOVEMENT_CONSTANTS.KEYS.UP.forEach(k => {
      if (key === k) this.keys.delete('up')
    })
    MOVEMENT_CONSTANTS.KEYS.DOWN.forEach(k => {
      if (key === k) this.keys.delete('down')
    })
    MOVEMENT_CONSTANTS.KEYS.LEFT.forEach(k => {
      if (key === k) this.keys.delete('left')
    })
    MOVEMENT_CONSTANTS.KEYS.RIGHT.forEach(k => {
      if (key === k) this.keys.delete('right')
    })
  }
  
  // Calculate movement vector based on input
  calculateMovement(speed) {
    const deltaTime = Math.min((Date.now() - this.lastUpdateTime) / 16.67, 2) // Cap deltaTime
    this.lastUpdateTime = Date.now()
    
    let dx = 0
    let dy = 0
    
    if (this.keys.has('up')) dy -= speed * deltaTime
    if (this.keys.has('down')) dy += speed * deltaTime
    if (this.keys.has('left')) dx -= speed * deltaTime
    if (this.keys.has('right')) dx += speed * deltaTime
    
    return { x: dx, y: dy }
  }
  
  // Update entity position with boundary constraints
  updateEntityPosition(entity, speed = null) {
    const entitySpeed = speed || (entity.speed || MOVEMENT_CONSTANTS.PLAYER_SPEED)
    const movement = this.calculateMovement(entitySpeed)
    
    // Update position
    entity.position.x += movement.x
    entity.position.y += movement.y
    entity.velocity.x = movement.x
    entity.velocity.y = movement.y
    
    // Apply boundary constraints
    const { position, velocity } = this.constrainToBoundary(
      entity.position, 
      entity.width || BOUNDARY_CONSTANTS.PLAYER_WIDTH, 
      entity.height || BOUNDARY_CONSTANTS.PLAYER_HEIGHT,
      entity.velocity
    )
    
    entity.position = position
    entity.velocity = velocity
  }
  
  // Simple boundary constraint (for now, use basic implementation)
  constrainToBoundary(position, width, height, velocity) {
    const { SCREEN_WIDTH, SCREEN_HEIGHT, BOUNDARY_MARGIN } = BOUNDARY_CONSTANTS
    const constrainedPos = { ...position }
    const constrainedVel = { ...velocity }
    
    // X axis constraints
    if (constrainedPos.x < BOUNDARY_MARGIN) {
      constrainedPos.x = BOUNDARY_MARGIN
      constrainedVel.x = 0
    } else if (constrainedPos.x > SCREEN_WIDTH - width - BOUNDARY_MARGIN) {
      constrainedPos.x = SCREEN_WIDTH - width - BOUNDARY_MARGIN
      constrainedVel.x = 0
    }
    
    // Y axis constraints
    if (constrainedPos.y < BOUNDARY_MARGIN) {
      constrainedPos.y = BOUNDARY_MARGIN
      constrainedVel.y = 0
    } else if (constrainedPos.y > SCREEN_HEIGHT - height - BOUNDARY_MARGIN) {
      constrainedPos.y = SCREEN_HEIGHT - height - BOUNDARY_MARGIN
      constrainedVel.y = 0
    }
    
    return { position: constrainedPos, velocity: constrainedVel }
  }
  
  // Stop all movement
  stopMovement() {
    this.keys.clear()
  }
}