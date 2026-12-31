const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidEmail, validatePasswordStrength, parsePagination } = require('../src/utils/validation');
const { signAccessToken, verifyAccessToken, generateOneTimeToken, hashToken } = require('../src/utils/tokens');
const { requireRoles } = require('../src/middleware/rbac');
const app = require('../src/app');

test('email validation accepts valid emails and rejects malformed input', () => {
  assert.equal(isValidEmail('patient@physio.ai'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail(''), false);
});

test('password strength validation enforces length, letter, and digit', () => {
  assert.ok(validatePasswordStrength('short1'));
  assert.ok(validatePasswordStrength('onlyletters'));
  assert.ok(validatePasswordStrength('12345678'));
  assert.equal(validatePasswordStrength('StrongPass1'), null);
});

test('pagination clamps limit safely', () => {
  const res = parsePagination({ page: '-2', limit: '999', search: '  knee ' });
  assert.equal(res.page, 1);
  assert.equal(res.limit, 100);
  assert.equal(res.offset, 0);
  assert.equal(res.search, 'knee');
});

test('JWT signing and verification preserve subject and role', () => {
  const token = signAccessToken({ id: 42, role: 'doctor', email: 'doc@physio.ai', name: 'Dr. Test' });
  const decoded = verifyAccessToken(token);
  assert.equal(decoded.sub, '42');
  assert.equal(decoded.role, 'doctor');
});

test('one-time tokens hash deterministically', () => {
  const { raw, hash } = generateOneTimeToken();
  assert.equal(raw.length, 64);
  assert.equal(hashToken(raw), hash);
});

test('requireRoles enforces RBAC', () => {
  const guard = requireRoles('admin');
  let captured = null;
  guard({ user: { id: 1, role: 'patient' } }, {}, (err) => { captured = err; });
  assert.equal(captured.statusCode, 403);

  captured = null;
  guard({ user: { id: 2, role: 'admin' } }, {}, (err) => { captured = err; });
  assert.equal(captured, undefined);
});

test('health endpoint responds ok and protected endpoint rejects unauthenticated requests', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.ok, true);

    const protectedRes = await fetch(`http://127.0.0.1:${port}/api/v1/admin/users`);
    assert.equal(protectedRes.status, 401);
  } finally {
    server.close();
  }
});
