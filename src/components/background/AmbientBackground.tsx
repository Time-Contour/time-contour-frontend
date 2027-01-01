import { useEffect, useRef } from 'react'
import { FRAG, VERT } from './aurora-shaders'
import { useTheme } from '../../theme/useTheme'

// Цвета лент: тёмная и светлая темы. Шейдер рисует их без пересоздания WebGL-контекста.
const DARK_COLORS = [
  71 / 255,
  85 / 255,
  105 / 255,
  100 / 255,
  116 / 255,
  139 / 255,
  71 / 255,
  85 / 255,
  105 / 255,
]
const LIGHT_COLORS = [
  122 / 255,
  166 / 255,
  199 / 255,
  127 / 255,
  200 / 255,
  192 / 255,
  140 / 255,
  169 / 255,
  198 / 255,
]

// AusJobix Aurora shader, rendered with native WebGL instead of its OGL wrapper.
export function AmbientBackground() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { theme } = useTheme()
  const themeRef = useRef(theme)
  const applyThemeRef = useRef<((light: boolean) => void) | null>(null)

  useEffect(() => {
    themeRef.current = theme
    applyThemeRef.current?.(theme === 'light')
  }, [theme])

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const gl = element.getContext('webgl2', { alpha: true, premultipliedAlpha: true })
    if (!gl) return

    function compile(type: number, source: string) {
      const shader = gl!.createShader(type)
      if (!shader) return null
      gl!.shaderSource(shader, source)
      gl!.compileShader(shader)
      if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
        gl!.deleteShader(shader)
        return null
      }
      return shader
    }

    const vertex = compile(gl.VERTEX_SHADER, VERT)
    const fragment = compile(gl.FRAGMENT_SHADER, FRAG)
    const program = gl.createProgram()
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex)
      if (fragment) gl.deleteShader(fragment)
      if (program) gl.deleteProgram(program)
      return
    }
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
      return
    }

    const buffer = gl.createBuffer()
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    gl.useProgram(program)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0, 0, 0, 0)

    const time = gl.getUniformLocation(program, 'uTime')
    const resolution = gl.getUniformLocation(program, 'uResolution')
    const stops = gl.getUniformLocation(program, 'uColorStops[0]')
    const lightMode = gl.getUniformLocation(program, 'uLightMode')
    gl.uniform1f(gl.getUniformLocation(program, 'uAmplitude'), 1.2)
    gl.uniform1f(gl.getUniformLocation(program, 'uBlend'), 0.6)

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let lastDraw = 0

    function applyTheme(light: boolean) {
      gl!.uniform3fv(stops, light ? LIGHT_COLORS : DARK_COLORS)
      gl!.uniform1f(lightMode, light ? 1 : 0)
    }

    function draw(timestamp: number) {
      if (timestamp - lastDraw >= 1000 / 30 || motion.matches) {
        gl!.uniform1f(time, motion.matches ? 1 : timestamp * 0.0008)
        gl!.clear(gl!.COLOR_BUFFER_BIT)
        gl!.drawArrays(gl!.TRIANGLES, 0, 3)
        lastDraw = timestamp
      }
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw)
    }

    function resume() {
      cancelAnimationFrame(frame)
      if (!document.hidden) {
        lastDraw = 0
        draw(performance.now())
      }
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      element!.width = Math.round(element!.clientWidth * ratio)
      element!.height = Math.round(element!.clientHeight * ratio)
      gl!.viewport(0, 0, element!.width, element!.height)
      gl!.uniform2f(resolution, element!.width, element!.height)
      resume()
    }

    applyTheme(themeRef.current === 'light')
    applyThemeRef.current = (light) => {
      applyTheme(light)
      resume()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    motion.addEventListener('change', resume)
    document.addEventListener('visibilitychange', resume)
    resize()

    return () => {
      applyThemeRef.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      motion.removeEventListener('change', resume)
      document.removeEventListener('visibilitychange', resume)
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
    }
  }, [])

  return (
    <div className="ambient-background" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  )
}
