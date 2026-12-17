export async function connect(port) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const page = targets.find((target) => target.type === 'page' && !target.url.includes('#overlay'))
  if (!page) throw new Error('no main page target')
  const socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = reject
  })
  let nextId = 0
  const pending = new Map()
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(JSON.stringify(message.error)))
      else resolve(message.result)
    }
  }
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++nextId
      pending.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params }))
    })
  const evaluate = async (expression) => {
    const response = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    if (response.exceptionDetails) {
      throw new Error(
        response.exceptionDetails.exception?.description || response.exceptionDetails.text,
      )
    }
    return response.result.value
  }
  return { send, evaluate, close: () => socket.close(), page }
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function waitForApp(cdp, timeoutMs = 40000) {
  const started = Date.now()
  let lastState = null
  let lastError = null
  while (Date.now() - started < timeoutMs) {
    try {
      const state = await cdp.evaluate(`(() => {
        const buttons = document.querySelectorAll('aside.sidebar nav button')
        const heading = document.querySelector('main h1')
        return { buttons: buttons.length, heading: heading ? heading.textContent : null, title: document.title, url: location.href, body: document.body ? document.body.innerText.slice(0, 120) : null }
      })()`)
      lastState = state
      if (state.buttons >= 4 && state.heading) return state
    } catch (error) {
      lastError = error
    }
    await sleep(200)
  }
  throw new Error(
    `app did not render in time: ${JSON.stringify(lastState)} ${lastError?.message ?? ''}`,
  )
}
