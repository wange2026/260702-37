import { ref, computed } from 'vue'

export type StoneShape = 'oval' | 'round' | 'irregular' | 'heart' | 'rectangle'

export interface Stone {
  id: string
  name: string
  shape: StoneShape
  width: number
  height: number
  baseColor: string
  textureSeed: number
}

const generateId = (): string => Math.random().toString(36).slice(2, 11)

const presetStones: Stone[] = [
  {
    id: 'stone-1',
    name: '鹅卵石',
    shape: 'oval',
    width: 480,
    height: 360,
    baseColor: '#C4A484',
    textureSeed: 1001,
  },
  {
    id: 'stone-2',
    name: '圆石',
    shape: 'round',
    width: 400,
    height: 400,
    baseColor: '#A9A9A9',
    textureSeed: 2002,
  },
  {
    id: 'stone-3',
    name: '奇石',
    shape: 'irregular',
    width: 500,
    height: 380,
    baseColor: '#8B7355',
    textureSeed: 3003,
  },
  {
    id: 'stone-4',
    name: '心形石',
    shape: 'heart',
    width: 420,
    height: 400,
    baseColor: '#DEB887',
    textureSeed: 4004,
  },
  {
    id: 'stone-5',
    name: '方石',
    shape: 'rectangle',
    width: 460,
    height: 340,
    baseColor: '#B8A082',
    textureSeed: 5005,
  },
  {
    id: 'stone-6',
    name: '墨玉',
    shape: 'oval',
    width: 450,
    height: 340,
    baseColor: '#4A4A4A',
    textureSeed: 6006,
  },
]

const stoneNames = [
  '雨花石', '汉白玉', '青田石', '寿山石', '鸡血石',
  '和田玉', '翡翠石', '琥珀石', '玛瑙石', '水晶石',
]

const baseColors = [
  '#C4A484', '#A9A9A9', '#8B7355', '#DEB887', '#B8A082',
  '#4A4A4A', '#D2B48C', '#BC8F8F', '#9E9E9E', '#CD853F',
]

const shapes: StoneShape[] = ['oval', 'round', 'irregular', 'heart', 'rectangle']

const randomInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min

const randomPick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]

export function useStone() {
  const stones = ref<Stone[]>([...presetStones])
  const selectedStoneId = ref<string>(presetStones[0].id)

  const selectedStone = computed<Stone | undefined>(() =>
    stones.value.find((s) => s.id === selectedStoneId.value)
  )

  const selectStone = (id: string) => {
    if (stones.value.some((s) => s.id === id)) {
      selectedStoneId.value = id
    }
  }

  const switchToNext = () => {
    const currentIndex = stones.value.findIndex((s) => s.id === selectedStoneId.value)
    const nextIndex = (currentIndex + 1) % stones.value.length
    selectedStoneId.value = stones.value[nextIndex].id
  }

  const switchToPrev = () => {
    const currentIndex = stones.value.findIndex((s) => s.id === selectedStoneId.value)
    const prevIndex = (currentIndex - 1 + stones.value.length) % stones.value.length
    selectedStoneId.value = stones.value[prevIndex].id
  }

  const generateRandomStone = (): Stone => {
    const shape = randomPick(shapes)
    let width: number
    let height: number

    switch (shape) {
      case 'round':
        width = height = randomInt(350, 450)
        break
      case 'heart':
        width = randomInt(380, 440)
        height = randomInt(360, 420)
        break
      case 'rectangle':
        width = randomInt(420, 500)
        height = randomInt(300, 380)
        break
      case 'irregular':
        width = randomInt(420, 520)
        height = randomInt(320, 400)
        break
      case 'oval':
      default:
        width = randomInt(420, 500)
        height = randomInt(320, 380)
        break
    }

    return {
      id: generateId(),
      name: randomPick(stoneNames),
      shape,
      width,
      height,
      baseColor: randomPick(baseColors),
      textureSeed: randomInt(1000, 9999),
    }
  }

  const addRandomStone = () => {
    const newStone = generateRandomStone()
    stones.value.push(newStone)
    selectedStoneId.value = newStone.id
    return newStone
  }

  const addCustomStone = (stone: Omit<Stone, 'id'>) => {
    const newStone: Stone = {
      ...stone,
      id: generateId(),
    }
    stones.value.push(newStone)
    selectedStoneId.value = newStone.id
    return newStone
  }

  return {
    stones,
    selectedStone,
    selectedStoneId,
    selectStone,
    switchToNext,
    switchToPrev,
    generateRandomStone,
    addRandomStone,
    addCustomStone,
  }
}
