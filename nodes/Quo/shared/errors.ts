import {
	NodeApiError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IN8nHttpFullResponse,
	type INodeExecutionData,
	type JsonObject,
} from 'n8n-workflow';

/** Turns Quo's error body into one readable message, such as "User Opted Out: ...". */
export function describeQuoError(
	statusCode: number,
	body: unknown,
): { message: string; description?: string } {
	const { title, message, errors, trace } = (body ?? {}) as {
		title?: string;
		message?: string;
		errors?: Array<{ path?: string; message?: string }>;
		trace?: string;
	};

	const details = (errors ?? []).map((e) => [e.path, e.message].filter(Boolean).join(': '));
	if (statusCode === 429) {
		details.push('Quo allows 10 requests per second. Use Batching under Request Options.');
	}
	if (trace) details.push(`Quo trace ID: ${trace}`);

	return {
		message: [title, message].filter(Boolean).join(': ') || `Quo returned HTTP ${statusCode}`,
		description: details.join('\n') || undefined,
	};
}

export async function throwQuoError(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (response.statusCode < 400) return items;
	throw new NodeApiError(this.getNode(), (response.body ?? {}) as IDataObject as JsonObject, {
		...describeQuoError(response.statusCode, response.body),
		httpCode: String(response.statusCode),
		itemIndex: this.getItemIndex(),
	});
}
