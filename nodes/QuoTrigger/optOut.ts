const KEYWORDS = new Set(['STOP', 'STOPALL', 'UNSUBSCRIBE', 'CANCEL', 'END', 'QUIT']);

/**
 * True when the whole message is one standard opt-out keyword. "Stop please"
 * and "please take me off your list" are not matched, so a person still needs
 * to read replies.
 */
export function isOptOutKeyword(text: unknown): boolean {
	if (typeof text !== 'string') return false;
	return KEYWORDS.has(
		text
			.trim()
			.replace(/[.!]+$/, '')
			.toUpperCase(),
	);
}
