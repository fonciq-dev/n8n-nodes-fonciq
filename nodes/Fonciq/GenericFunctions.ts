import { randomUUID } from 'node:crypto';

import type {
	IExecuteFunctions,
	ILoadOptionsFunctions,
	IPollFunctions,
	IHttpRequestMethods,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export const API_BASE = 'https://api.fonciq.ca';

type FonciqContext = IExecuteFunctions | IPollFunctions | ILoadOptionsFunctions;

export async function fonciqApiRequest(
	this: FonciqContext,
	method: IHttpRequestMethods,
	path: string,
	body?: Record<string, unknown>,
	qs?: Record<string, string | number | boolean | undefined>,
	extraHeaders?: Record<string, string>,
): Promise<unknown> {
	const options = {
		method,
		url: `${API_BASE}${path}`,
		json: true,
		qs,
		body,
		headers: {
			Accept: 'application/json',
			...extraHeaders,
		},
	};

	try {
		return await this.helpers.httpRequestWithAuthentication.call(this, 'fonciqApi', options);
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

export function newIdempotencyKey(): string {
	return randomUUID();
}
