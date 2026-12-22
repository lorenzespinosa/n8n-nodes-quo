const test = require('node:test');
const assert = require('node:assert/strict');
const { describeQuoError } = require('../dist/nodes/Quo/shared/errors.js');

test('keeps the reason Quo gives', () => {
	const body = { title: 'User Opted Out', message: 'The recipient has opted out.', docs: 'x' };
	assert.deepEqual(describeQuoError(400, body), {
		message: 'User Opted Out: The recipient has opted out.',
		description: undefined,
	});
});

test('lists the fields Quo rejected and the trace ID', () => {
	const body = {
		title: 'Validation',
		message: 'Invalid',
		trace: 't1',
		errors: [{ path: '/to/0', message: 'Bad number' }],
	};
	assert.equal(describeQuoError(422, body).description, '/to/0: Bad number\nQuo trace ID: t1');
});

test('explains the rate limit', () => {
	assert.match(describeQuoError(429, { title: 'Too Many Requests' }).description, /Batching/);
});

test('copes with an empty or non-JSON answer', () => {
	for (const body of [undefined, null, '', '<html>Bad gateway</html>']) {
		assert.equal(describeQuoError(502, body).message, 'Quo returned HTTP 502');
	}
});
