import { GraphQLClient } from 'graphql-request';

import { resolveWordpressGraphqlEndpoint } from './wordpress-endpoint';

const RETRY_DELAYS_MS = [300, 1_000, 2_500];

async function fetchWithRetry(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
	for (let attempt = 0; ; attempt++) {
		try {
			const response = await globalThis.fetch(input, init);
			const shouldRetry = response.status === 429 || response.status >= 500;
			if (!shouldRetry || attempt >= RETRY_DELAYS_MS.length) return response;
			await response.body?.cancel();
		} catch (error) {
			if (attempt >= RETRY_DELAYS_MS.length) throw error;
		}

		console.warn(`[graphql] request failed; retry ${attempt + 1}/${RETRY_DELAYS_MS.length}`);
		await new Promise(resolve => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
	}
}

function getEndpoint(): string {
	if (typeof window !== 'undefined') {
		return `${window.location.origin}/api/graphql`;
	}

	const { endpoint, source } = resolveWordpressGraphqlEndpoint();
	console.log(`[graphql] server endpoint: ${endpoint} (source: ${source})`);
	return endpoint;
}

const endpoint = getEndpoint();

export const client = new GraphQLClient(endpoint, { fetch: fetchWithRetry });

export const fetcher = <TData, TVariables extends object = Record<string, never>>(
	query: string,
	variables?: TVariables,
	headers?: HeadersInit
) => {
	return async (): Promise<TData> => {
		try {
			const response = await client.rawRequest<TData, TVariables>(query, variables, headers);
			return response.data;
		} catch (err) {
			console.error('[graphql] request failed:', err);
			throw err;
		}
	};
};
