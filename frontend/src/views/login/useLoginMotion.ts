import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { gsap } from 'gsap'

/**
 * 登录页动效。页面组件只负责结构与样式，动画全部收敛在这里。
 *
 * 入场：卡片自下方浮出，左侧图片推近，标题、要点、表单项依次出现
 * 环境：背景光斑缓慢漂移，并随鼠标轻微偏移
 * 反馈：登录失败时卡片红框闪烁、表单左右抖动
 * 离场：登录成功后卡片上浮淡出，再跳转
 *
 * 系统开启「减少动态效果」时跳过全部动画，直接呈现最终画面。
 */
export function useLoginMotion(root: Ref<HTMLElement | null | undefined>) {
  let ctx: gsap.Context | undefined
  let reduced = false
  let onPointerMove: ((event: PointerEvent) => void) | undefined

  onMounted(() => {
    const el = root.value
    if (!el) return

    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    ctx = gsap.context(() => {
      // 背景光斑：淡入后持续缓慢漂移
      gsap.from('.bg-decor .blob', {
        opacity: 0,
        scale: 0.8,
        duration: 2.2,
        ease: 'power1.out',
        stagger: 0.18,
      })
      gsap.utils.toArray<HTMLElement>('.bg-decor .blob').forEach((blob, index) => {
        gsap.to(blob, {
          x: index % 2 === 0 ? -44 : 44,
          y: index % 2 === 0 ? 30 : -34,
          duration: 9 + index * 3,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        })
      })

      const timeline = gsap.timeline({ defaults: { ease: 'power2.out' } })

      // 卡片自下方缓缓浮出：位移更轻、缓动更柔，避免起步突兀
      timeline.from('.login-shell', { y: 52, scale: 0.97, opacity: 0, duration: 1.45 }, 0)

      // 左侧图片缓慢推近
      timeline.from('.visual-bg', { scale: 1.14, duration: 2.8, ease: 'power1.out' }, 0.1)

      // 左侧文案：徽标柔和缩放，标题与副标题上移，要点逐条滑入
      timeline.from(
        '.brand-badge',
        { scale: 0.72, rotation: -14, opacity: 0, duration: 0.85, ease: 'back.out(1.5)' },
        0.55,
      )
      timeline.from(
        ['.visual-content h1', '.visual-sub'],
        { y: 20, opacity: 0, duration: 0.9, stagger: 0.14 },
        0.7,
      )
      timeline.from(
        '.visual-list li',
        { x: -22, opacity: 0, duration: 0.85, stagger: 0.12 },
        0.95,
      )
      timeline.from('.visual-foot', { y: 12, opacity: 0, duration: 0.85 }, 1.3)

      // 右侧表单：标题、输入项、按钮、底部说明依次上移
      timeline.from('.form-head > *', { y: 18, opacity: 0, duration: 0.9, stagger: 0.12 }, 0.75)
      timeline.from(
        ['.field', '.submit-btn', '.form-foot'],
        { y: 20, opacity: 0, duration: 0.9, stagger: 0.12 },
        0.95,
      )

      // 一道高光柔和地扫过卡片表面
      timeline.fromTo(
        '.shell-shine',
        { xPercent: -170, opacity: 0 },
        { xPercent: 40, opacity: 0.45, duration: 0.9, ease: 'power1.inOut' },
        1.35,
      )
      timeline.to(
        '.shell-shine',
        { xPercent: 230, opacity: 0, duration: 0.9, ease: 'power1.inOut' },
        '>',
      )
    }, el)

    // 精确指针设备上，背景光斑随鼠标轻微偏移
    const decor = el.querySelector<HTMLElement>('.bg-decor')
    if (decor && window.matchMedia('(pointer: fine)').matches) {
      const toX = gsap.quickTo(decor, 'x', { duration: 1.2, ease: 'power3.out' })
      const toY = gsap.quickTo(decor, 'y', { duration: 1.2, ease: 'power3.out' })
      onPointerMove = (event) => {
        toX((event.clientX / window.innerWidth - 0.5) * -36)
        toY((event.clientY / window.innerHeight - 0.5) * -24)
      }
      window.addEventListener('pointermove', onPointerMove)
    }
  })

  onBeforeUnmount(() => {
    if (onPointerMove) window.removeEventListener('pointermove', onPointerMove)
    ctx?.revert()
  })

  /** 登录失败：卡片红框闪烁，表单左右抖动 */
  function shake() {
    const el = root.value
    if (!el || reduced) return

    const shell = el.querySelector<HTMLElement>('.login-shell')
    if (shell) {
      shell.classList.add('is-error')
      window.setTimeout(() => shell.classList.remove('is-error'), 650)
    }

    const inner = el.querySelector<HTMLElement>('.form-inner')
    if (inner) {
      gsap.fromTo(
        inner,
        { x: 0 },
        {
          keyframes: [{ x: -10 }, { x: 9 }, { x: -6 }, { x: 4 }, { x: 0 }],
          duration: 0.5,
          ease: 'power2.out',
          overwrite: 'auto',
        },
      )
    }
  }

  /** 登录成功：卡片上浮淡出后再跳转 */
  function leave(): Promise<void> {
    const el = root.value
    const shell = el?.querySelector<HTMLElement>('.login-shell')
    if (!shell || reduced) return Promise.resolve()

    return new Promise((resolve) => {
      gsap.to(shell, {
        opacity: 0,
        y: -18,
        scale: 0.98,
        duration: 0.32,
        ease: 'power2.in',
        onComplete: () => resolve(),
      })
    })
  }

  return { shake, leave }
}
