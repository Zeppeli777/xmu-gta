import './mobileControls.css'
import { ZERO_STICK, computeJoystick, detectTouchDevice, type JoystickState } from './mobileInput'

export type MobileCampus = 'xiangan' | 'siming' | 'malaysia'

export type MobileIconName =
  | 'jump'
  | 'brake'
  | 'uturn'
  | 'bike'
  | 'bus'
  | 'bell'
  | 'check'
  | 'close'
  | 'bag'
  | 'chat'
  | 'eye'
  | 'sun'
  | 'rain'
  | 'moon'

// Trusted static 24x24 linear icon set (zero external fetches, crisp at any DPR).
const MOBILE_ICONS: Record<MobileIconName, string> = {
  jump:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="13.4" cy="4.5" r="2.05" fill="currentColor" stroke="none"/>' +
    '<path d="M12.2 8.2L10.6 12.4" stroke-width="3.2"/>' +
    '<path d="M12.4 8.2l3.4-.6 1.8-2.8" stroke-width="2.1"/>' +
    '<path d="M11.8 8.4l-3.2 1-2 2" stroke-width="2.1"/>' +
    '<path d="M11 12.4l4-.4.6 3.6" stroke-width="2.3"/>' +
    '<path d="M10.4 12.5l-2 2.5-2 1.4" stroke-width="2.3"/>' +
    '<path d="M5.5 20.6h13" stroke-width="1.8" opacity=".4"/>' +
    '</svg>',
  brake:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="7.5"/>' +
    '<path d="M12 8.5v7"/>' +
    '<path d="M3.5 8.5a10 10 0 0 0 0 7"/>' +
    '<path d="M20.5 8.5a10 10 0 0 1 0 7"/>' +
    '</svg>',
  uturn:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M9 14L4 9l5-5"/>' +
    '<path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>' +
    '</svg>',
  bike:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="6.2" cy="16.5" r="3.4"/>' +
    '<circle cx="17.8" cy="16.5" r="3.4"/>' +
    '<path d="M6.2 16.5l4.3-7h4.2l3.1 7"/>' +
    '<path d="M10.5 9.5l1.5 7h-5.8"/>' +
    '<path d="M14 6.5h2.2l1 3"/>' +
    '<path d="M9 7.5h2.8"/>' +
    '</svg>',
  bus:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="4.5" y="4" width="15" height="14" rx="2.5"/>' +
    '<path d="M4.5 11.5h15"/>' +
    '<path d="M8 15h.01M16 15h.01" stroke-width="2.6"/>' +
    '<path d="M7.5 18v2M16.5 18v2"/>' +
    '</svg>',
  bell:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M18 9.5A6 6 0 0 0 6 9.5c0 5.2-2.2 6.8-2.2 6.8h16.4S18 14.7 18 9.5"/>' +
    '<path d="M10.2 19.5a2 2 0 0 0 3.6 0"/>' +
    '</svg>',
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M5 12.5l4.5 4.5L19 7.5"/>' +
    '</svg>',
  close:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>' +
    '</svg>',
  bag:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="6" y="7" width="12" height="12.5" rx="2"/>' +
    '<path d="M9.5 7V4.8a1.3 1.3 0 0 1 1.3-1.3h2.4a1.3 1.3 0 0 1 1.3 1.3V7"/>' +
    '<path d="M10 11v5M14 11v5"/>' +
    '<path d="M8.5 19.5v1.3M15.5 19.5v1.3"/>' +
    '</svg>',
  chat:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4.5 3.5V16.5H6.5a2 2 0 0 1-2-2z"/>' +
    '<path d="M9 10.5h6"/>' +
    '</svg>',
  eye:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M2.5 12s3.6-6.2 9.5-6.2S21.5 12 21.5 12s-3.6 6.2-9.5 6.2S2.5 12 2.5 12z"/>' +
    '<circle cx="12" cy="12" r="2.7"/>' +
    '</svg>',
  sun:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="4"/>' +
    '<path d="M12 2.8v2.4M12 18.8v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/>' +
    '</svg>',
  rain:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M6.8 14.5h10.7a3.5 3.5 0 0 0 .6-6.95A5.2 5.2 0 0 0 8.1 6.2a4.2 4.2 0 0 0-1.3 8.3z"/>' +
    '<path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/>' +
    '</svg>',
  moon:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a7.8 7.8 0 1 0 9.7 9.7z"/>' +
    '</svg>',
}

