const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac, randomBytes } = require('node:crypto');
const { isValidSignature } = require('../dist/nodes/QuoTrigger/signature.js');

const key = randomBytes(24);
const secret = `whsec_${key.toString('base64')}`;
const now = 1_800_000_000;

function delivery(overrides = {}) {
	const d = {
		id: 'msg_1',
		timestamp: String(now),
		rawBody: Buffer.from('{"type":"call.missed"}'),
		...overrides,
	};
	const signature = createHmac('sha256', key)
		.update(`${d.id}.${d.timestamp}.`)
		.update(d.rawBody)
		.digest('base64');
	return { signatures: `v1,${signature}`, ...d };
}

test('accepts a correctly signed delivery', () => {
	assert.equal(isValidSignature(delivery(), secret, now), true);
});

test('accepts a match among several signatures, as sent while a secret is rotated', () => {
	const good = delivery();
	assert.equal(
		isValidSignature({ ...good, signatures: `v1,AAAA ${good.signatures}` }, secret, now),
		true,
	);
});

test('refuses a changed body, ID or timestamp', () => {
	const good = delivery();
	assert.equal(isValidSignature({ ...good, rawBody: Buffer.from('{}') }, secret, now), false);
	assert.equal(isValidSignature({ ...good, id: 'msg_2' }, secret, now), false);
	assert.equal(isValidSignature({ ...good, timestamp: String(now + 1) }, secret, now), false);
});

test('refuses the wrong secret, and refuses when no secret is stored', () => {
	assert.equal(
		isValidSignature(delivery(), `whsec_${randomBytes(24).toString('base64')}`, now),
		false,
	);
	for (const empty of [undefined, '', 'whsec_']) {
		assert.equal(isValidSignature(delivery(), empty, now), false);
	}
});

test('refuses a delivery more than five minutes old or in the future', () => {
	assert.equal(isValidSignature(delivery(), secret, now + 299), true);
	assert.equal(isValidSignature(delivery(), secret, now + 301), false);
	assert.equal(isValidSignature(delivery(), secret, now - 301), false);
	assert.equal(isValidSignature(delivery({ timestamp: 'soon' }), secret, now), false);
});

test('refuses missing or malformed headers', () => {
	const good = delivery();
	for (const field of ['id', 'timestamp', 'signatures', 'rawBody']) {
		assert.equal(isValidSignature({ ...good, [field]: undefined }, secret, now), false);
	}
	for (const signatures of [
		'',
		'v1',
		'v1,',
		good.signatures.replace('v1,', 'v2,'),
		good.signatures.slice(3),
	]) {
		assert.equal(isValidSignature({ ...good, signatures }, secret, now), false);
	}
});
