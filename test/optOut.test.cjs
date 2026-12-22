const test = require('node:test');
const assert = require('node:assert/strict');
const { isOptOutKeyword } = require('../dist/nodes/QuoTrigger/optOut.js');

test('matches a message that is only an opt-out keyword', () => {
	for (const text of ['STOP', 'stop', ' Stop. ', 'Unsubscribe', 'END', 'quit!']) {
		assert.equal(isOptOutKeyword(text), true, text);
	}
});

test('does not match keywords inside other messages', () => {
	for (const text of [
		'Are you open this weekend?',
		'stop by at 5',
		'Cancel my 3pm',
		'STOP PLEASE',
		'',
	]) {
		assert.equal(isOptOutKeyword(text), false, text);
	}
});

test('handles a message without text', () => {
	assert.equal(isOptOutKeyword(undefined), false);
	assert.equal(isOptOutKeyword(null), false);
});
