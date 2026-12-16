window.__ModuleLoader__.load({
  id: 'dsh-self-restart',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const RESTART_PATH = '/api/dsh-self-restart/restart'
    const ALIVE_PATH = '/api/dsh-self-restart/alive'

    const zh = {
      trigger: '重启',
      triggerTitle: '重启应用',
      title: '重启应用？',
      desc: '重启会关闭并重新打开 DeepSeek Harness，当前正在进行的回答和任务会被打断。',
      cancel: '取消',
      confirm: '重启',
      retry: '再试一次',
      sending: '正在安排重启…',
      waiting: '正在等待应用重新启动…',
      'err.unsupported-platform': '这个按钮只在桌面应用（Windows）里能用。',
      'err.desktop-executable-not-found': '找不到桌面应用的可执行文件，没法自动重启。',
      'err.helper-missing': '重启小助手脚本丢失了，请重新安装插件。',
      'err.spawn-failed': '没能启动重启小助手。',
      'err.confirm-required': '确认参数不对。',
      'err.invalid-json': '请求格式不对。',
      'err.timeout': '等了 45 秒还没看到新进程，可以再点一次试试。',
      'err.network': '连不上本地服务，确认应用还在运行。',
      'err.http': '重启请求失败了（HTTP {status}）',
      'err.unknown': '重启请求失败了，请稍后再试。',
    }

    const en = {
      trigger: 'Restart',
      triggerTitle: 'Restart app',
      title: 'Restart the app?',
      desc: 'Restarting closes and reopens DeepSeek Harness. Any answer or task in progress will be interrupted.',
      cancel: 'Cancel',
      confirm: 'Restart',
      retry: 'Try again',
      sending: 'Scheduling restart…',
      waiting: 'Waiting for the app to start again…',
      'err.unsupported-platform': 'This button only works in the desktop app on Windows.',
      'err.desktop-executable-not-found': 'Could not find the desktop executable, so the app cannot be restarted automatically.',
      'err.helper-missing': 'The restart helper script is missing. Please reinstall the plugin.',
      'err.spawn-failed': 'Could not start the restart helper.',
      'err.confirm-required': 'The confirmation parameter is missing.',
      'err.invalid-json': 'The request was malformed.',
      'err.timeout': 'No new process showed up after 45 seconds. Try again if needed.',
      'err.network': 'Could not reach the local service. Check that the app is still running.',
      'err.http': 'The restart request failed (HTTP {status}).',
      'err.unknown': 'The restart request failed. Please try again.',
    }

    const CSS = `
.dsr-trigger{display:flex;align-items:center;justify-content:center;gap:6px;min-width:36px;height:36px;padding:0 10px;border:0;border-radius:var(--dsw-radius-md,12px);background:transparent;color:var(--dsw-alias-label-secondary,#5b6573);font:inherit;font-size:13px;line-height:1;cursor:pointer;flex:0 0 auto;white-space:nowrap;transition:background-color .15s ease,color .15s ease}
.dsr-trigger:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#1f2329)}
.dsr-trigger:active{background:var(--dsw-alias-interactive-bg-active,rgba(127,127,127,.18))}
.dsr-trigger:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#2d6cdf);outline-offset:1px}
.dsr-trigger.is-rail{width:36px;padding:0}
.dsr-trigger svg{flex:none;display:block}
.dsr-backdrop{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(15,23,42,.42);pointer-events:auto}
.dsr-dialog{width:min(420px,calc(100vw - 32px));box-sizing:border-box;padding:22px 22px 18px;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-2,#ffffff);border:1px solid var(--dsw-alias-border-l3,rgba(128,128,128,.25));box-shadow:0 24px 64px rgba(0,0,0,.28);color:var(--dsw-alias-label-primary,#1f2329);outline:none}
.dsr-head{display:flex;align-items:center;gap:12px;margin-bottom:10px}
.dsr-badge{width:36px;height:36px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(45,108,223,.12);color:#2d6cdf}
.dsr-title{margin:0;font-size:16px;font-weight:600;line-height:1.4}
.dsr-desc{margin:0 0 14px;font-size:13.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#5b6573)}
.dsr-error{margin:0 0 14px;padding:9px 11px;border-radius:10px;font-size:13px;line-height:1.5;color:var(--dsw-alias-state-error-primary,#b42318);background:var(--dsw-alias-state-error-secondary,rgba(180,35,24,.08))}
.dsr-status{margin:0 0 14px;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary,#5b6573)}
.dsr-actions{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap}
.dsr-btn{min-width:76px;height:36px;padding:0 16px;border-radius:10px;font:inherit;font-size:13.5px;line-height:1;cursor:pointer;transition:background-color .15s ease,opacity .15s ease}
.dsr-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#2d6cdf);outline-offset:1px}
.dsr-btn:disabled{opacity:.6;cursor:default}
.dsr-cancel{border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.3));background:transparent;color:var(--dsw-alias-label-primary,#1f2329)}
.dsr-cancel:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.dsr-confirm{border:1px solid #2d6cdf;background:#2d6cdf;color:#ffffff}
.dsr-confirm:hover:not(:disabled){background:#255cc0}
.dsr-confirm:disabled{background:#2d6cdf}
`

    // Shared UI state between the footer button and the dialog occupant.
    let uiState = { open: false, busy: false, stage: 'idle', error: '' }
    let lastFocus = null
    const listeners = new Set()
    function setUi(patch) {
      uiState = Object.assign({}, uiState, patch)
      listeners.forEach((fn) => { try { fn() } catch { /* ignore */ } })
    }
    function useUi() {
      const [, force] = React.useState(0)
      React.useEffect(() => {
        const fn = () => force((x) => x + 1)
        listeners.add(fn)
        return () => { listeners.delete(fn) }
      }, [])
      return uiState
    }

    function RefreshGlyph(props) {
      const size = props && props.size ? props.size : 16
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
        h('path', { d: 'M20 11a8 8 0 0 0-14.3-4.9L4 8' }),
        h('path', { d: 'M4 4v4h4' }),
        h('path', { d: 'M4 13a8 8 0 0 0 14.3 4.9L20 16' }),
        h('path', { d: 'M20 20v-4h-4' })
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const locale = ctx.locale

        for (const [language, dictionary] of [['zh', zh], ['zh-CN', zh], ['en', en], ['en-US', en]]) {
          try {
            ctx.effect(
              () => locale.register('dsh-self-restart', language, dictionary),
              `dsh-self-restart: ${language} locale`
            )
          } catch (error) {
            // One duplicate/bad locale must not keep the other locales from registering.
            console.warn('[dsh-self-restart] locale registration failed', language, error)
          }
        }

        function useT() {
          const [, force] = React.useState(0)
          React.useEffect(() => {
            let off
            try {
              off = locale.subscribe(() => force((x) => x + 1))
            } catch { /* ignore */ }
            return () => { try { if (typeof off === 'function') off() } catch { /* ignore */ } }
          }, [])
          try {
            return locale.bind('dsh-self-restart')
          } catch {
            return (key) => (zh[key] !== undefined ? zh[key] : key)
          }
        }

        function errorKey(code, status) {
          if (code === 'unsupported-platform') return 'err.unsupported-platform'
          if (code === 'desktop-executable-not-found') return 'err.desktop-executable-not-found'
          if (code === 'helper-missing') return 'err.helper-missing'
          if (code === 'spawn-failed') return 'err.spawn-failed'
          if (code === 'confirm-required') return 'err.confirm-required'
          if (code === 'invalid-json') return 'err.invalid-json'
          if (typeof status === 'number' && status > 0) return 'err.http'
          return 'err.unknown'
        }

        function showError(t, key, status) {
          if (key === 'err.http') return t('err.http', { status })
          return t(key)
        }

        function openDialog() {
          lastFocus = document.activeElement
          setUi({ open: true, busy: false, stage: 'idle', error: '' })
        }

        function closeDialog() {
          if (uiState.busy) return
          setUi({ open: false, busy: false, stage: 'idle', error: '' })
          const el = lastFocus
          lastFocus = null
          if (el && typeof el.focus === 'function') {
            setTimeout(() => { try { el.focus() } catch { /* ignore */ } }, 0)
          }
        }

        function FooterAction(props) {
          const t = useT()
          const ui = useUi()
          const wide = props && props.wide !== false
          return h(React.Fragment, null,
            h('style', { key: 'dsr-style' }, CSS),
            h('button', {
              type: 'button',
              className: 'dsr-trigger' + (wide ? '' : ' is-rail'),
              title: t('triggerTitle'),
              'aria-label': t('triggerTitle'),
              'aria-haspopup': 'dialog',
              onClick: openDialog,
            },
              h(RefreshGlyph, { size: 16 }),
              wide ? h('span', null, t('trigger')) : null
            )
          )
        }

        function RestartDialog() {
          const t = useT()
          const ui = useUi()
          const cardRef = React.useRef(null)
          const cancelRef = React.useRef(null)
          const pollerRef = React.useRef(null)
          const busyRef = React.useRef(false)
          const lastOldPidRef = React.useRef(null)
          busyRef.current = ui.busy

          React.useEffect(() => () => {
            stopPolling()
          }, [])

          React.useEffect(() => {
            if (!ui.open) lastOldPidRef.current = null
          }, [ui.open])

          React.useEffect(() => {
            if (ui.open && cancelRef.current) {
              try { cancelRef.current.focus() } catch { /* ignore */ }
            }
          }, [ui.open])

          React.useEffect(() => {
            if (!ui.open) return undefined
            const onKey = (e) => {
              if (e.key === 'Escape') {
                if (!busyRef.current) {
                  e.preventDefault()
                  closeDialog()
                }
                return
              }
              if (e.key !== 'Tab') return
              const root = cardRef.current
              if (!root) return
              const els = Array.prototype.slice.call(
                root.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
              )
              if (els.length === 0) {
                e.preventDefault()
                try { root.focus() } catch { /* ignore */ }
                return
              }
              const first = els[0]
              const last = els[els.length - 1]
              const active = document.activeElement
              if (e.shiftKey) {
                if (active === first || !root.contains(active)) {
                  e.preventDefault()
                  last.focus()
                }
              } else if (active === last || !root.contains(active)) {
                e.preventDefault()
                first.focus()
              }
            }
            document.addEventListener('keydown', onKey, true)
            return () => document.removeEventListener('keydown', onKey, true)
          }, [ui.open])

          if (!ui.open) return null

          function stopPolling() {
            const poller = pollerRef.current
            if (!poller) return
            if (poller.timer) clearTimeout(poller.timer)
            if (poller.controller) poller.controller.abort()
            pollerRef.current = null
          }

          function startPolling(oldPid) {
            stopPolling()
            const poller = { timer: null, controller: null }
            pollerRef.current = poller
            const started = Date.now()
            const tick = async () => {
              if (pollerRef.current !== poller || busyRef.current !== true) return
              if (Date.now() - started > 45000) {
                stopPolling()
                setUi({ busy: false, stage: 'idle', error: 'err.timeout', errorStatus: 0 })
                return
              }
              const controller = new AbortController()
              poller.controller = controller
              try {
                const res = await fetch(ALIVE_PATH, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
                if (res.ok) {
                  const data = await res.json()
                  if (data && data.ok === true && data.pid !== null && data.pid !== undefined && data.pid !== oldPid) {
                    stopPolling()
                    window.location.reload()
                    return
                  }
                }
              } catch { /* service still restarting */ }
              if (pollerRef.current === poller && busyRef.current === true) {
                poller.timer = setTimeout(tick, 1000)
              }
            }
            poller.timer = setTimeout(tick, 300)
          }

          async function confirmRestart() {
            if (ui.busy) return
            if (ui.error && lastOldPidRef.current !== null) {
              // A previous attempt may have actually completed while the
              // response or the polling was lost. Never restart blindly then.
              try {
                const res = await fetch(ALIVE_PATH, { credentials: 'same-origin', cache: 'no-store' })
                if (res.ok) {
                  const data = await res.json()
                  if (data && data.ok === true && data.pid !== null && data.pid !== undefined && data.pid !== lastOldPidRef.current) {
                    window.location.reload()
                    return
                  }
                }
              } catch { /* original app is probably down; try restarting again */ }
            }
            setUi({ busy: true, stage: 'sending', error: '', errorStatus: 0 })
            try {
              const res = await fetch(RESTART_PATH, {
                method: 'POST',
                credentials: 'same-origin',
                cache: 'no-store',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirm: true }),
              })
              let data = null
              try { data = await res.json() } catch { /* ignore */ }
              if (!res.ok || !data || data.ok !== true) {
                setUi({ busy: false, stage: 'idle', error: errorKey(data && data.error, res.status), errorStatus: res.status })
                return
              }
              lastOldPidRef.current = data.pid
              setUi({ stage: 'waiting', error: '', errorStatus: 0 })
              startPolling(data.pid)
            } catch {
              setUi({ busy: false, stage: 'idle', error: 'err.network', errorStatus: 0 })
            }
          }

          const errorText = ui.error ? showError(t, ui.error, ui.errorStatus || 0) : ''
          const confirmLabel = ui.error && !ui.busy ? t('retry') : t('confirm')

          return h(React.Fragment, null,
            h('style', { key: 'dsr-style-dialog' }, CSS),
            h('div', {
              className: 'dsr-backdrop',
              onMouseDown: (e) => {
                if (e.target === e.currentTarget && !ui.busy) closeDialog()
              },
            },
            h('div', {
              ref: cardRef,
              className: 'dsr-dialog',
              role: 'alertdialog',
              'aria-modal': 'true',
              'aria-labelledby': 'dsr-title',
              'aria-describedby': 'dsr-desc',
              tabIndex: -1,
            },
              h('div', { className: 'dsr-head' },
                h('div', { className: 'dsr-badge' }, h(RefreshGlyph, { size: 20 })),
                h('h2', { id: 'dsr-title', className: 'dsr-title' }, t('title'))
              ),
              h('p', { id: 'dsr-desc', className: 'dsr-desc' }, t('desc')),
              ui.busy ? h('p', { className: 'dsr-status', role: 'status' }, t(ui.stage === 'waiting' ? 'waiting' : 'sending')) : null,
              errorText ? h('p', { className: 'dsr-error', role: 'alert' }, errorText) : null,
              h('div', { className: 'dsr-actions' },
                h('button', {
                  ref: cancelRef,
                  type: 'button',
                  className: 'dsr-btn dsr-cancel',
                  disabled: ui.busy,
                  onClick: closeDialog,
                }, t('cancel')),
                h('button', {
                  type: 'button',
                  className: 'dsr-btn dsr-confirm',
                  disabled: ui.busy,
                  onClick: confirmRestart,
                }, confirmLabel)
              )
            )
          ))
        }

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'dsh-self-restart',
          order: 55,
          label: '重启',
        }, FooterAction))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'dsh-self-restart.dialog',
          order: 120,
          label: '重启确认',
        }, RestartDialog))
      },
    }
  },
})
