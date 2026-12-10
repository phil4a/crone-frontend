/** A bounded, process-local cache; backend failures are never cached as missing content. */
export function createContentExistenceCheck(
	lookup: (slug: string) => Promise<boolean | null>,
	now: () => number = Date.now
) {
	const cache = new Map<string, { exists: boolean; expires: number }>();
	const pending = new Map<string, Promise<boolean | null>>();
	return async (slug: string): Promise<boolean | null> => {
		const cached = cache.get(slug);
		if (cached && cached.expires > now()) return cached.exists;
		cache.delete(slug);
		const active = pending.get(slug);
		if (active) return active;
		const request = Promise.resolve()
			.then(() => lookup(slug))
			.catch(() => null)
			.then(exists => {
				if (exists !== null) {
					if (cache.size >= 256) cache.delete(cache.keys().next().value!);
					cache.set(slug, { exists, expires: now() + (exists ? 60_000 : 10_000) });
				}
				return exists;
			})
			.finally(() => pending.delete(slug));
		pending.set(slug, request);
		return request;
	};
}
