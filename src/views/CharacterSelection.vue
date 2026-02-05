<template>
  <div class="character-selection">
    <div class="selection-header">
      <h1>选择角色</h1>
      <p>选择你的英雄职业开始冒险</p>
    </div>
    
    <div class="character-grid">
      <div 
        v-for="(characterClass, index) in characterClasses" 
        :key="index"
        class="character-card"
        :class="{ 'selected': selectedClass === characterClass }"
        @click="selectCharacter(characterClass)"
        @mouseenter="showCharacterInfo(characterClass)"
        @mouseleave="hideCharacterInfo"
      >
        <div class="character-icon">
          <div class="class-icon">{{ getClassIcon(characterClass) }}</div>
        </div>
        <div class="character-name">{{ characterClass }}</div>
        <div class="character-description">{{ getClassDescription(characterClass) }}</div>
        
        <div v-if="selectedClass === characterClass" class="selection-indicator">
          <div class="checkmark">✓</div>
        </div>
      </div>
    </div>
    
    <!-- 角色详情面板 -->
    <div v-if="hoveredClass" class="character-details">
      <div class="details-header">{{ hoveredClass }}</div>
      <div class="details-content">
        <div class="class-stats">
          <div class="stat-row">
            <span class="stat-label">力量:</span>
            <div class="stat-bar">
              <div class="stat-fill" :style="{ width: getClassStat(hoveredClass, 'strength') + '%' }"></div>
            </div>
            <span class="stat-value">{{ getClassStat(hoveredClass, 'strength') }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">智慧:</span>
            <div class="stat-bar">
              <div class="stat-fill" :style="{ width: getClassStat(hoveredClass, 'intelligence') + '%' }"></div>
            </div>
            <span class="stat-value">{{ getClassStat(hoveredClass, 'intelligence') }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">敏捷:</span>
            <div class="stat-bar">
              <div class="stat-fill" :style="{ width: getClassStat(hoveredClass, 'agility') + '%' }"></div>
            </div>
            <span class="stat-value">{{ getClassStat(hoveredClass, 'agility') }}</span>
          </div>
        </div>
        
        <div class="class-skills">
          <div class="skills-title">初始技能:</div>
          <div class="skill-list">
            <div v-for="skill in getClassSkills(hoveredClass)" :key="skill" class="skill-item">
              {{ skill }}
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="selection-actions">
      <button 
        @click="startGame" 
        class="start-button"
        :disabled="!selectedClass"
        :class="{ 'disabled': !selectedClass }"
      >
        开始冒险
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/game'
import { CharacterClass } from '@/types/character'

const router = useRouter()
const gameStore = useGameStore()

const selectedClass = ref(null)
const hoveredClass = ref(null)

const characterClasses = Object.values(CharacterClass)

const selectCharacter = (characterClass) => {
  selectedClass.value = characterClass
}

const showCharacterInfo = (characterClass) => {
  hoveredClass.value = characterClass
}

const hideCharacterInfo = () => {
  hoveredClass.value = null
}

const getClassIcon = (characterClass) => {
  const icons = {
    [CharacterClass.WARRIOR]: '⚔️',
    [CharacterClass.MAGE]: '🧙',
    [CharacterClass.ROGUE]: '🗡️',
    [CharacterClass.SHAMAN]: '🔮',
    [CharacterClass.DRUID]: '🌿',
    [CharacterClass.NECROMANCER]: '💀',
    [CharacterClass.KNIGHT]: '🛡️',
    [CharacterClass.PRIEST]: '✨'
  }
  return icons[characterClass] || '👤'
}

const getClassDescription = (characterClass) => {
  const descriptions = {
    [CharacterClass.WARRIOR]: '近战物理伤害专家，高血量高护甲',
    [CharacterClass.MAGE]: '强大的魔法攻击者，控制与毁灭并重',
    [CharacterClass.ROGUE]: '敏捷的暗影刺客，高暴击高闪避',
    [CharacterClass.SHAMAN]: '元素力量的掌控者，召唤与治疗',
    [CharacterClass.DRUID]: '自然之友，变形与治疗能力',
    [CharacterClass.NECROMANCER]: '死亡大师，召唤亡灵大军',
    [CharacterClass.KNIGHT]: '圣光战士，防御与辅助兼备',
    [CharacterClass.PRIEST]: '神圣治疗者，团队核心支持'
  }
  return descriptions[characterClass] || '神秘的职业'
}

const getClassStat = (characterClass, stat) => {
  const stats = {
    [CharacterClass.WARRIOR]: { strength: 90, intelligence: 30, agility: 60 },
    [CharacterClass.MAGE]: { strength: 20, intelligence: 95, agility: 50 },
    [CharacterClass.ROGUE]: { strength: 50, intelligence: 40, agility: 95 },
    [CharacterClass.SHAMAN]: { strength: 60, intelligence: 70, agility: 55 },
    [CharacterClass.DRUID]: { strength: 55, intelligence: 75, agility: 60 },
    [CharacterClass.NECROMANCER]: { strength: 25, intelligence: 85, agility: 45 },
    [CharacterClass.KNIGHT]: { strength: 75, intelligence: 50, agility: 40 },
    [CharacterClass.PRIEST]: { strength: 30, intelligence: 80, agility: 50 }
  }
  return stats[characterClass]?.[stat] || 50
}

const getClassSkills = (characterClass) => {
  const skills = {
    [CharacterClass.WARRIOR]: ['重击', '狂击', '护盾格挡'],
    [CharacterClass.MAGE]: ['火球术', '冰球术', '魔法护盾'],
    [CharacterClass.ROGUE]: ['背刺', '毒刃', '隐身'],
    [CharacterClass.SHAMAN]: ['闪电链', '土元素', '治疗波'],
    [CharacterClass.DRUID]: ['缠绕根须', '月火术', '熊形态'],
    [CharacterClass.NECROMANCER]: ['骷髅召唤', '死亡缠绕', '灵魂汲取'],
    [CharacterClass.KNIGHT]: ['圣光斩', '神圣护盾', '祝福'],
    [CharacterClass.PRIEST]: ['治疗术', '神圣之光', '群体治疗']
  }
  return skills[characterClass] || ['基础攻击']
}

const startGame = () => {
  if (selectedClass.value) {
    // 初始化游戏世界（如果还没有初始化）
    if (!gameStore.isInitialized) {
      gameStore.initializeGameWorld()
    }
    
    gameStore.initializePlayer(selectedClass.value, '勇者')
    gameStore.startGame()
    router.push('/game')
  }
}
</script>

<style scoped>
.character-selection {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #1a1a2e, #0f0f1e);
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px;
  overflow: auto;
}

.selection-header {
  text-align: center;
  margin-bottom: 40px;
}

.selection-header h1 {
  font-size: 48px;
  margin-bottom: 10px;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
  background: linear-gradient(45deg, #ffcc00, #ff9900);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.selection-header p {
  font-size: 18px;
  color: #ccc;
}

.character-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 30px;
  margin-bottom: 40px;
  max-width: 1200px;
}

.character-card {
  background: rgba(255, 255, 255, 0.1);
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 15px;
  padding: 30px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  backdrop-filter: blur(10px);
}

.character-card:hover {
  transform: translateY(-5px);
  border-color: rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.15);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}

.character-card.selected {
  border-color: #ffcc00;
  background: rgba(255, 204, 0, 0.2);
  box-shadow: 0 0 20px rgba(255, 204, 0, 0.4);
}

.character-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.class-icon {
  font-size: 40px;
}

.character-name {
  font-size: 20px;
  font-weight: bold;
  text-align: center;
  margin-bottom: 10px;
  color: #fff;
}

.character-description {
  font-size: 14px;
  text-align: center;
  color: #ccc;
  line-height: 1.4;
}

.selection-indicator {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  background: #ffcc00;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #fff;
}

.checkmark {
  font-size: 18px;
  font-weight: bold;
  color: #000;
}

.character-details {
  position: fixed;
  left: 50px;
  top: 50%;
  transform: translateY(-50%);
  width: 300px;
  background: rgba(0, 0, 0, 0.9);
  border: 2px solid #555;
  border-radius: 10px;
  padding: 20px;
  z-index: 1000;
  backdrop-filter: blur(10px);
}

.details-header {
  font-size: 20px;
  font-weight: bold;
  color: #ffcc00;
  margin-bottom: 15px;
  text-align: center;
}

.details-content {
  color: #fff;
}

.class-stats {
  margin-bottom: 20px;
}

.stat-row {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.stat-label {
  width: 50px;
  font-size: 14px;
  color: #ccc;
}

.stat-bar {
  flex: 1;
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  margin: 0 10px;
  overflow: hidden;
}

.stat-fill {
  height: 100%;
  background: linear-gradient(90deg, #ffcc00, #ff9900);
  transition: width 0.3s ease;
}

.stat-value {
  width: 30px;
  text-align: right;
  font-size: 12px;
  color: #ffcc00;
}

.class-skills {
  border-top: 1px solid #555;
  padding-top: 15px;
}

.skills-title {
  font-size: 14px;
  color: #ffcc00;
  margin-bottom: 10px;
}

.skill-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.skill-item {
  background: rgba(255, 255, 255, 0.1);
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  color: #ccc;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.selection-actions {
  margin-top: 40px;
}

.start-button {
  padding: 15px 40px;
  font-size: 18px;
  font-weight: bold;
  background: linear-gradient(45deg, #ffcc00, #ff9900);
  color: #000;
  border: none;
  border-radius: 30px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(255, 204, 0, 0.3);
}

.start-button:hover:not(.disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 204, 0, 0.4);
}

.start-button.disabled {
  background: rgba(100, 100, 100, 0.5);
  color: #666;
  cursor: not-allowed;
  box-shadow: none;
}

@media (max-width: 1024px) {
  .character-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .character-details {
    left: 20px;
    width: 250px;
  }
}

@media (max-width: 768px) {
  .character-grid {
    grid-template-columns: 1fr;
  }
  
  .character-details {
    display: none;
  }
  
  .selection-header h1 {
    font-size: 36px;
  }
}
</style>