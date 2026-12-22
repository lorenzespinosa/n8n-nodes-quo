import type { INodeProperties } from 'n8n-workflow';
import {
	createdAtFilter,
	idField,
	listFields,
	phoneNumberOptions,
	unwrapData,
} from '../shared/descriptions';

const resource = ['call'];

export const callDescription: INodeProperties[] = [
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
				action: 'Get a call',
				description: 'Get one call with its participants and status',
				routing: {
					request: { method: 'GET', url: '=/calls/{{ encodeURIComponent($parameter.callId) }}' },
					output: unwrapData,
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many calls',
				description: 'Get calls, newest first',
				routing: { request: { method: 'GET', url: '/calls' }, output: unwrapData },
			},
			{
				name: 'Get Recordings',
				value: 'getRecordings',
				action: 'Get the recordings of a call',
				description: 'Get the recordings of a call, oldest first',
				routing: {
					request: {
						method: 'GET',
						url: '=/calls/{{ encodeURIComponent($parameter.callId) }}/recordings',
						qs: { limit: 50 },
					},
					output: unwrapData,
				},
			},
			{
				name: 'Get Transcripts',
				value: 'getTranscripts',
				action: 'Get the transcripts of a call',
				description: 'Get the transcripts of a call, oldest first',
				routing: {
					request: {
						method: 'GET',
						url: '=/calls/{{ encodeURIComponent($parameter.callId) }}/transcripts',
						qs: { limit: 50 },
					},
					output: unwrapData,
				},
			},
		],
		default: 'getAll',
	},
	idField('call', ['get', 'getRecordings', 'getTranscripts'], 'Call ID', 'callId', 'AC123abc'),
	...listFields('call'),
	{
		displayName: 'Include',
		name: 'include',
		type: 'multiOptions',
		options: [
			{ name: 'Summary', value: 'summary' },
			{ name: 'Voicemail', value: 'voicemail' },
		],
		default: [],
		displayOptions: { show: { resource, operation: ['get', 'getAll'] } },
		description: 'Extra details to return with each call',
		routing: {
			send: {
				type: 'query',
				property: 'include',
				value: '={{ $value.length ? $value.join(",") : undefined }}',
			},
		},
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource, operation: ['getAll'] } },
		options: [
			createdAtFilter('Created After', 'createdAfter', 'gte'),
			createdAtFilter('Created Before', 'createdBefore', 'lte'),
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
				displayName: 'Participant',
				name: 'participant',
				type: 'string',
				default: '',
				placeholder: '+15555550100',
				description: 'Phone number that took part in the call',
				routing: { send: { type: 'query', property: 'participant' } },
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
					{ name: 'Abandoned', value: 'abandoned' },
					{ name: 'Answered', value: 'answered' },
					{ name: 'Busy', value: 'busy' },
					{ name: 'Canceled', value: 'canceled' },
					{ name: 'Completed', value: 'completed' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Forwarded', value: 'forwarded' },
					{ name: 'In Progress', value: 'in-progress' },
					{ name: 'Initiated', value: 'initiated' },
					{ name: 'Missed', value: 'missed' },
					{ name: 'No Answer', value: 'no-answer' },
					{ name: 'Queued', value: 'queued' },
					{ name: 'Ringing', value: 'ringing' },
				],
				default: 'missed',
				routing: { send: { type: 'query', property: 'status' } },
			},
		],
	},
];
