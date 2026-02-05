export class Projectile {
  constructor(x, y, targetX, targetY, damage, type = 'normal', owner = null) {
    this.id = `projectile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.x = x
    this.y = y
    this.targetX = targetX
    this.targetY = targetY
    this.damage = damage
    this.type = type
    this.owner = owner
    this.speed = 8
    this.radius = 5
    this.alive = true
    this.creationTime = Date.now()
    this.lifetime = 3000
    this.hitTargets = new Set()
  }
  
  update() {
    const dx = this.targetX - this.x
    const dy = this.targetY - this.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    
    if (distance < this.speed) {
      this.x = this.targetX
      this.y = this.targetY
      this.alive = false
    } else {
      this.x += (dx / distance) * this.speed
      this.y += (dy / distance) * this.speed
    }
    
    if (Date.now() - this.creationTime > this.lifetime) {
      this.alive = false
    }
  }
  
  checkCollision(monsters) {
    if (!this.alive || !monsters || monsters.length === 0) {
      return null
    }
    
    for (const monster of monsters) {
      if (monster.isDead()) continue
      if (this.hitTargets.has(monster.id)) continue
      
      const dx = monster.x - this.x
      const dy = monster.y - this.y
      const distance = Math.sqrt(dx * dx + dy * dy)
      
      const collisionRadius = this.radius + 15
      
      if (distance < collisionRadius) {
        return monster
      }
    }
    
    return null
  }
  
  isOutOfRange() {
    return !this.alive
  }
  
  onHit() {
    this.alive = false
  }
  
  setPosition(x, y) {
    this.x = x
    this.y = y
  }
}
