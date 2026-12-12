const ws = new WebSocket('ws://127.0.0.1:9222/devtools/page/8F9347E28FB3B97589D47D75E8DB6A3A')
let id = 0
const pending = new Map()
ws.onopen = () => {
  console.log('CONNECTED')
  const send = (method, params) => {
    id++
    const p = new Promise((resolve, reject) => { pending.set(id, { resolve, reject }) })
    ws.send(JSON.stringify({ id, method, params }))
    return p
  }
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data)
    if (d.id && pending.has(d.id)) {
      const cb = pending.get(d.id)
      pending.delete(d.id)
      cb.resolve(d)
    }
  }
  Promise.resolve()
    .then(() => send('Runtime.enable', {}))
    .then(() => send('Runtime.evaluate', {
      expression: `
        (() => {
          const body = document.body;
          const header = document.querySelector('.syn-window-header');
          const root = document.querySelector('#syn-harness-root');
          const btns = document.querySelectorAll('.syn-window-btn');
          const closeBtn = document.querySelector('.syn-btn-close');
          return {
            bodyClass: body.className,
            bodyDataScheme: body.getAttribute('data-color-scheme'),
            headerClass: header ? header.className : null,
            headerBg: header ? window.getComputedStyle(header).backgroundColor : null,
            headerColor: header ? window.getComputedStyle(header).color : null,
            rootClass: root ? root.className : null,
            rootDataScheme: root ? root.getAttribute('data-color-scheme') : null,
            btnCount: btns.length,
            closeBtnBg: closeBtn ? window.getComputedStyle(closeBtn).backgroundColor : null,
            closeBtnColor: closeBtn ? window.getComputedStyle(closeBtn).color : null,
            allClasses: Array.from(document.querySelectorAll('[class]')).map(el => el.tagName + ':' + el.className).slice(0, 20)
          };
        })()
      `,
      returnByValue: true
    }))
    .then(result => {
      console.log('RESULT:', JSON.stringify(result.result.result, null, 2))
    })
    .then(() => { ws.close(); console.log('DONE') })
    .catch(e => { console.error('ERROR:', e.message); ws.close() })
}
ws.onerror = (e) => console.error('WS ERROR', e)
ws.onclose = () => console.log('WS CLOSED')
setTimeout(() => { console.log('TIMEOUT'); ws.close() }, 15000)
