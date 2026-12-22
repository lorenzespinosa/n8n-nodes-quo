import type { IDataObject, INodeProperties, INodePropertyRouting } from 'n8n-workflow';
import { throwQuoError } from './errors';

/** Quo wraps every result in `data`, whether it is one record or a list. */
export const unwrapData: INodePropertyRouting['output'] = {
	postReceive: [throwQuoError, { type: 'rootProperty', properties: { property: 'data' } }],
};

/** For operations where Quo answers without a record. */
export const confirmWith = (field: string): INodePropertyRouting['output'] => ({
	postReceive: [
		throwQuoError,
		{ type: 'set', properties: { value: `={{ { "${field}": true } }}` } },
	],
});

/**
 * The date picker gives a time without a timezone, which Quo refuses, so read it
 * in the workflow's timezone. An expression such as {{ $now }} arrives as a
 * DateTime, or in newer n8n versions as a plain copy of one that only has `ts`.
 * Text that is not a date is sent as it is, so that Quo reports it instead of
 * the filter being dropped.
 */
const toUtc =
	'={{ ($value?.ts ? DateTime.fromMillis($value.ts) : DateTime.fromISO($value)).toUTC().toISO() ?? $value }}';

export function createdAtFilter(
	displayName: string,
	name: string,
	operator: 'gt' | 'gte' | 'lt' | 'lte',
): INodeProperties {
	return {
		displayName,
		name,
		type: 'dateTime',
		default: '',
		routing: {
			send: {
				type: 'query',
				property: `createdAt[${operator}]`,
				propertyInDotNotation: false,
				value: toUtc,
			},
		},
	};
}

/** "Return All" and "Limit" for a list operation. Quo pages by cursor, 50 at most. */
export function listFields(resource: string): INodeProperties[] {
	const show = { resource: [resource], operation: ['getAll'] };
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: { show },
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			routing: {
				send: { paginate: '={{ $value }}', type: 'query', property: 'limit', value: '50' },
				operations: {
					pagination: {
						type: 'generic',
						properties: {
							continue: '={{ !!$response.body.nextCursor }}',
							// n8n replaces the whole query here, so repeat the limit and filters.
							request: {
								qs: '={{ { ...$request.qs, after: $response.body?.nextCursor ?? undefined } }}' as unknown as IDataObject,
							},
						},
					},
				},
			},
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			displayOptions: { show: { ...show, returnAll: [false] } },
			typeOptions: { minValue: 1, maxValue: 50 },
			default: 50,
			description: 'Max number of results to return',
			routing: {
				send: { type: 'query', property: 'limit' },
				output: { maxResults: '={{ $value }}' },
			},
		},
	];
}

/** A required record ID that goes into the request path. */
export function idField(
	resource: string,
	operations: string[],
	displayName: string,
	name: string,
	placeholder: string,
): INodeProperties {
	return {
		displayName,
		name,
		type: 'string',
		required: true,
		default: '',
		placeholder,
		displayOptions: { show: { resource: [resource], operation: operations } },
	};
}

export const phoneNumberOptions: Partial<INodeProperties> = {
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getPhoneNumbers' },
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
};
