import type {
	IDataObject,
	IHookFunctions,
	IHttpRequestMethods,
	ILoadOptionsFunctions,
	INodePropertyOptions,
} from 'n8n-workflow';

export const QUO_BASE_URL = 'https://api.quo.com';

// Quo has no default version, so every request must name one.
export const QUO_HEADERS = { 'Quo-Api-Version': '2026-03-30' };

export async function quoApiRequest(
	this: IHookFunctions | ILoadOptionsFunctions,
	method: IHttpRequestMethods,
	path: string,
	options: { qs?: IDataObject; body?: IDataObject } = {},
): Promise<IDataObject> {
	return (await this.helpers.httpRequestWithAuthentication.call(this, 'quoApi', {
		method,
		url: `${QUO_BASE_URL}${path}`,
		headers: QUO_HEADERS,
		json: true,
		...options,
	})) as IDataObject;
}

export async function getPhoneNumbers(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const options: INodePropertyOptions[] = [];
	let after: string | null = null;

	do {
		const qs: IDataObject = { limit: 50, ...(after ? { after } : {}) };
		const page = await quoApiRequest.call(this, 'GET', '/phone-numbers', { qs });
		for (const number of page.data as IDataObject[]) {
			options.push({
				name: `${number.name} (${number.formattedNumber ?? number.phoneNumber})`,
				value: number.id as string,
			});
		}
		after = page.nextCursor as string | null;
	} while (after);

	return options;
}
