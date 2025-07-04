// 专业级音效系统
class SoundManager {
  private audioContext: AudioContext | null = null;
  private sounds: Map<string, AudioBuffer> = new Map();
  private isEnabled = true;

  constructor() {
    this.initAudioContext();
  }

  private async initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (error) {
      console.warn('音频上下文初始化失败:', error);
    }
  }

  // 生成程序化音效
  private generateTone(frequency: number, duration: number, type: OscillatorType = 'sine'): AudioBuffer | null {
    if (!this.audioContext) return null;

    const sampleRate = this.audioContext.sampleRate;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      let sample = 0;

      switch (type) {
        case 'sine':
          sample = Math.sin(2 * Math.PI * frequency * t);
          break;
        case 'square':
          sample = Math.sin(2 * Math.PI * frequency * t) > 0 ? 1 : -1;
          break;
        case 'sawtooth':
          sample = 2 * (t * frequency - Math.floor(t * frequency + 0.5));
          break;
        case 'triangle':
          sample = 2 * Math.abs(2 * (t * frequency - Math.floor(t * frequency + 0.5))) - 1;
          break;
      }

      // 应用包络（淡入淡出）
      const envelope = Math.exp(-t * 3); // 指数衰减
      data[i] = sample * envelope * 0.1; // 降低音量
    }

    return buffer;
  }

  // 生成复合音效
  private generateComplexSound(config: {
    frequencies: number[];
    duration: number;
    envelope?: 'linear' | 'exponential' | 'bell';
    effects?: ('reverb' | 'echo' | 'distortion')[];
  }): AudioBuffer | null {
    if (!this.audioContext) return null;

    const sampleRate = this.audioContext.sampleRate;
    const length = sampleRate * config.duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      let sample = 0;

      // 混合多个频率
      config.frequencies.forEach(freq => {
        sample += Math.sin(2 * Math.PI * freq * t) / config.frequencies.length;
      });

      // 应用包络
      let envelope = 1;
      const progress = t / config.duration;
      
      switch (config.envelope) {
        case 'linear':
          envelope = 1 - progress;
          break;
        case 'exponential':
          envelope = Math.exp(-progress * 4);
          break;
        case 'bell':
          envelope = Math.exp(-Math.pow(progress - 0.5, 2) * 8);
          break;
      }

      data[i] = sample * envelope * 0.15;
    }

    return buffer;
  }

  private async playBuffer(buffer: AudioBuffer) {
    if (!this.audioContext || !this.isEnabled) return;

    try {
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      const source = this.audioContext.createBufferSource();
      const gainNode = this.audioContext.createGain();
      
      source.buffer = buffer;
      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
      source.start();
    } catch (error) {
      console.warn('音效播放失败:', error);
    }
  }

  // 预生成所有音效
  public initSounds() {
    if (!this.audioContext) return;

    // 老虎机音效
    this.sounds.set('slot_spin', this.generateComplexSound({
      frequencies: [220, 330, 440],
      duration: 0.5,
      envelope: 'linear'
    })!);

    this.sounds.set('slot_win', this.generateComplexSound({
      frequencies: [523, 659, 784, 988],
      duration: 1.0,
      envelope: 'bell'
    })!);

    this.sounds.set('slot_big_win', this.generateComplexSound({
      frequencies: [523, 659, 784, 988, 1047],
      duration: 2.0,
      envelope: 'bell'
    })!);

    this.sounds.set('coin_drop', this.generateTone(800, 0.1, 'sine')!);

    // 捕鱼游戏音效
    this.sounds.set('fishing_cast', this.generateComplexSound({
      frequencies: [150, 200],
      duration: 0.3,
      envelope: 'exponential'
    })!);

    this.sounds.set('fishing_catch', this.generateComplexSound({
      frequencies: [400, 600, 800],
      duration: 0.8,
      envelope: 'bell'
    })!);

    this.sounds.set('bubble_pop', this.generateTone(600, 0.1, 'sine')!);

    // 通用音效
    this.sounds.set('button_click', this.generateTone(1000, 0.05, 'square')!);
    this.sounds.set('error', this.generateTone(200, 0.3, 'square')!);
    this.sounds.set('success', this.generateComplexSound({
      frequencies: [523, 659, 784],
      duration: 0.6,
      envelope: 'bell'
    })!);
  }

  public async play(soundName: string) {
    const buffer = this.sounds.get(soundName);
    if (buffer) {
      await this.playBuffer(buffer);
    }
  }

  public enable() {
    this.isEnabled = true;
  }

  public disable() {
    this.isEnabled = false;
  }

  public toggle() {
    this.isEnabled = !this.isEnabled;
    return this.isEnabled;
  }

  public isAudioEnabled() {
    return this.isEnabled;
  }

  // 创建连续音效（如转动声）
  public createContinuousSound(soundName: string, duration: number) {
    if (!this.audioContext || !this.isEnabled) return () => {};

    let source: AudioBufferSourceNode | null = null;
    
    const start = async () => {
      try {
        if (this.audioContext!.state === 'suspended') {
          await this.audioContext!.resume();
        }

        // 生成连续的机械声
        const buffer = this.generateComplexSound({
          frequencies: [100, 150, 200],
          duration: 0.1,
          envelope: 'linear'
        });

        if (buffer) {
          source = this.audioContext!.createBufferSource();
          const gainNode = this.audioContext!.createGain();
          
          source.buffer = buffer;
          source.loop = true;
          source.connect(gainNode);
          gainNode.connect(this.audioContext!.destination);
          
          gainNode.gain.setValueAtTime(0.1, this.audioContext!.currentTime);
          source.start();

          // 自动停止
          setTimeout(() => {
            if (source) {
              gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext!.currentTime + 0.1);
              setTimeout(() => source?.stop(), 100);
            }
          }, duration);
        }
      } catch (error) {
        console.warn('连续音效播放失败:', error);
      }
    };

    const stop = () => {
      if (source) {
        try {
          source.stop();
        } catch (error) {
          // 忽略已停止的音源错误
        }
        source = null;
      }
    };

    start();
    return stop;
  }
}

// 创建全局音效管理器实例
export const soundManager = new SoundManager();

// 游戏音效函数
export const playSound = {
  slotSpin: () => soundManager.play('slot_spin'),
  slotWin: () => soundManager.play('slot_win'),
  slotBigWin: () => soundManager.play('slot_big_win'),
  coinDrop: () => soundManager.play('coin_drop'),
  fishingCast: () => soundManager.play('fishing_cast'),
  fishingCatch: () => soundManager.play('fishing_catch'),
  bubblePop: () => soundManager.play('bubble_pop'),
  buttonClick: () => soundManager.play('button_click'),
  error: () => soundManager.play('error'),
  success: () => soundManager.play('success'),
  
  // 连续音效
  continuousSpinning: (duration: number) => soundManager.createContinuousSound('slot_spin', duration)
};

// 初始化音效
export const initSounds = () => {
  soundManager.initSounds();
};

// 音效控制
export const toggleSound = () => soundManager.toggle();
export const isSoundEnabled = () => soundManager.isAudioEnabled();