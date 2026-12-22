// Lets the Node tests run in a browser (open /test/ on a local server).
export const results = [];
export default function test(name, fn) { try { fn(); results.push({ name }); } catch (e) { results.push({ name, error: e.message }); } }