export type MobileActionSlot = {
  id: string
  label: string
  icon?: MobileIconName
  iconOnly?: boolean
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
  icon?: MobileIconName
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
  icoEl: HTMLSpanElement
  labelEl: HTMLSpanElement
  lastIcon: string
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

const SVG_NS = 'http://www.w3.org/2000/svg'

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

  const joyInnerRing = document.createElement('div')
  joyInnerRing.className = 'xmu-joy-inner-ring'

  // Minimalist GTA 6 directional neon arc SVG that tracks thumb angle
  const joyArcSvg = document.createElementNS(SVG_NS, 'svg')
  joyArcSvg.setAttribute('viewBox', '0 0 112 112')
  joyArcSvg.setAttribute('aria-hidden', 'true')
  joyArcSvg.classList.add('xmu-joy-arc-svg')
  const defs = document.createElementNS(SVG_NS, 'defs')
  const grad = document.createElementNS(SVG_NS, 'linearGradient')
  grad.setAttribute('id', 'xmu-joy-grad')
  grad.setAttribute('x1', '0%')
  grad.setAttribute('y1', '0%')
  grad.setAttribute('x2', '100%')
  grad.setAttribute('y2', '100%')
  for (const [offset, color] of [
    ['0%', '#ffe399'],
    ['52%', '#ff7f66'],
    ['100%', '#ff3684'],
  ]) {
    const stop = document.createElementNS(SVG_NS, 'stop')
    stop.setAttribute('offset', offset)
    stop.setAttribute('stop-color', color)
    grad.append(stop)
  }
  defs.append(grad)
  const arcCircle = document.createElementNS(SVG_NS, 'circle')
  arcCircle.setAttribute('cx', '56')
  arcCircle.setAttribute('cy', '56')
  arcCircle.setAttribute('r', '53.5')
  arcCircle.setAttribute('fill', 'none')
  arcCircle.setAttribute('stroke', 'url(#xmu-joy-grad)')
  arcCircle.setAttribute('stroke-width', '3')
  arcCircle.setAttribute('stroke-linecap', 'round')
  arcCircle.setAttribute('stroke-dasharray', '64 280')
  arcCircle.setAttribute('stroke-dashoffset', '32')
  arcCircle.classList.add('xmu-joy-arc-stroke')
  joyArcSvg.append(defs, arcCircle)

  const sprintTag = document.createElement('span')
  sprintTag.className = 'xmu-joy-sprint-tag'
  sprintTag.textContent = '冲刺'
  const joyKnob = document.createElement('div')
  joyKnob.className = 'xmu-joy-knob'
  joyBase.append(joyInnerRing, joyArcSvg, sprintTag, joyKnob)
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
    joyBase.classList.toggle('is-moving', moving)
    if (moving) {
      const deg = (Math.atan2(next.knobY, next.knobX) * 180) / Math.PI
      joyArcSvg.style.transform = `rotate(${deg.toFixed(1)}deg)`
    }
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

  function syncButtonContent(rec: ButtonRecord, spec: MobileActionSlot | MobileUtilitySlot) {
    const iconName = spec.icon ?? ''
    if (iconName !== rec.lastIcon) {
      rec.lastIcon = iconName
      // Icons come strictly from the trusted constant map MOBILE_ICONS.
      rec.icoEl.innerHTML = iconName ? MOBILE_ICONS[iconName as MobileIconName] ?? '' : ''
    }
    rec.icoEl.style.display = iconName ? '' : 'none'
    rec.labelEl.textContent = spec.label
    rec.el.setAttribute('aria-label', spec.label)
    rec.el.classList.toggle('has-icon', Boolean(iconName))
  }

  function makeButtonRecord(
    spec: MobileActionSlot | MobileUtilitySlot,
    className: string,
  ): ButtonRecord {
    const el = document.createElement('button')
    el.type = 'button'
    el.className = className
    el.dataset.mobileBtn = spec.id
    const icoEl = document.createElement('span')
    icoEl.className = 'xmu-btn-ico'
    icoEl.setAttribute('aria-hidden', 'true')
    const labelEl = document.createElement('span')
    labelEl.className = 'xmu-btn-label'
    el.append(icoEl, labelEl)

    const rec: ButtonRecord = { el, icoEl, labelEl, lastIcon: '', spec, held: false, pointerId: null }
    syncButtonContent(rec, spec)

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
          `${a.id}:${a.label}:${a.icon ?? ''}:${a.iconOnly ? 1 : 0}:${a.variant ?? 'neutral'}:${a.row ?? 'core'}:${a.active ? 1 : 0}:${a.hold ? 1 : 0}`,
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
        syncButtonContent(rec, spec)
      }
      rec.el.classList.toggle('is-primary', spec.variant === 'primary')
      rec.el.classList.toggle('is-danger', spec.variant === 'danger')
      rec.el.classList.toggle('is-on', Boolean(spec.active))
      rec.el.classList.toggle('is-icon-only', Boolean(spec.iconOnly))
      rec.el.classList.toggle('is-context-chip', spec.row === 'context')
      if (spec.row === 'context') contextEls.push(rec.el)
      else coreEls.push(rec.el)
    }
    actionsContext.replaceChildren(...contextEls)
    actionsCore.replaceChildren(...coreEls)
  }

  function setUtilities(utilities: MobileUtilitySlot[]) {
    const key = utilities
      .map((u) => `${u.id}:${u.label}:${u.icon ?? ''}:${u.active ? 1 : 0}`)
      .join('|')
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
        syncButtonContent(rec, spec)
      }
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
