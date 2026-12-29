// Pure mobile touch detection, joystick math, and touch-friendly HUD prompt formatters.
// Keep this module free of CSS imports and mandatory DOM globals so Node tests can import it directly.

export type JoystickState = {
  forward: number
  side: number
  magnitude: number
  sprinting: boolean
  knobX: number
  knobY: number
  active: boolean
}

export const ZERO_STICK: Readonly<JoystickState> = Object.freeze({
  forward: 0,
  side: 0,
  magnitude: 0,
  sprinting: false,
  knobX: 0,
  knobY: 0,
  active: false,
})

export type TouchEnv = {
  coarsePointer?: boolean
  anyCoarsePointer?: boolean
  finePointer?: boolean
  maxTouchPoints?: number
  hasOntouchstart?: boolean
}

function readBrowserTouchEnv(): TouchEnv {
  const win = typeof window !== 'undefined' ? window : undefined
  const nav = typeof navigator !== 'undefined' ? navigator : undefined
  const mq = (query: string) => {
    try {
      return typeof win?.matchMedia === 'function' ? win.matchMedia(query).matches : undefined
    } catch {
      return undefined
    }
  }
  return {
    coarsePointer: mq('(pointer: coarse)'),
    anyCoarsePointer: mq('(any-pointer: coarse)'),
    finePointer: mq('(pointer: fine)'),
    maxTouchPoints: typeof nav?.maxTouchPoints === 'number' ? nav.maxTouchPoints : 0,
    hasOntouchstart: Boolean(win && 'ontouchstart' in win),
  }
}

export function detectTouchDevice(env?: TouchEnv): boolean {
  const e = env ?? readBrowserTouchEnv()
  const fine = e.finePointer === true
  if (e.coarsePointer === true) return true
  if (e.anyCoarsePointer === true && !fine) return true
  if (((e.maxTouchPoints ?? 0) > 0 || e.hasOntouchstart === true) && !fine) return true
  return false
}

export function isTouchUiActive(): boolean {
  return Boolean(typeof document !== 'undefined' && document.body?.classList?.contains('xmu-touch-active'))
}

export function computeJoystick(
  dx: number,
  dy: number,
  radius: number,
  deadzone = 0.14,
  sprintThreshold = 0.86,
): JoystickState {
  if (!(radius > 0) || !Number.isFinite(dx) || !Number.isFinite(dy)) return ZERO_STICK
  const r = Math.hypot(dx, dy)
  if (!(r > 0)) return ZERO_STICK
  const scale = r > radius ? radius / r : 1
  const knobX = dx * scale
  const knobY = dy * scale
  const norm = Math.min(1, r / radius)
  if (norm <= deadzone) {
    return {
      forward: 0,
      side: 0,
      magnitude: 0,
      sprinting: false,
      knobX,
      knobY,
      active: true,
    }
  }
  const mag = Math.min(1, (norm - deadzone) / (1 - deadzone))
  const ux = dx / r
  const uy = dy / r
  const rawForward = -uy * mag
  const rawSide = ux * mag
  return {
    forward: rawForward === 0 ? 0 : rawForward,
    side: rawSide === 0 ? 0 : rawSide,
    magnitude: mag,
    sprinting: mag >= sprintThreshold,
    knobX,
    knobY,
    active: true,
  }
}

export type XianganPromptState = {
  busRiding: boolean
  busDoorsOpen: boolean
  openBusCode?: string | null
  caseOnGround: boolean
  caseDistance: number
  ride: boolean
  exchangeCommitted: boolean
  exchanging: boolean
  status: number
  nearBike: boolean
  bikeDistance: number
  bikeBlocker?: string | null
  volunteerName?: string | null
  atDesk: boolean
  waitingForLuggage: boolean
  hasHelper: boolean
  z: number
  canChat: boolean
}

export function formatXianganMobilePrompt(state: XianganPromptState): string {
  let prompt = '左摇杆移动 · 右侧滑屏转视角'
  if (state.busRiding) {
    prompt = state.busDoorsOpen
      ? '已到站 · 点「下车」或切换视角'
      : '乘车中 · 右侧滑屏环视 · 可按下车铃'
  } else if (state.openBusCode) {
    prompt = `附近有 ${state.openBusCode}（南强1线）· 点「上车」乘坐`
  } else if (state.caseOnGround) {
    prompt = state.ride
      ? '请先点「下车」，再找回行李'
      : `行李在 ${state.caseDistance} m 外 · 点「找回行李」`
  } else if (state.exchangeCommitted) {
    prompt = '行李已交接 · 正在收手'
  } else if (state.exchanging) {
    prompt = '正在交接行李 · 点「取消」可中止'
  } else if (state.status === 3 && !state.ride && !state.nearBike) {
    prompt = '已报到 · 自由探索翔安校区'
  } else if (!state.status && state.volunteerName) {
    prompt = `${state.volunteerName}：同学，要帮你拉箱子吗？`
  } else if (state.ride) {
    prompt = '左摇杆骑行转向 · 右侧可刹车 / 掉头 / 下车'
  } else if (state.status !== 3 && state.atDesk) {
    if (state.waitingForLuggage) {
      prompt = state.hasHelper ? '等同伴走近后点「接回行李」' : '请先带上行李再登记'
    } else {
      prompt = state.hasHelper ? '已到红棚 · 点「接回行李」' : '已到红棚 · 点「办理报到」'
    }
  } else if (state.nearBike) {
    prompt = state.bikeBlocker || '附近有凤凰自行车 · 点「骑车」借用'
  } else if (state.status) {
    prompt = state.z > -55
      ? `红棚报到 · 前方 ${state.bikeDistance} m 可借车`
      : '沿敬贤路返回红棚 · 暂停菜单可存档'
  }
  if (state.canChat) prompt += ' · 点「打招呼」'
  return prompt
}

export function formatSimingMobilePrompt(walkActive: boolean, tunnelMeters = 0): string {
  if (walkActive) {
    return `芙蓉隧道 · ${Math.round(tunnelMeters)} m · 左摇杆行走 · 右滑环视`
  }
  return '单指旋转 · 双指缩放 / 平移'
}

export function formatMalaysiaMobilePrompt(): string {
  return '左摇杆漫游 · 右侧滑屏转视角 · 双指缩放'
}

export function formatBusHudHint(
  state: { mode: 'riding' | 'waiting'; doorsOpen: boolean; camMode?: 'interior' | 'exterior' },
  touchActive: boolean,
): string {
  if (state.mode === 'riding') {
    const view = state.camMode === 'interior' ? '车内' : '车外'
    if (touchActive) {
      return state.doorsOpen
        ? `点「下车」　·　视角(${view})`
        : `点「下车铃」　·　视角(${view})　·　滑屏环视`
    }
    return state.doorsOpen
      ? `E / F 下车　·　V 视角(${view})`
      : `E 下车铃　·　V 视角(${view})　·　拖动环视`
  }
  if (state.doorsOpen) return touchActive ? '点「上车」入座' : 'E / F 上车入座'
  return '已在站台候车 · 招手即停'
}

export function formatTransitLabel(stop: string, touchActive: boolean): string {
  const base = stop || '跨校区'
  return touchActive ? base : base + ' · M'
}
