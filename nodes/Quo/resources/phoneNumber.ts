import type { INodeProperties } from 'n8n-workflow';
import { listFields, phoneNumberOptions, unwrapData } from '../shared/descriptions';

const resource = ['phoneNumber'];

export const phoneNumberDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource } },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get a phone number',
				routing: {
					request: {
						method: 'GET',
						url: '=/phone-numbers/{{ encodeURIComponent($parameter.phoneNumberId) }}',
					},
					output: unwrapData,
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many phone numbers',
				routing: { request: { method: 'GET', url: '/phone-numbers' }, output: unwrapData },
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Quo Number Name or ID',
		...phoneNumberOptions,
		name: 'phoneNumberId',
		required: true,
		displayOptions: { show: { resource, operation: ['get'] } },
	} as INodeProperties,
	...listFields('phoneNumber'),
];
