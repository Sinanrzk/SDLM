import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';

// We need to test the interceptors, so we import the configured api instance
// But first, we need to mock import.meta.env
vi.stubEnv('VITE_API_URL', 'http://localhost:5000');

describe('API Service', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('should create an axios instance with the correct baseURL', async () => {
        // Re-import to get fresh instance
        const { default: api } = await import('../../services/api');
        expect(api.defaults.baseURL).toContain('/api');
    });

    it('should set Content-Type to application/json', async () => {
        const { default: api } = await import('../../services/api');
        expect(api.defaults.headers['Content-Type']).toBe('application/json');
    });

    it('should attach Authorization header when token exists in localStorage', async () => {
        localStorage.setItem('token', 'test-bearer-token');

        const { default: api } = await import('../../services/api');

        // Get the request interceptor and test it
        const requestInterceptors = (api.interceptors.request as any).handlers;
        expect(requestInterceptors.length).toBeGreaterThan(0);

        // Simulate a config object passing through the interceptor
        const mockConfig = {
            headers: {
                set: vi.fn(),
                get: vi.fn(),
                has: vi.fn(),
                delete: vi.fn(),
                Authorization: undefined as string | undefined,
            },
        };

        // Find the fulfilled handler
        const fulfilledHandler = requestInterceptors[0]?.fulfilled;
        if (fulfilledHandler) {
            const result = fulfilledHandler(mockConfig);
            expect(result.headers.Authorization).toBe('Bearer test-bearer-token');
        }
    });

    it('should not attach Authorization header when no token exists', async () => {
        // No token in localStorage
        const { default: api } = await import('../../services/api');

        const requestInterceptors = (api.interceptors.request as any).handlers;
        const mockConfig = {
            headers: {
                set: vi.fn(),
                get: vi.fn(),
                has: vi.fn(),
                delete: vi.fn(),
                Authorization: undefined as string | undefined,
            },
        };

        const fulfilledHandler = requestInterceptors[0]?.fulfilled;
        if (fulfilledHandler) {
            const result = fulfilledHandler(mockConfig);
            expect(result.headers.Authorization).toBeUndefined();
        }
    });
});
