import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { callDescription } from './resources/call';
import { contactDescription } from './resources/contact';
import { messageDescription } from './resources/message';
import { phoneNumberDescription } from './resources/phoneNumber';
import { getPhoneNumbers, QUO_BASE_URL, QUO_HEADERS } from './shared/api';

export class Quo implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Quo',
		name: 'quo',
		icon: { light: 'file:../../icons/quo.svg', dark: 'file:../../icons/quo.dark.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Send texts, read calls and manage contacts in Quo (formerly OpenPhone)',
		defaults: { name: 'Quo' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'quoApi', required: true }],
		// Errors are raised by throwQuoError, so that Quo's own explanation is kept.
		requestDefaults: {
			baseURL: QUO_BASE_URL,
			headers: QUO_HEADERS,
			ignoreHttpStatusErrors: true,
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Call', value: 'call' },
					{ name: 'Contact', value: 'contact' },
					{ name: 'Message', value: 'message' },
					{ name: 'Phone Number', value: 'phoneNumber' },
				],
				default: 'message',
			},
			...callDescription,
			...contactDescription,
			...messageDescription,
			...phoneNumberDescription,
		],
	};

	methods = { loadOptions: { getPhoneNumbers } };
}
