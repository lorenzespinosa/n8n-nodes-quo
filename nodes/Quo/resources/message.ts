import type { INodeProperties } from 'n8n-workflow';
import {
	createdAtFilter,
	confirmWith,
	idField,
	listFields,
	phoneNumberOptions,
	unwrapData,
} from '../shared/descriptions';

const resource = ['message'];

export const messageDescription: INodeProperties[] = [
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
				action: 'Get a message',
				description: 'Get one message, including its delivery status',
				routing: {
					request: {
						method: 'GET',
						url: '=/messages/{{ encodeURIComponent($parameter.messageId) }}',
					},
					output: unwrapData,
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many messages',
				description: 'Get messages from every conversation, newest first',
				routing: { request: { method: 'GET', url: '/messages' }, output: unwrapData },
			},
			{
				name: 'Retry',
				value: 'retry',
				action: 'Retry a failed message',
				description: 'Try again to send a message whose status is failed',
				routing: {
					request: {
						method: 'POST',
						url: '=/messages/{{ encodeURIComponent($parameter.messageId) }}/retry',
					},
					output: confirmWith('accepted'),
				},
			},
			{
				name: 'Send',
				value: 'send',
				action: 'Send a message',
				description: 'Send a text from one of your Quo numbers',
				routing: { request: { method: 'POST', url: '/messages' }, output: unwrapData },
			},
		],
		default: 'send',
	},
	idField('message', ['get', 'retry'], 'Message ID', 'messageId', 'AC123abc'),
	{
		displayName: 'From Name or ID',
		...phoneNumberOptions,
		name: 'from',
		required: true,
		displayOptions: { show: { resource, operation: ['send'] } },
		routing: { send: { type: 'body', property: 'from' } },
	} as INodeProperties,
	{
		displayName: 'To',
		name: 'to',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+15555550100',
		displayOptions: { show: { resource, operation: ['send'] } },
		description:
			'Phone number with country code. Separate several with commas to start one group text that everyone can see, up to 10.',
		routing: {
			send: {
				type: 'body',
				property: 'to',
				value: '={{ String($value).split(",").map((n) => n.trim()).filter((n) => n) }}',
			},
		},
	},
	{
		displayName: 'Message',
		name: 'content',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: { show: { resource, operation: ['send'] } },
		description: 'The text to send, up to 1,600 characters',
		routing: { send: { type: 'body', property: 'content' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource, operation: ['send'] } },
		options: [
			{
				displayName: 'Mark Conversation as Done',
				name: 'markDone',
				type: 'boolean',
				default: true,
				description: 'Whether to move the conversation out of the open inbox after sending',
				routing: {
					send: {
						type: 'body',
						property: 'inboxStatus',
						value: '={{ $value ? "done" : undefined }}',
					},
				},
			},
			{
				displayName: 'Sender User ID',
				name: 'senderUserId',
				type: 'string',
				default: '',
				placeholder: 'US123abc',
				description: 'The Quo user to send as. Defaults to the owner of the number.',
				routing: { send: { type: 'body', property: 'senderUserId' } },
			},
		],
	},
	...listFields('message'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource, operation: ['getAll'] } },
		options: [
			createdAtFilter('Created After', 'createdAfter', 'gt'),
			createdAtFilter('Created Before', 'createdBefore', 'lt'),
			{
				displayName: 'Direction',
				name: 'direction',
				type: 'options',
				options: [
					{ name: 'Incoming', value: 'incoming' },
					{ name: 'Outgoing', value: 'outgoing' },
				],
				default: 'incoming',
				routing: { send: { type: 'query', property: 'direction' } },
			},
			{
				displayName: 'From',
				name: 'from',
				type: 'string',
				default: '',
				placeholder: '+15555550100',
				description: 'Phone number of the sender',
				routing: { send: { type: 'query', property: 'from' } },
			},
			{
				displayName: 'Quo Number Name or ID',
				...phoneNumberOptions,
				name: 'phoneNumberId',
				routing: { send: { type: 'query', property: 'phoneNumberId' } },
			} as INodeProperties,
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Delivered', value: 'delivered' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Queued', value: 'queued' },
					{ name: 'Received', value: 'received' },
					{ name: 'Sent', value: 'sent' },
					{ name: 'Undelivered', value: 'undelivered' },
				],
				default: 'delivered',
				routing: { send: { type: 'query', property: 'status' } },
			},
			{
				displayName: 'To',
				name: 'to',
				type: 'string',
				default: '',
				placeholder: '+15555550100',
				description: 'Phone number of the only recipient',
				routing: { send: { type: 'query', property: 'to' } },
			},
		],
	},
];
