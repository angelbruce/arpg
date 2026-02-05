export class SoundSystem {
  constructor() {
    this.sounds = new Map()
    this.backgroundMusic = null
    this.isMuted = false
    this.masterVolume = 0.9
    this.sfxVolume = 0.7
    this.musicVolume = 0.5
  }

  // 初始化音效系统
  initialize() {
    this.createSounds()
    this.setupBackgroundMusic()
  }

  // 创建音效
  createSounds() {
    // 使用 Web Audio API 创建音效
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()

    // 环境音效 - 持续播放的背景声音
    this.createAmbientSounds(audioContext)

    // 攻击音效
    this.sounds.set('attack', this.createTone(audioContext, 180, 0.12, 'square'))
    // 刀剑音效（用于近战技能）
    this.sounds.set('sword', this.createTone(audioContext, 220, 0.18, 'sawtooth'))
    
    // 技能音效
    this.sounds.set('fireball', this.createTone(audioContext, 350, 0.25, 'sawtooth'))
    this.sounds.set('iceball', this.createTone(audioContext, 280, 0.22, 'sine'))
    this.sounds.set('lightning', this.createNoise(audioContext, 0.25))
    
    // 受伤音效
    this.sounds.set('hit', this.createTone(audioContext, 130, 0.18, 'triangle'))
    
    // 死亡音效
    this.sounds.set('death', this.createTone(audioContext, 90, 0.6, 'sawtooth'))
    
    // 拾取物品音效
    this.sounds.set('pickup', this.createTone(audioContext, 750, 0.12, 'sine'))
    
    // 升级音效
    this.sounds.set('levelup', this.createChord(audioContext, [380, 480, 580], 0.6))
    
    // UI音效
    this.sounds.set('click', this.createTone(audioContext, 550, 0.06, 'square'))
    this.sounds.set('hover', this.createTone(audioContext, 650, 0.04, 'sine'))

    // 障碍物互动音效
    this.sounds.set('obstacle_collision', this.createTone(audioContext, 150, 0.15, 'sine'))
  }

  // 创建环境音效
  createAmbientSounds(audioContext) {
    // 风声 - 持续的环境音效
    this.windSound = this.createAmbientNoise(audioContext, 'wind', 0.15, 0.05, 0.2)
    
    // 远处雷声 - 偶尔响起的低频轰鸣
    this.thunderSound = this.createThunderSound(audioContext)
    
    // 环境音效定时器
    this.ambientTimers = []
    
    // 启动环境音效
    this.startAmbientSounds()
  }

  // 创建环境噪音
  createAmbientNoise(audioContext, name, baseFreq, variation, duration) {
    return {
      source: null,
      gainNode: null,
      isPlaying: false,
      
      play: (volume = 1.0) => {
        if (this.isMuted) return
        
        // 如果已经在播放，停止之前的
        if (this[name + 'Sound'].source) {
          this[name + 'Sound'].source.stop()
        }
        
        const bufferSize = audioContext.sampleRate * duration
        const buffer = audioContext.createBuffer(2, bufferSize, audioContext.sampleRate)
        
        // 生成立体声噪音
        const leftChannel = buffer.getChannelData(0)
        const rightChannel = buffer.getChannelData(1)
        
        for (let i = 0; i < bufferSize; i++) {
          // 创建低频噪音，模拟风声
          const noise = (Math.random() * 2 - 1) * 0.3
          const freqMod = Math.sin(i / (bufferSize / 10)) // 低频调制
          leftChannel[i] = noise * freqMod
          rightChannel[i] = noise * freqMod * 0.7 // 右声道稍微弱一些
        }
        
        const source = audioContext.createBufferSource()
        const gainNode = audioContext.createGain()
        
        source.buffer = buffer
        source.loop = true
        source.connect(gainNode)
        gainNode.connect(audioContext.destination)
        
        gainNode.gain.value = volume * this.masterVolume * this.sfxVolume * 0.3
        
        source.start()
        
        this[name + 'Sound'].source = source
        this[name + 'Sound'].gainNode = gainNode
        this[name + 'Sound'].isPlaying = true
      },
      
      stop: () => {
        if (this[name + 'Sound'].source) {
          this[name + 'Sound'].source.stop()
          this[name + 'Sound'].source = null
          this[name + 'Sound'].gainNode = null
          this[name + 'Sound'].isPlaying = false
        }
      }
    }
  }

  // 创建雷声效果
  createThunderSound(audioContext) {
    return {
      play: (volume = 1.0) => {
        if (this.isMuted) return
        
        // 随机延迟，模拟远处雷声
        const delay = Math.random() * 8000 + 2000 // 2-10秒随机延迟
        
        setTimeout(() => {
          if (this.isMuted) return
          
          const duration = 1.5 + Math.random() * 1.5 // 1.5-3秒随机长度
          const buffer = audioContext.createBuffer(1, audioContext.sampleRate * duration, audioContext.sampleRate)
          const data = buffer.getChannelData(0)
          
          // 生成雷声波形
          for (let i = 0; i < buffer.length; i++) {
            // 随机噪音包，模拟雷声
            const envelope = Math.exp(-i / (buffer.length * 0.6)) // 指数衰减
            const lowFreq = Math.sin(i / (audioContext.sampleRate / 0.5)) // 低频成分
            const midFreq = Math.sin(i / (audioContext.sampleRate / 2)) * 0.7 // 中频成分
            const highFreq = (Math.random() * 2 - 1) * 0.3 // 高频噪音
            
            data[i] = (lowFreq + midFreq + highFreq) * envelope
          }
          
          const source = audioContext.createBufferSource()
          const gain = audioContext.createGain()
          
          source.buffer = buffer
          source.connect(gain)
          gain.connect(audioContext.destination)
          
          gain.gain.setValueAtTime(0, audioContext.currentTime)
          gain.gain.linearRampToValueAtTime(
            volume * this.masterVolume * this.sfxVolume * 0.6, 
            audioContext.currentTime + 0.1
          )
          gain.gain.exponentialRampToValueAtTime(
            0.01, 
            audioContext.currentTime + duration
          )
          
          source.start(audioContext.currentTime)
        }, delay)
      }
    }
  }

  // 启动环境音效
  startAmbientSounds() {
    // 播放风声
    if (this.windSound) {
      this.windSound.play(0.4)
    }
    
    // 定期播放雷声
    const thunderInterval = setInterval(() => {
      if (!this.isMuted && this.windSound?.isPlaying) {
        this.thunderSound.play(0.5)
      }
    }, 10000) // 每10秒左右播放一次
    
    this.ambientTimers.push(thunderInterval)
  }

  // 创建单音调音效
  createTone(audioContext, frequency, duration, type = 'sine') {
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    oscillator.frequency.value = frequency
    oscillator.type = type
    
    return {
      play: (volume = 1.0) => {
        if (this.isMuted) return
        
        const osc = audioContext.createOscillator()
        const gain = audioContext.createGain()
        
        osc.connect(gain)
        gain.connect(audioContext.destination)
        
        osc.frequency.value = frequency
        osc.type = type
        
        gain.gain.setValueAtTime(0, audioContext.currentTime)
        gain.gain.linearRampToValueAtTime(
          volume * this.masterVolume * this.sfxVolume, 
          audioContext.currentTime + 0.01
        )
        gain.gain.exponentialRampToValueAtTime(
          0.01, 
          audioContext.currentTime + duration
        )
        
        osc.start(audioContext.currentTime)
        osc.stop(audioContext.currentTime + duration)
      }
    }
  }

  // 创建噪音效果（用于雷电等）
  createNoise(audioContext, duration) {
    return {
      play: (volume = 1.0) => {
        if (this.isMuted) return
        
        const bufferSize = audioContext.sampleRate * duration
        const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate)
        const data = buffer.getChannelData(0)
        
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1
        }
        
        const source = audioContext.createBufferSource()
        const gain = audioContext.createGain()
        
        source.buffer = buffer
        source.connect(gain)
        gain.connect(audioContext.destination)
        
        gain.gain.setValueAtTime(0, audioContext.currentTime)
        gain.gain.linearRampToValueAtTime(
          volume * this.masterVolume * this.sfxVolume, 
          audioContext.currentTime + 0.01
        )
        gain.gain.exponentialRampToValueAtTime(
          0.01, 
          audioContext.currentTime + duration
        )
        
        source.start(audioContext.currentTime)
      }
    }
  }

  // 创建和弦音效
  createChord(audioContext, frequencies, duration) {
    return {
      play: (volume = 1.0) => {
        if (this.isMuted) return
        
        frequencies.forEach((frequency, index) => {
          setTimeout(() => {
            this.createTone(audioContext, frequency, duration, 'sine').play(volume)
          }, index * 100)
        })
      }
    }
  }

  // 设置背景音乐
  setupBackgroundMusic() {
    // 创建简单的背景音乐循环
    this.createBackgroundMusic()
  }

  // 创建背景音乐
  createBackgroundMusic() {
    // 这里可以实现一个简单的音乐生成器
    // 或者使用音频文件
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    
    this.backgroundMusic = {
      isPlaying: false,
      audioContext: audioContext,
      
      play: () => {
        if (this.isMuted || this.backgroundMusic.isPlaying) return
        
        this.backgroundMusic.isPlaying = true
        
        // 创建暗黑风格的旋律循环
        const melody = [200, 220, 250, 220, 200, 180, 200, 250]
        let noteIndex = 0
        
        const playNote = () => {
          if (!this.backgroundMusic.isPlaying || this.isMuted) return
          
          const frequency = melody[noteIndex]
          const duration = 0.8
          
          const osc = audioContext.createOscillator()
          const gain = audioContext.createGain()
          
          osc.connect(gain)
          gain.connect(audioContext.destination)
          
          osc.frequency.value = frequency
          osc.type = 'triangle'
          
          gain.gain.setValueAtTime(0, audioContext.currentTime)
          gain.gain.linearRampToValueAtTime(
            this.masterVolume * this.musicVolume * 0.25, 
            audioContext.currentTime + 0.1
          )
          gain.gain.linearRampToValueAtTime(
            0.01, 
            audioContext.currentTime + duration
          )
          
          osc.start(audioContext.currentTime)
          osc.stop(audioContext.currentTime + duration)
          
          noteIndex = (noteIndex + 1) % melody.length
          
          if (this.backgroundMusic.isPlaying) {
            setTimeout(playNote, 900)
          }
        }
        
        playNote()
      },
      
      stop: () => {
        this.backgroundMusic.isPlaying = false
      }
    }
  }

  // 播放音效
  playSound(soundName, volume = 1.0) {
    const sound = this.sounds.get(soundName)
    if (sound) {
      sound.play(volume)
    }
  }

  // 播放背景音乐
  playBackgroundMusic() {
    if (this.backgroundMusic) {
      this.backgroundMusic.play()
    }
  }

  // 停止背景音乐
  stopBackgroundMusic() {
    if (this.backgroundMusic) {
      this.backgroundMusic.stop()
    }
  }

  // 设置静音
  setMuted(muted) {
    this.isMuted = muted
    if (muted) {
      this.stopBackgroundMusic()
    } else {
      this.playBackgroundMusic()
    }
  }

  // 设置主音量
  setMasterVolume(volume) {
    this.masterVolume = Math.max(0, Math.min(1, volume))
  }

  // 设置音效音量
  setSfxVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, volume))
  }

  // 设置音乐音量
  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume))
  }

  // 清理资源
  cleanup() {
    this.stopBackgroundMusic()
    
    // 停止环境音效
    if (this.windSound) {
      this.windSound.stop()
    }
    
    // 清除环境音效定时器
    if (this.ambientTimers) {
      this.ambientTimers.forEach(timer => {
        if (timer) {
          clearInterval(timer)
        }
      })
      this.ambientTimers = []
    }
    
    this.sounds.clear()
  }
}