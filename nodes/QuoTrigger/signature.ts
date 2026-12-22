import { createHmac, timingSafeEqual } from 'crypto';

const MAX_AGE_SECONDS = 5 * 60;

export interface SignedDelivery {
	id?: string;
	timestamp?: string;
	/** One or more space-separated "v1,<base64>" entries. */
	signatures?: string;
	rawBody?: Buffer;
}

/**
 * Quo signs "{webhook-id}.{webhook-timestamp}.{raw body}" with HMAC-SHA256.
 * The key is the base64 part of the "whsec_..." secret returned when the
 * webhook is created. Anything missing, old or malformed is refused.
 */
export function isValidSignature(
	delivery: SignedDelivery,
	secret: string | undefined,
	nowSeconds = Date.now() / 1000,
): boolean {
	const { id, timestamp, signatures, rawBody } = delivery;
	if (!secret || !id || !timestamp || !signatures || !rawBody) return false;

	const age = Math.abs(nowSeconds - Number(timestamp));
	if (!(age <= MAX_AGE_SECONDS)) return false;

	const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
	if (key.length === 0) return false;

	const expected = createHmac('sha256', key).update(`${id}.${timestamp}.`).update(rawBody).digest();

	return signatures.split(' ').some((entry) => {
		const [version, value] = entry.split(',');
		if (version !== 'v1' || !value) return false;
		const given = Buffer.from(value, 'base64');
		return given.length === expected.length && timingSafeEqual(given, expected);
	});
}
