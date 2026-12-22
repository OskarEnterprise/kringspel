const fail = (a, b) => { throw new Error(`${JSON.stringify(a)} is not ${JSON.stringify(b)}`); };
export default {
  equal(a, b) { if (!Object.is(a, b)) fail(a, b); },
  deepEqual(a, b) { if (JSON.stringify(a) !== JSON.stringify(b)) fail(a, b); },
  throws(fn) { try { fn(); } catch { return; } throw new Error('expected an error'); },
};
