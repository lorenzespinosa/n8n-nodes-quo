import type { INodeProperties } from 'n8n-workflow';
import { confirmWith, idField, listFields, unwrapData } from '../shared/descriptions';

const resource = ['contact'];

const toBody = (property: string): INodeProperties['routing'] => ({
	send: { type: 'body', property },
});

const optionalFields: INodeProperties[] = [
	{
		displayName: 'Company',
		name: 'company',
		type: 'string',
		default: '',
		routing: toBody('company'),
	},
	{
		displayName: 'External ID',
		name: 'externalId',
		type: 'string',
		default: '',
		description: 'The ID of this contact in your CRM or other system',
		routing: toBody('externalId'),
	},
	{
		displayName: 'Last Name',
		name: 'lastName',
		type: 'string',
		default: '',
		routing: toBody('lastName'),
	},
	{ displayName: 'Role', name: 'role', type: 'string', default: '', routing: toBody('role') },
	{
		displayName: 'Source',
		name: 'source',
		type: 'string',
		default: '',
		placeholder: 'my-crm',
		description: 'A label for where this contact came from',
		routing: toBody('source'),
	},
	{
		displayName: 'Source URL',
		name: 'sourceUrl',
		type: 'string',
		default: '',
		description: 'A link to the contact in your other system',
		routing: toBody('sourceUrl'),
	},
];

export const contactDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource } },
		options: [
			{
				name: 'Add Note',
				value: 'addNote',
				action: 'Add a note to a contact',
				routing: {
					request: {
						method: 'POST',
						url: '=/contacts/{{ encodeURIComponent($parameter.contactId) }}/notes',
					},
					output: unwrapData,
				},
			},
			{
				name: 'Add Phone or Email',
				value: 'addProperty',
				action: 'Add a phone number or email to a contact',
				description: 'Quo stores these separately, so add them after creating the contact',
				routing: {
					request: {
						method: 'POST',
						url: '=/contacts/{{ encodeURIComponent($parameter.contactId) }}/properties',
					},
					output: unwrapData,
				},
			},
			{
				name: 'Create',
				value: 'create',
				action: 'Create a contact',
				routing: { request: { method: 'POST', url: '/contacts' }, output: unwrapData },
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a contact',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/contacts/{{ encodeURIComponent($parameter.contactId) }}',
					},
					output: confirmWith('deleted'),
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a contact',
				routing: {
					request: {
						method: 'GET',
						url: '=/contacts/{{ encodeURIComponent($parameter.contactId) }}',
					},
					output: unwrapData,
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many contacts',
				routing: { request: { method: 'GET', url: '/contacts' }, output: unwrapData },
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a contact',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/contacts/{{ encodeURIComponent($parameter.contactId) }}',
					},
					output: unwrapData,
				},
			},
		],
		default: 'create',
	},
	idField(
		'contact',
		['addNote', 'addProperty', 'delete', 'get', 'update'],
		'Contact ID',
		'contactId',
		'CT123abc',
	),
	{
		displayName: 'First Name',
		name: 'firstName',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: { resource, operation: ['create'] } },
		routing: toBody('firstName'),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource, operation: ['create'] } },
		options: optionalFields,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource, operation: ['update'] } },
		options: [
			optionalFields[0],
			optionalFields[1],
			{
				displayName: 'First Name',
				name: 'firstName',
				type: 'string',
				default: '',
				routing: toBody('firstName'),
			},
			...optionalFields.slice(2),
		],
	},
	{
		displayName: 'Type',
		name: 'propertyType',
		type: 'options',
		options: [
			{ name: 'Email', value: 'email' },
			{ name: 'Phone Number', value: 'phone-number' },
		],
		default: 'phone-number',
		displayOptions: { show: { resource, operation: ['addProperty'] } },
		routing: toBody('type'),
	},
	{
		displayName: 'Value',
		name: 'propertyValue',
		type: 'string',
		required: true,
		default: '',
		placeholder: '+15555550100',
		displayOptions: { show: { resource, operation: ['addProperty'] } },
		description: 'The email address, or the phone number with its country code',
		routing: toBody('value'),
	},
	{
		displayName: 'Label',
		name: 'propertyName',
		type: 'string',
		default: '',
		placeholder: 'Mobile',
		displayOptions: { show: { resource, operation: ['addProperty'] } },
		routing: { send: { type: 'body', property: 'name', value: '={{ $value || undefined }}' } },
	},
	{
		displayName: 'Note',
		name: 'note',
		type: 'string',
		typeOptions: { rows: 4 },
		required: true,
		default: '',
		displayOptions: { show: { resource, operation: ['addNote'] } },
		description: 'The note to add, up to 2,000 characters',
		routing: toBody('text'),
	},
	...listFields('contact'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource, operation: ['getAll'] } },
		options: [
			{
				displayName: 'External ID',
				name: 'externalId',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'externalId' } },
			},
			{
				displayName: 'Source',
				name: 'source',
				type: 'string',
				default: '',
				routing: { send: { type: 'query', property: 'source' } },
			},
		],
	},
];
