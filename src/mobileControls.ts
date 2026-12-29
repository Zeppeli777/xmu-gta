import './mobileControls.css'
import { ZERO_STICK, computeJoystick, detectTouchDevice, type JoystickState } from './mobileInput'

export type MobileCampus = 'xiangan' | 'siming' | 'malaysia'

export type MobileActionSlot = {
  id: string
  label: string
  variant?: 'primary' | 'danger' | 'neutral'
  row?: 'core' | 'context'
  active?: boolean
  hold?: boolean
  onPress?: () => void
  onHoldChange?: (held: boolean) => void
}

export type MobileUtilitySlot = {
  id: string
  label: string
  active?: boolean
  onPress: () => void
}

export type MobileControlsOptions = {
  campus: MobileCampus
  lookCanvas?: HTMLElement
  enableLook?: () => boolean
  onLookDelta?: (dx: number, dy: number) => void
  onPinchDelta?: (deltaDist: number) => void
  onJoystickMoveStart?: () => void
}

export type MobileControlsHandle = {
  isActive: () => boolean
  isLookDragging: () => boolean
  getStick: () => JoystickState
  setActions: (actions: MobileActionSlot[]) => void
  setUtilities: (utilities: MobileUtilitySlot[]) => void
  setJoystickVisible: (visible: boolean) => void
  setHidden: (hidden: boolean) => void
  reset: () => void
  destroy: () => void
}

type ButtonRecord = {
  el: HTMLButtonElement
  spec: MobileActionSlot | MobileUtilitySlot
  held: boolean
  pointerId: number | null
}

const NOOP_HANDLE: MobileControlsHandle = {
  isActive: () => false,
  isLookDragging: () => false,
  getStick: () => ZERO_STICK,
  setActions: () => {},
  setUtilities: () => {},
  setJoystickVisible: () => {},
  setHidden: () => {},
  reset: () => {},
  destroy: () => {},
}

const DESKTOP_MOVE_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
])

