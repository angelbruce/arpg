import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { createPinia } from 'pinia'

import App from './App.vue'
import CharacterSelection from './views/CharacterSelection.vue'
import GameView from './views/GameView.vue'

const routes = [
  { path: '/', redirect: '/character-selection' },
  { path: '/character-selection', component: CharacterSelection },
  { path: '/game', component: GameView }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

const pinia = createPinia()

const app = createApp(App)
app.use(router)
app.use(pinia)
app.mount('#app')