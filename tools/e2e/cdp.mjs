// 用法: node cdp.mjs '<js 表达式>'   (先 adb forward tcp:9333 到 WebView 的调试口)
const port = process.env.CDP_PORT || 9333;
const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws = new WebSocket(list[0].webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
const expr = process.argv[2];
ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true, awaitPromise: !!process.env.AWAIT } }));
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id === 1) { if (!m.result) { console.log('ERR ' + JSON.stringify(m).slice(0, 500)); process.exit(1); } const r = m.result; console.log(r.exceptionDetails ? 'EXC ' + JSON.stringify(r.exceptionDetails.exception || r.exceptionDetails).slice(0, 600) : JSON.stringify(r.result.value)); ws.close(); process.exit(0); } };
setTimeout(() => { console.log('timeout'); process.exit(1); }, 20000);
