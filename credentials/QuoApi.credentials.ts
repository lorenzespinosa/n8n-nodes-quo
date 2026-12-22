import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class QuoApi implements ICredentialType {
	name = 'quoApi';

	displayName = 'Quo API';

	icon: Icon = { light: 'file:../icons/quo.svg', dark: 'file:../icons/quo.dark.svg' };

	documentationUrl = 'https://github.com/lorenzespinosa/n8n-nodes-quo#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Create one in the API settings of your Quo workspace',
		},
	];

	// Quo expects the bare key, without a "Bearer" prefix.
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.quo.com',
			url: '/phone-numbers',
			qs: { limit: 1 },
			headers: { 'Quo-Api-Version': '2026-03-30' },
		},
	};
}
