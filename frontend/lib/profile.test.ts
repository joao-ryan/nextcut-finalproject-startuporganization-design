import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEMBER_TIERS,
  getMemberTierInfo,
  getMemberTierProgressPercent,
  getProfileInitials,
  isSafeAvatarUrl,
  parseSafeImageDataUrl,
  validateHelpRequestInput,
  validatePasswordChangeInput,
  validateProfileUpdateInput,
} from './profile';

test('member tier catalog and progress calculation behave consistently', () => {
  assert.equal(MEMBER_TIERS.length, 4);
  assert.equal(getMemberTierInfo('platinum').label, 'Platinum');
  assert.equal(getMemberTierProgressPercent('silver'), 0);
  assert.equal(getMemberTierProgressPercent('platinum'), 67);
  assert.equal(getMemberTierProgressPercent('diamond'), 100);
});

test('getProfileInitials formats single, multi-word, and empty names', () => {
  assert.equal(getProfileInitials('João Ryan'), 'JR');
  assert.equal(getProfileInitials('João'), 'JO');
  assert.equal(getProfileInitials('   '), 'NC');
});

test('isSafeAvatarUrl accepts trusted local, https, and safe data URIs while blocking scripts or SVG', () => {
  assert.equal(isSafeAvatarUrl('/assets/aistudio/homem1_4557f882.png'), true);
  assert.equal(isSafeAvatarUrl('https://img.clerk.com/avatar.png'), true);
  assert.equal(
    isSafeAvatarUrl('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'),
    true
  );
  assert.equal(isSafeAvatarUrl('javascript:alert(1)'), false);
  assert.equal(isSafeAvatarUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeAvatarUrl('http://insecure.example.com/a.png'), false);
});

test('parseSafeImageDataUrl decodes valid PNG payload and rejects invalid URIs', () => {
  const parsed = parseSafeImageDataUrl('data:image/png;base64,iVBORw0KGgo=');
  assert.ok(parsed);
  assert.equal(parsed.mimeType, 'image/png');
  assert.equal(parsed.extension, 'png');
  assert.equal(parsed.buffer.byteLength > 0, true);
  assert.equal(parseSafeImageDataUrl('data:image/svg+xml;base64,PHN2Zz4='), null);
});

test('validateProfileUpdateInput validates full name, email, phone, and avatar format', () => {
  const bad = validateProfileUpdateInput({
    fullName: 'J',
    email: 'invalid',
    location: 'A',
    phone: '123',
    avatarDataUrl: 'javascript:alert(1)',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.fullName);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.location);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.avatarDataUrl);

  const ok = validateProfileUpdateInput({
    fullName: 'João Ryan Silva',
    email: 'joaoryanbonito@gmail.com',
    location: 'Maracanaú, CE',
    phone: '(85) 99999-8888',
    avatarDataUrl: '/assets/aistudio/homem1_4557f882.png',
  });
  assert.equal(ok.valid, true);
});

test('validatePasswordChangeInput enforces current password, new password length, difference, and match', () => {
  const samePass = validatePasswordChangeInput({
    currentPassword: 'NextCutBarber2026!',
    newPassword: 'NextCutBarber2026!',
    confirmNewPassword: 'NextCutBarber2026!',
  });
  assert.equal(samePass.valid, false);
  assert.ok(samePass.errors.newPassword);

  const mismatch = validatePasswordChangeInput({
    currentPassword: 'NextCutBarber2026!',
    newPassword: 'NewCutPassword2026!',
    confirmNewPassword: 'OtherPassword2026!',
  });
  assert.equal(mismatch.valid, false);
  assert.ok(mismatch.errors.confirmNewPassword);

  const valid = validatePasswordChangeInput({
    currentPassword: 'NextCutBarber2026!',
    newPassword: 'NewCutPassword2026!',
    confirmNewPassword: 'NewCutPassword2026!',
  });
  assert.equal(valid.valid, true);
});

test('validateHelpRequestInput checks name, email, and minimum description length', () => {
  const bad = validateHelpRequestInput({
    name: '',
    email: 'nope',
    description: 'curta',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.description);

  const ok = validateHelpRequestInput({
    name: 'João Ryan',
    email: 'joaoryanbonito@gmail.com',
    description: 'Gostaria de remarcar meu corte degradê para amanhã às 14h.',
  });
  assert.equal(ok.valid, true);
});
