import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { CACHE_PREFIX, registerServiceWorker } from '@/lib/pwa';

function stubServiceWorker(registrations: Array<{ unregister: () => Promise<boolean> }> = []) {
  const register = vi.fn().mockResolvedValue({});
  const getRegistrations = vi.fn().mockResolvedValue(registrations);
  vi.stubGlobal('navigator', { serviceWorker: { register, getRegistrations } });
  return { register, getRegistrations };
}

function stubCaches(names: string[]) {
  const deleteCache = vi.fn().mockResolvedValue(true);
  vi.stubGlobal('caches', { keys: vi.fn().mockResolvedValue(names), delete: deleteCache });
  return { deleteCache };
}

describe('registerServiceWorker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('registers the worker in production and leaves existing ones alone', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const unregister = vi.fn().mockResolvedValue(true);
    const { register, getRegistrations } = stubServiceWorker([{ unregister }]);
    stubCaches(['sommething-v6']);

    registerServiceWorker();

    expect(register).toHaveBeenCalledWith('/sw.js');
    expect(getRegistrations).not.toHaveBeenCalled();
    expect(unregister).not.toHaveBeenCalled();
  });

  it('does not register in development and unregisters every worker', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const first = vi.fn().mockResolvedValue(true);
    const second = vi.fn().mockResolvedValue(true);
    const { register } = stubServiceWorker([{ unregister: first }, { unregister: second }]);
    stubCaches([]);

    registerServiceWorker();

    await vi.waitFor(() => expect(second).toHaveBeenCalled());
    expect(register).not.toHaveBeenCalled();
    expect(first).toHaveBeenCalled();
  });

  it('deletes only the app’s caches in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    stubServiceWorker();
    const { deleteCache } = stubCaches(['sommething-v6', 'sommething-v5', 'other-app-cache']);

    registerServiceWorker();

    await vi.waitFor(() => expect(deleteCache).toHaveBeenCalledTimes(2));
    expect(deleteCache).toHaveBeenCalledWith('sommething-v6');
    expect(deleteCache).toHaveBeenCalledWith('sommething-v5');
    expect(deleteCache).not.toHaveBeenCalledWith('other-app-cache');
  });

  it('does nothing when the browser has no service worker support', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubGlobal('navigator', {});

    expect(() => registerServiceWorker()).not.toThrow();
  });

  it('uses the same cache name prefix as the service worker script', () => {
    const script = readFileSync('public/sw.js', 'utf8');
    const cacheName = script.match(/CACHE_NAME\s*=\s*'([^']+)'/)?.[1];

    expect(cacheName).toBeDefined();
    expect(cacheName?.startsWith(CACHE_PREFIX)).toBe(true);
  });
});