export function createMobileControls(opts: MobileControlsOptions): MobileControlsHandle {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    typeof document.createElement !== 'function' ||
    !document.body
  ) {
    return NOOP_HANDLE
  }

  let active = detectTouchDevice()
  let hidden = false
  let joyVisible = true
  let stick: JoystickState = ZERO_STICK
  let joyPointerId: number | null = null
  let joyWasMoving = false
  let lastActionKey = ''
  let lastUtilKey = ''
  const lookPointers = new Map<number, { x: number; y: number }>()
  let pinchDist: number | null = null

  const root = document.createElement('div')
  root.id = 'xmu-mobile-controls'
  root.dataset.campus = opts.campus
  root.setAttribute('aria-hidden', 'true')

  const joyZone = document.createElement('div')
  joyZone.className = 'xmu-joy-zone'
  const joyBase = document.createElement('div')
  joyBase.className = 'xmu-joy-base'
  const joyRing = document.createElement('div')
  joyRing.className = 'xmu-joy-ring'
  for (const dir of ['n', 's', 'w', 'e']) {
    const dot = document.createElement('span')
    dot.className = `xmu-joy-dir is-${dir}`
    joyRing.append(dot)
  }
  const sprintTag = document.createElement('span')
  sprintTag.className = 'xmu-joy-sprint-tag'
  sprintTag.textContent = '冲刺'
  const joyKnob = document.createElement('div')
  joyKnob.className = 'xmu-joy-knob'
  joyBase.append(joyRing, sprintTag, joyKnob)
  joyZone.append(joyBase)

  const actionsDock = document.createElement('div')
  actionsDock.className = 'xmu-actions-dock'
  const actionsContext = document.createElement('div')
  actionsContext.className = 'xmu-actions-row xmu-actions-context'
  const actionsCore = document.createElement('div')
  actionsCore.className = 'xmu-actions-row xmu-actions-core'
  actionsDock.append(actionsContext, actionsCore)

  const utilsDock = document.createElement('div')
  utilsDock.className = 'xmu-utils-dock'

  root.append(joyZone, actionsDock, utilsDock)
  document.body.append(root)

  const actionRecords = new Map<string, ButtonRecord>()
  const utilRecords = new Map<string, ButtonRecord>()

  function syncClasses() {
    document.body.classList.toggle('xmu-touch-active', active)
    document.body.classList.toggle('xmu-touch-joy-on', active && joyVisible && !hidden)
    root.classList.toggle('is-active', active)
    root.classList.toggle('is-hidden', hidden)
    root.setAttribute('aria-hidden', String(!active || hidden))
    joyZone.classList.toggle('is-joy-hidden', !joyVisible)
    if (active && opts.lookCanvas?.style) {
      opts.lookCanvas.style.touchAction = 'none'
    }
  }

  function applyStick(next: JoystickState) {
    stick = next
    joyKnob.style.transform = `translate3d(${next.knobX.toFixed(1)}px, ${next.knobY.toFixed(1)}px, 0)`
    joyBase.classList.toggle('is-active', next.active)
    joyBase.classList.toggle('is-sprint', next.sprinting)
    const moving = next.magnitude > 0
    if (moving && !joyWasMoving) {
      opts.onJoystickMoveStart?.()
    }
    joyWasMoving = moving
  }

  function resetJoystick() {
    joyPointerId = null
    joyWasMoving = false
    applyStick(ZERO_STICK)
  }

  function updateStickFromEvent(e: PointerEvent) {
    const rect = joyBase.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const radius = Math.max(30, rect.width * 0.44)
    applyStick(computeJoystick(e.clientX - cx, e.clientY - cy, radius))
  }

  const onJoyDown = (e: PointerEvent) => {
    if (!active || hidden || !joyVisible || joyPointerId !== null) return
    e.preventDefault()
    e.stopPropagation()
    joyPointerId = e.pointerId
    try { joyZone.setPointerCapture(e.pointerId) } catch {}
    updateStickFromEvent(e)
  }

  const onJoyMove = (e: PointerEvent) => {
    if (e.pointerId !== joyPointerId) return
    e.preventDefault()
    e.stopPropagation()
    updateStickFromEvent(e)
  }

  const onJoyEnd = (e: PointerEvent) => {
    if (e.pointerId !== joyPointerId) return
    resetJoystick()
  }

  joyZone.addEventListener('pointerdown', onJoyDown)
  joyZone.addEventListener('pointermove', onJoyMove)
  joyZone.addEventListener('pointerup', onJoyEnd)
  joyZone.addEventListener('pointercancel', onJoyEnd)
  joyZone.addEventListener('lostpointercapture', onJoyEnd)

  function releaseButton(rec: ButtonRecord) {
    const wasHeld = rec.held
    rec.held = false
    rec.pointerId = null
    rec.el.classList.remove('is-pressed')
    const act = rec.spec as MobileActionSlot
    if (wasHeld && act.hold) act.onHoldChange?.(false)
  }

  function reset() {
    resetJoystick()
    lookPointers.clear()
    pinchDist = null
    for (const rec of actionRecords.values()) releaseButton(rec)
    for (const rec of utilRecords.values()) releaseButton(rec)
  }

  function makeButtonRecord(
    spec: MobileActionSlot | MobileUtilitySlot,
    className: string,
  ): ButtonRecord {
    const el = document.createElement('button')
    el.type = 'button'
    el.className = className
    el.textContent = spec.label
    el.dataset.mobileBtn = spec.id
    const rec: ButtonRecord = { el, spec, held: false, pointerId: null }

    el.addEventListener('pointerdown', (e) => {
      if (!active || hidden) return
      e.preventDefault()
      e.stopPropagation()
      const current = rec.spec as MobileActionSlot
      el.classList.add('is-pressed')
      if (current.hold) {
        if (!rec.held) {
          rec.held = true
          rec.pointerId = e.pointerId
          try { el.setPointerCapture(e.pointerId) } catch {}
          current.onHoldChange?.(true)
        }
      } else {
        rec.pointerId = e.pointerId
        current.onPress?.()
      }
    })

    const onUp = (e: PointerEvent) => {
      if (rec.pointerId !== null && e.pointerId !== rec.pointerId) return
      releaseButton(rec)
    }
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('lostpointercapture', onUp)

    // Keyboard/assistive click fallback (detail === 0 avoids double-firing pointer taps)
    el.addEventListener('click', (e) => {
      if (e.detail !== 0) return
      const current = rec.spec as MobileActionSlot
      if (!current.hold) current.onPress?.()
    })

    return rec
  }

  function setActions(actions: MobileActionSlot[]) {
    const key = actions
      .map(
        (a) =>
          `${a.id}:${a.label}:${a.variant ?? 'neutral'}:${a.row ?? 'core'}:${a.active ? 1 : 0}:${a.hold ? 1 : 0}`,
      )
      .join('|')

    // Always refresh callbacks so handlers see up-to-date state without tearing down held buttons.
    for (const spec of actions) {
      const existing = actionRecords.get(spec.id)
      if (existing) existing.spec = spec
    }
    if (key === lastActionKey) return
    lastActionKey = key

    const keep = new Set(actions.map((a) => a.id))
    for (const [id, rec] of actionRecords) {
      if (!keep.has(id)) {
        releaseButton(rec)
        rec.el.remove()
        actionRecords.delete(id)
      }
    }

    const contextEls: HTMLButtonElement[] = []
    const coreEls: HTMLButtonElement[] = []
    for (const spec of actions) {
      let rec = actionRecords.get(spec.id)
      if (!rec) {
        rec = makeButtonRecord(spec, 'xmu-act-btn')
        actionRecords.set(spec.id, rec)
      } else {
        rec.spec = spec
      }
      rec.el.textContent = spec.label
      rec.el.classList.toggle('is-primary', spec.variant === 'primary')
      rec.el.classList.toggle('is-danger', spec.variant === 'danger')
      rec.el.classList.toggle('is-on', Boolean(spec.active))
      if (spec.row === 'context') contextEls.push(rec.el)
      else coreEls.push(rec.el)
    }
    actionsContext.replaceChildren(...contextEls)
    actionsCore.replaceChildren(...coreEls)
  }

  function setUtilities(utilities: MobileUtilitySlot[]) {
    const key = utilities.map((u) => `${u.id}:${u.label}:${u.active ? 1 : 0}`).join('|')
    for (const spec of utilities) {
      const existing = utilRecords.get(spec.id)
      if (existing) existing.spec = spec
    }
    if (key === lastUtilKey) return
    lastUtilKey = key

    const keep = new Set(utilities.map((u) => u.id))
    for (const [id, rec] of utilRecords) {
      if (!keep.has(id)) {
        releaseButton(rec)
        rec.el.remove()
        utilRecords.delete(id)
      }
    }

    const ordered: HTMLButtonElement[] = []
    for (const spec of utilities) {
      let rec = utilRecords.get(spec.id)
      if (!rec) {
        rec = makeButtonRecord(spec, 'xmu-util-btn')
        utilRecords.set(spec.id, rec)
      } else {
        rec.spec = spec
      }
      rec.el.textContent = spec.label
      rec.el.classList.toggle('is-on', Boolean(spec.active))
      ordered.push(rec.el)
    }
    utilsDock.replaceChildren(...ordered)
  }

  // Canvas touch look & optional 2-finger pinch (tracks pointer IDs independently of joystick)
  const canvas = opts.lookCanvas
  const hasCanvas = Boolean(canvas && typeof canvas.addEventListener === 'function')

  const getPinchDistance = () => {
    const pts = [...lookPointers.values()]
    if (pts.length < 2) return null
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
  }

  const onCanvasDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return
    if (hidden || e.target !== canvas) return
    if (opts.enableLook && !opts.enableLook()) return
    lookPointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    try { canvas?.setPointerCapture(e.pointerId) } catch {}
    pinchDist = lookPointers.size >= 2 ? getPinchDistance() : null
  }

  const onCanvasMove = (e: PointerEvent) => {
    const prev = lookPointers.get(e.pointerId)
    if (!prev) return
    if (hidden || (opts.enableLook && !opts.enableLook())) {
      lookPointers.clear()
      pinchDist = null
      return
    }
    const dx = e.clientX - prev.x
    const dy = e.clientY - prev.y
    prev.x = e.clientX
    prev.y = e.clientY
    if (lookPointers.size === 1) {
      opts.onLookDelta?.(dx, dy)
    } else if (lookPointers.size >= 2) {
      const nextDist = getPinchDistance()
      if (pinchDist !== null && nextDist !== null) {
        opts.onPinchDelta?.(nextDist - pinchDist)
      }
      pinchDist = nextDist
    }
  }

  const onCanvasUp = (e: PointerEvent) => {
    if (!lookPointers.delete(e.pointerId)) return
    pinchDist = lookPointers.size >= 2 ? getPinchDistance() : null
  }

  if (hasCanvas) {
    canvas!.addEventListener('pointerdown', onCanvasDown)
    canvas!.addEventListener('pointermove', onCanvasMove)
    canvas!.addEventListener('pointerup', onCanvasUp)
    canvas!.addEventListener('pointercancel', onCanvasUp)
    canvas!.addEventListener('lostpointercapture', onCanvasUp)
  }

  // Auto-adapt when a real touch arrives or when a hybrid laptop returns to keyboard
  const onGlobalPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && !active) {
      active = true
      syncClasses()
    }
  }

  const onGlobalKeyDown = (e: KeyboardEvent) => {
    if (active && e.isTrusted && DESKTOP_MOVE_KEYS.has(e.code) && !detectTouchDevice()) {
      active = false
      reset()
      syncClasses()
    }
  }

  const onBlur = () => reset()
  const onVisibility = () => {
    if (document.hidden) reset()
  }

  window.addEventListener('pointerdown', onGlobalPointerDown, { passive: true })
  window.addEventListener('keydown', onGlobalKeyDown, { passive: true })
  window.addEventListener('blur', onBlur)
  document.addEventListener('visibilitychange', onVisibility)

  syncClasses()

  return {
    isActive: () => active,
    isLookDragging: () => lookPointers.size > 0,
    getStick: () => stick,
    setActions,
    setUtilities,
    setJoystickVisible(visible: boolean) {
      if (joyVisible === visible) return
      joyVisible = visible
      if (!visible) resetJoystick()
      syncClasses()
    },
    setHidden(nextHidden: boolean) {
      if (hidden === nextHidden) return
      hidden = nextHidden
      if (hidden) reset()
      syncClasses()
    },
    reset,
    destroy() {
      reset()
      joyZone.removeEventListener('pointerdown', onJoyDown)
      joyZone.removeEventListener('pointermove', onJoyMove)
      joyZone.removeEventListener('pointerup', onJoyEnd)
      joyZone.removeEventListener('pointercancel', onJoyEnd)
      joyZone.removeEventListener('lostpointercapture', onJoyEnd)
      if (hasCanvas) {
        canvas!.removeEventListener('pointerdown', onCanvasDown)
        canvas!.removeEventListener('pointermove', onCanvasMove)
        canvas!.removeEventListener('pointerup', onCanvasUp)
        canvas!.removeEventListener('pointercancel', onCanvasUp)
        canvas!.removeEventListener('lostpointercapture', onCanvasUp)
      }
      window.removeEventListener('pointerdown', onGlobalPointerDown)
      window.removeEventListener('keydown', onGlobalKeyDown)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onVisibility)
      root.remove()
      document.body.classList.remove('xmu-touch-active', 'xmu-touch-joy-on')
    },
  }
}
