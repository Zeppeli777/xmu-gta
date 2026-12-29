import { furongFinish, landing } from './furongFinish'
import { fitFurong } from './furongHills'
import * as T from 'three'
import { loader, texture } from './engine'
import { loadPlayer } from './player'
import { loadTransport, cycle } from './transport'
import { point, pass, length, vx, vz } from './furongRoute'
import { createMobileControls } from '../mobileControls'
import { formatSimingMobilePrompt } from '../mobileInput'

export async function furongWalk(
  scene: T.Scene,
  eye: T.PerspectiveCamera,
  lookCanvas?: HTMLCanvasElement,
  isPaused?: () => boolean,
) {
  const [player, { scene: district }] = await Promise.all([
    loadPlayer(),
    loader.loadAsync('/sm/FurongTunnel.glb'),
    loadTransport(),
  ])
  fitFurong(district)
  furongFinish(district)
  const bike = cycle()
  const grip = new T.Vector3()
  scene.add(district, player.root, bike.g)
  // A level apron follows the longitudinal grade. The east terrain falls
  // more than two metres in nine metres outside the arch.
  for (const sign of [1, -1]) {
    const t = sign > 0 ? 0 : length
    const slab = new T.BoxGeometry(13.8, 4, 14)
    const position = slab.attributes.position
    for (let i = 0; i < position.count; i++) {
      const a = point(t - sign * (7 + position.getZ(i)), -sign * position.getX(i))
      position.setXYZ(i, a.x, a.y + position.getY(i) - 2, a.z)
    }
    slab.computeVertexNormals()
    const plaza = new T.Mesh(slab, landing(slab))
    plaza.receiveShadow = true
    scene.add(plaza)
    // The cut on the uphill side needs a vertical face between the grass
    // and the apron. Continue it slightly into the western portal.
    if (sign > 0) {
      const edge = point(-6.85, 6.78)
      const wall = new T.Mesh(
        new T.BoxGeometry(0.36, 2.24, 14.4),
        new T.MeshStandardMaterial({ color: 0x968d7c }),
      )
      wall.position.set(edge.x, edge.y + 0.98, edge.z)
      wall.rotation.y = Math.atan2(vx, vz)
      wall.receiveShadow = wall.castShadow = true
      scene.add(wall)
    }
    const plate = texture(1024, 160, (c) => {
      c.fillStyle = '#363c40'
      c.fillRect(0, 0, 1024, 160)
      c.fillStyle = '#ffe6a6'
      c.textAlign = 'center'
      c.font = 'bold 90px sans-serif'
      c.fillText('芙 蓉 隧 道', 512, 96)
      c.font = '33px sans-serif'
      c.fillText(sign > 0 ? 'FURONG TUNNEL  ·  WEST' : 'FURONG TUNNEL  ·  EAST', 512, 141)
    })
    const plaque = new T.Mesh(new T.PlaneGeometry(6.25, 1), new T.MeshBasicMaterial({ map: plate }))
    const loc = point(t - sign * 0.34)
    plaque.rotation.y = Math.atan2(-vx * sign, -vz * sign)
    plaque.position.set(loc.x, loc.y + 5.63, loc.z)
    scene.add(plaque)
  }
  const lamps = new Set<T.MeshStandardMaterial>()
  const sections: T.Object3D[][] = Array.from({ length: 64 }, () => [])
  for (const node of district.children) {
    const id = node.name.match(/^(Bore|Waves)_(\d+)/)
    if (id) sections[Number(id[2])].push(node)
    node.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      o.receiveShadow = true
      o.castShadow = !id
      const mat = o.material as T.MeshStandardMaterial
      if (mat.name === 'CampusLamp' || mat.name === 'CampusGlass') lamps.add(mat)
      if (id || node.name.startsWith('LingyunTunnel')) mat.side = T.DoubleSide
    })
  }
  const glow = new T.PointLight(0xffedcc, 0, 16, 1.65)
  scene.add(glow)
  // Hide the open end of the last visible bay in each direction.
  const shape = new T.Shape()
  shape.moveTo(-4.06, -0.1)
  shape.lineTo(4.06, -0.1)
  for (let i = 0; i <= 28; i++)
    shape.lineTo(4.06 * Math.cos((i * Math.PI) / 28), 2 + 2.57 * Math.sin((i * Math.PI) / 28))
  const end = new T.Mesh(
    new T.ShapeGeometry(shape),
    new T.MeshBasicMaterial({ color: 0x1f2022, side: T.DoubleSide, fog: false }),
  )
  end.rotation.y = Math.atan2(vx, vz)
  const caps = [end, end.clone()]
  scene.add(...caps)
  // Restrict the rain volume to the exterior apron so that it never falls through the vault.
  const drops = new Float32Array(480 * 6)
  const spray = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xc5dffa, transparent: true, opacity: 0.39, depthWrite: false }),
  )
  spray.geometry.setAttribute('position', new T.BufferAttribute(drops, 3))
  spray.frustumCulled = false
  scene.add(spray)
  const keys = new Set<string>()
  let active = false,
    t = -7,
    u = 0,
    heading = 1,
    push = false,
    sprintLock = false,
    rolled = 0,
    yaw = 0
  const togglePush = () => {
    if (!push && (!pass(t, u - 0.71 * heading) || Math.abs(u) > 0.95)) return
    push = !push
  }
  const turnAround = () => {
    heading *= -1
    yaw = 0
    u = 0
  }
  const mobile = createMobileControls({
    campus: 'siming',
    lookCanvas,
    enableLook: () => active && !(isPaused?.() ?? false),
    onLookDelta: (dx) => {
      yaw = T.MathUtils.clamp(yaw + dx * 0.0055, -1.28, 1.28)
    },
  })
  window.addEventListener('keydown', (e) => {
    if (!active || e.altKey || e.ctrlKey || e.metaKey) return
    keys.add(e.code)
    if (e.repeat) return
    if (e.code === 'KeyB') togglePush()
    if (e.code === 'KeyR') turnAround()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    mobile.reset()
  })
  const tip = document.querySelector('footer')!
  const info = tip.textContent ?? ''
  let lastTip = info
  function setTip(text: string) {
    if (text !== lastTip) {
      tip.textContent = lastTip = text
    }
  }
  function enter(side: number) {
    keys.clear()
    mobile.reset()
    sprintLock = false
    active = !!side
    push = false
    heading = side
    u = 0
    yaw = 0
    t = side === 1 ? -7 : side === -1 ? length + 7 : length / 2
    if (side === 2) heading = 1
    mobile.setJoystickVisible(active)
    if (!active) {
      mobile.setActions([])
      setTip(mobile.isActive() ? formatSimingMobilePrompt(false) : info)
    }
  }
  function frame(time: number, dt: number, mode: number) {
    player.root.visible = active
    bike.g.visible = active && push
    glow.visible = active
    for (const mat of lamps) {
      const tube = mat.name === 'CampusLamp'
      mat.emissive.setHex(tube ? 0xffedcc : 0xffce94)
      mat.emissiveIntensity = tube ? 3 : mode === 2 ? 0.47 : 0
    }
    const middle = Math.max(0, Math.min(63, Math.floor((t / length) * 64)))
    sections.forEach((items, i) => {
      for (const obj of items) obj.visible = active ? Math.abs(i - middle) < 7 : i < 4 || i >= 60
    })
    const edges = active ? [middle - 6, middle + 7] : [4, 60]
    caps.forEach((cap, i) => {
      const distance = (edges[i] * length) / 64
      cap.visible = distance > 0 && distance < length
      const pos = point(distance)
      cap.position.set(pos.x, pos.y, pos.z)
    })
    spray.visible = active && mode === 1 && Math.min(t, length - t) < 14
    if (spray.visible) {
      for (let i = 0; i < drops.length; i += 6) {
        const run = 0.25 + ((i * 13.83) % 13.7)
        const pos = point(t < length / 2 ? -run : length + run, ((i * 7.33) % 32) - 16)
        const y = pos.y + ((((i * 37.1 - time * 14) % 11) + 11) % 11)
        drops.set([pos.x, y, pos.z, pos.x + 0.064, y - 0.35, pos.z], i)
      }
      spray.geometry.attributes.position.needsUpdate = true
    }
    if (!active) {
      setTip(mobile.isActive() ? formatSimingMobilePrompt(false) : info)
      return false
    }
    const stick = mobile.getStick()
    const forward = T.MathUtils.clamp(+keys.has('KeyW') - +keys.has('KeyS') + stick.forward, -1, 1)
    const across = T.MathUtils.clamp(+keys.has('KeyA') - +keys.has('KeyD') - stick.side, -1, 1)
    yaw = T.MathUtils.clamp(yaw + (+keys.has('ArrowRight') - +keys.has('ArrowLeft')) * dt * 1.8, -1.28, 1.28)
    const running = keys.has('ShiftLeft') || (stick.active && (stick.sprinting || sprintLock))
    const stride = dt * (push ? 1.6 : running ? 5 : 2.15)
    const next = T.MathUtils.clamp(t + heading * forward * stride, -9, length + 9)
    const nextU = u + across * heading * dt * 1.9
    const ok = (a: number, b: number) =>
      pass(a, b) && (!push || [a - 0.57, a, a + 0.57].every((j) => pass(j, b - 0.71 * heading, 0.19)))
    const old = t
    if (ok(next, u)) t = next
    if (ok(t, nextU)) u = nextU
    rolled += (t - old) * heading
    const { x, y, z } = point(t, u)
    const angle = Math.atan2(vx * heading, vz * heading)
    player.root.position.set(x, y + 0.026, z)
    player.root.rotation.y = angle
    if (push) {
      const p = point(t, u - 0.71 * heading)
      bike.g.position.set(p.x, p.y + 0.023, p.z)
      bike.g.rotation.y = angle
      bike.update({
        brake: t === old,
        distance: rolled,
        steer: 0,
        crank: 0,
        night: mode === 2,
        signal: 0,
        mounted: true,
      })
    }
    const handle = push ? player.root.worldToLocal(bike.grips[1].getWorldPosition(grip)) : undefined
    player.pose(time, dt, Math.abs(t - old) / Math.max(0.001, dt), false, push, undefined, handle)
    const a = point(t - 3.6 * heading, u * 0.88)
    eye.position.set(a.x, a.y + 2.05, a.z)
    eye.lookAt(x + Math.sin(angle - yaw) * 4, y + 1.45, z + Math.cos(angle - yaw) * 4)
    const mix = T.MathUtils.smoothstep(Math.min(t, length - t), -3, 12)
    glow.position.set(x, y + 3.1, z)
    glow.intensity = 21 * mix
    mobile.setActions([
      { id: 'push', label: push ? '收车' : '推车', variant: 'primary', active: push, onPress: togglePush },
      { id: 'turn', label: '转身', onPress: turnAround },
      ...(!push
        ? [
            {
              id: 'sprint',
              label: '奔跑',
              active: sprintLock || (stick.active && stick.sprinting),
              onPress: () => {
                sprintLock = !sprintLock
              },
            },
          ]
        : []),
    ])
    setTip(
      mobile.isActive()
        ? formatSimingMobilePrompt(true, T.MathUtils.clamp(t, 0, length))
        : '芙蓉隧道　' +
            Math.round(T.MathUtils.clamp(t, 0, length)) +
            ' m　WASD 行走　B ' +
            (push ? '收车' : '推车') +
            '　R 转身　← → 环视　选择其他地点退出',
    )
    return true
  }
  enter(0)
  const position: Readonly<{ x: number; z: number }> = player.root.position
  return {
    enter,
    frame,
    position,
    syncUi(hidden: boolean) {
      mobile.setHidden(hidden)
      mobile.setJoystickVisible(active)
    },
    resetInput() {
      keys.clear()
      mobile.reset()
    },
  }
}
