import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type IHookFunctions,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookFunctions,
	type IWebhookResponseData,
	type JsonObject,
} from 'n8n-workflow';
import { getPhoneNumbers, quoApiRequest } from '../Quo/shared/api';
import { quoEvents } from './events';
import { isOptOutKeyword } from './optOut';
import { isValidSignature } from './signature';

function wantedResourceIds(context: IHookFunctions): string[] {
	const ids = context.getNodeParameter('options.phoneNumberIds', []) as string[];
	return ids.length ? ids : ['*'];
}

const sameSet = (a: string[], b: string[]) =>
	a.length === b.length && [...a].sort().join() === [...b].sort().join();

async function deleteWebhook(context: IHookFunctions): Promise<void> {
	const stored = context.getWorkflowStaticData('node');
	if (stored.webhookId) {
		try {
			await quoApiRequest.call(
				context,
				'DELETE',
				`/webhooks/${encodeURIComponent(stored.webhookId as string)}`,
			);
		} catch (error) {
			// Already gone in Quo is what we wanted.
			if (!isNotFound(error)) {
				throw new NodeApiError(context.getNode(), error as JsonObject);
			}
		}
	}
	delete stored.webhookId;
	delete stored.signingSecret;
}

function isNotFound(error: unknown): boolean {
	const { httpCode, statusCode, response } = error as {
		httpCode?: string;
		statusCode?: number;
		response?: { status?: number };
	};
	return [httpCode, statusCode, response?.status].some((code) => Number(code) === 404);
}

export class QuoTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Quo Trigger',
		name: 'quoTrigger',
		icon: { light: 'file:../../icons/quo.svg', dark: 'file:../../icons/quo.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{ $parameter["events"].join(", ") }}',
		description:
			'Starts a workflow on a missed call, text or other event in Quo (formerly OpenPhone)',
		defaults: { name: 'Quo Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'quoApi', required: true }],
		webhooks: [
			{ name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'webhook' },
		],
		properties: [
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				options: quoEvents,
				default: ['call.missed'],
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Quo Number Names or IDs',
						name: 'phoneNumberIds',
						type: 'multiOptions',
						typeOptions: { loadOptionsMethod: 'getPhoneNumbers' },
						default: [],
						description:
							'Limit call and text events to these numbers. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
					},
				],
			},
		],
	};

	methods = { loadOptions: { getPhoneNumbers } };

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const stored = this.getWorkflowStaticData('node');
				if (!stored.webhookId || !stored.signingSecret) return false;

				let webhook: IDataObject;
				try {
					const response = await quoApiRequest.call(
						this,
						'GET',
						`/webhooks/${encodeURIComponent(stored.webhookId as string)}`,
					);
					webhook = response.data as IDataObject;
				} catch (error) {
					if (isNotFound(error)) return false;
					throw new NodeApiError(this.getNode(), error as JsonObject);
				}

				const current =
					webhook.url === this.getNodeWebhookUrl('default') &&
					webhook.status === 'enabled' &&
					sameSet(webhook.events as string[], this.getNodeParameter('events') as string[]) &&
					sameSet(webhook.resourceIds as string[], wantedResourceIds(this));

				// The settings changed, so replace it instead of leaving two behind.
				if (!current) await deleteWebhook(this);
				return current;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const response = await quoApiRequest.call(this, 'POST', '/webhooks', {
					body: {
						url: this.getNodeWebhookUrl('default'),
						events: this.getNodeParameter('events') as string[],
						resourceIds: wantedResourceIds(this),
						label: 'n8n',
					},
				});
				const webhook = response.data as IDataObject;

				// Quo returns the signing secret only here, never when reading a webhook.
				const stored = this.getWorkflowStaticData('node');
				stored.webhookId = webhook.id;
				stored.signingSecret = webhook.key;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				await deleteWebhook(this);
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const headers = this.getHeaderData() as Record<string, string | undefined>;
		const { signingSecret } = this.getWorkflowStaticData('node');
		const deliveryId = headers['webhook-id'];

		const valid = isValidSignature(
			{
				id: deliveryId,
				timestamp: headers['webhook-timestamp'],
				signatures: headers['webhook-signature'],
				rawBody: this.getRequestObject().rawBody,
			},
			signingSecret as string | undefined,
		);
		if (!valid) {
			this.getResponseObject().status(401).send('Invalid signature').end();
			return { noWebhookResponse: true };
		}

		const event = this.getBodyData();
		const item: IDataObject = { ...event, deliveryId };
		if (event.type === 'message.received') {
			const { resource } = event.data as { resource?: { text?: string } };
			item.isOptOut = isOptOutKeyword(resource?.text);
		}
		return { workflowData: [this.helpers.returnJsonArray(item)] };
	}
}
