import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOtpKeypadInput,
  formatPhoneDisplay,
  isValidEmail,
  isValidPhone,
  mapClerkErrorMessage,
  splitFullName,
  validateLoginForm,
  validateRegisterForm,
} from './auth';

test('validateLoginForm validates email and minimum password length', () => {
  const invalid = validateLoginForm('invalido', '123');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.password);

  const valid = validateLoginForm('joaoryan@gmail.com', 'segredo123');
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('validateRegisterForm enforces name, email, phone, password length, and match', () => {
  const mismatch = validateRegisterForm({
    fullName: 'João Ryan',
    email: 'joaoryan@gmail.com',
    countryCode: '+55',
    phone: '99999-9999',
    password: 'Password123!',
    confirmPassword: 'Password999!',
  });
  assert.equal(mismatch.valid, false);
  assert.ok(mismatch.errors.confirmPassword);

  const ok = validateRegisterForm({
    fullName: 'João Ryan',
    email: 'joaoryan@gmail.com',
    countryCode: '+55',
    phone: '99999-9999',
    password: 'Password123!',
    confirmPassword: 'Password123!',
  });
  assert.equal(ok.valid, true);
});

test('phone formatting, email check, and splitFullName behave accurately', () => {
  assert.equal(isValidEmail('teste@nextcut.com'), true);
  assert.equal(isValidEmail('teste@'), false);
  assert.equal(isValidPhone('99999-9999'), true);
  assert.equal(isValidPhone('123'), false);
  assert.equal(formatPhoneDisplay('999999999'), '99999-9999');
  assert.equal(formatPhoneDisplay('85999998888'), '(85) 99999-8888');
  assert.deepEqual(splitFullName('João Ryan Silva'), {
    firstName: 'João',
    lastName: 'Ryan Silva',
  });
});

test('applyOtpKeypadInput appends digits, supports backspace, and clamps to max length', () => {
  let code = '';
  code = applyOtpKeypadInput(code, '6', 6);
  code = applyOtpKeypadInput(code, '9', 6);
  code = applyOtpKeypadInput(code, '4', 6);
  assert.equal(code, '694');

  code = applyOtpKeypadInput(code, 'backspace', 6);
  assert.equal(code, '69');

  code = applyOtpKeypadInput('123456', '9', 6);
  assert.equal(code, '123456');
});

test('mapClerkErrorMessage translates known Clerk error codes to Portuguese', () => {
  assert.equal(
    mapClerkErrorMessage({ code: 'form_password_incorrect' }),
    'Email ou senha incorretos.'
  );
  assert.equal(
    mapClerkErrorMessage({ errors: [{ code: 'form_code_incorrect' }] }),
    'Código de verificação inválido. Confira e tente novamente.'
  );
});
