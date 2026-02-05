# RPG Game Development Guide

This repository contains specifications for a dark-style RPG game built with Vue.js using vue-cli setup mode.

## Project Overview

This is a Diablo-style RPG game with the following key features:
- 8 character classes: Warrior, Mage, Rogue, Shaman, Druid, Necromancer, Knight, Priest
- Complex combat system with melee, ranged, and spell abilities
- Item system with 4 rarity tiers (Normal, Magic, Rare, Legendary)
- Skill system with skill stones that can be inserted into equipment
- 50+ monster types across 100 scenes
- Complete UI with skill bar, equipment, and inventory systems

## Build Commands

Since this is currently a specification-only project, the actual Vue.js project hasn't been implemented yet. When the project is set up, common commands will likely include:

```bash
# Development
npm run serve          # Start development server
npm run build          # Build for production
npm run lint           # Run ESLint
npm run test           # Run unit tests
npm run test:e2e       # Run end-to-end tests

# Single test execution
npm run test:unit -- --testNamePattern="specific test"
npm run test:e2e -- --spec="specific test file"
```

## Technology Stack

- **Framework**: Vue.js 3 with Composition API (setup mode)
- **Build Tool**: Vue CLI
- **Language**: JavaScript/TypeScript (to be determined)
- **Testing**: Vue Test Utils + Jest (likely)
- **Styling**: CSS/SCSS (likely)

## Code Style Guidelines

### Project Structure (Recommended)
```
src/
├── components/           # Reusable Vue components
├── views/               # Page-level components
├── game/                # Game-specific logic
│   ├── entities/        # Characters, monsters, items
│   ├── systems/         # Combat, inventory, skills
│   ├── ui/             # Game UI components
│   └── utils/          # Game utilities
├── assets/             # Images, sounds, fonts
├── stores/             # State management (Pinia/Vuex)
└── router/             # Vue Router configuration
```

### Vue Component Guidelines
- Use Composition API with `<script setup>` syntax
- Prefer TypeScript interfaces for game entities
- Use proper TypeScript types for all game mechanics
- Keep components small and focused on single responsibilities
- Use props and emits for parent-child communication

### Naming Conventions
- **Components**: PascalCase (e.g., `CharacterCard.vue`)
- **Files**: kebab-case (e.g., `combat-system.js`)
- **Variables**: camelCase (e.g., `currentHealth`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_SKILL_LEVEL`)
- **Game entities**: PascalCase classes (e.g., `class Warrior`)

### Game Architecture Patterns
- **Entity-Component-System**: Consider ECS pattern for game entities
- **State Management**: Use Pinia for global game state
- **Event System**: Implement event bus for game events
- **Data Structures**: Use Maps and Sets for efficient lookup

### Import Organization
```javascript
// Vue imports first
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

// Third-party libraries
import lodash from 'lodash'

// Internal imports (game-specific)
import { Character } from '@/game/entities/Character'
import { CombatSystem } from '@/game/systems/CombatSystem'
```

### Error Handling
- Use try-catch blocks for game logic that can fail
- Implement proper error boundaries in Vue components
- Log errors appropriately for debugging
- Provide user-friendly error messages

### Performance Considerations
- Use `v-if` vs `v-show` appropriately for game UI
- Implement object pooling for frequently created/destroyed game entities
- Use requestAnimationFrame for smooth animations
- Optimize rendering with proper key usage in v-for

### Testing Guidelines
- Unit test game logic separately from Vue components
- Mock external dependencies in tests
- Test game mechanics with various edge cases
- Use snapshot testing for UI components

## Game-Specific Considerations

### State Management
- Player character state should be persistent
- Game world state should be reactive
- Inventory and equipment need proper state synchronization
- Combat state should update in real-time

### Data Modeling
- Use TypeScript interfaces for all game entities
- Implement proper validation for game data
- Consider JSON schema for item/monster definitions
- Use enums for game constants

### UI/UX Patterns
- Implement proper game loop handling
- Use CSS transforms for smooth animations
- Handle keyboard input for skill shortcuts
- Implement proper collision detection for UI elements

## Development Workflow

1. **Feature Development**: Create feature branches from main
2. **Code Review**: Ensure adherence to game specifications
3. **Testing**: Test game mechanics thoroughly
4. **Integration**: Verify components work together
5. **Performance**: Profile and optimize game performance

## Notes

- The current repository contains only game specifications
- Actual implementation should follow Vue.js best practices
- Game mechanics must match the specifications in rpg.txt
- Consider mobile responsiveness for the game UI
- Implement proper save/load functionality for game state