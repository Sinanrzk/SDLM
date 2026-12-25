import { describe, it, expect, beforeEach } from 'vitest';
import { ROLES } from '../../constants/roles';
import reducer, {
    loginStart,
    loginSuccess,
    loginFailure,
    logout,
    setUser,
} from '../../store/slices/authSlice';

describe('authSlice', () => {
    const initialState = {
        user: null,
        token: null,
        isAuthenticated: false,
        loading: false,
        error: null,
    };

    beforeEach(() => {
        localStorage.clear();
    });

    it('should return the initial state when passed an unknown action', () => {
        const state = reducer(initialState, { type: 'unknown' });
        expect(state).toEqual(initialState);
    });

    // ── loginStart ──
    describe('loginStart', () => {
        it('should set loading to true and clear error', () => {
            const prevState = { ...initialState, error: 'previous error' };
            const state = reducer(prevState, loginStart());

            expect(state.loading).toBe(true);
            expect(state.error).toBeNull();
        });
    });

    // ── loginSuccess ──
    describe('loginSuccess', () => {
        it('should set user, token, and isAuthenticated', () => {
            const user = {
                id: 'user-1',
                firstName: 'John',
                lastName: 'Doe',
                email: 'john@test.com',
                globalRole: ROLES.DEVELOPER,
            };
            const state = reducer(
                initialState,
                loginSuccess({ user, accessToken: 'test-token-123' })
            );

            expect(state.loading).toBe(false);
            expect(state.isAuthenticated).toBe(true);
            expect(state.user).toEqual(user);
            expect(state.token).toBe('test-token-123');
        });

        it('should save token and user to localStorage', () => {
            const user = {
                id: 'user-1',
                firstName: 'John',
                lastName: 'Doe',
                email: 'john@test.com',
                globalRole: ROLES.DEVELOPER,
            };
            reducer(initialState, loginSuccess({ user, accessToken: 'token-abc' }));

            expect(localStorage.getItem('token')).toBe('token-abc');
            expect(JSON.parse(localStorage.getItem('user')!)).toEqual(user);
        });
    });

    // ── loginFailure ──
    describe('loginFailure', () => {
        it('should set error and stop loading', () => {
            const prevState = { ...initialState, loading: true };
            const state = reducer(prevState, loginFailure('Invalid credentials'));

            expect(state.loading).toBe(false);
            expect(state.error).toBe('Invalid credentials');
        });
    });

    // ── logout ──
    describe('logout', () => {
        it('should clear user, token, and isAuthenticated', () => {
            const loggedInState = {
                user: { id: '1', firstName: 'A', lastName: 'B', email: 'a@b.com', globalRole: 'ADMIN' },
                token: 'some-token',
                isAuthenticated: true,
                loading: false,
                error: null,
            };
            const state = reducer(loggedInState, logout());

            expect(state.user).toBeNull();
            expect(state.token).toBeNull();
            expect(state.isAuthenticated).toBe(false);
        });

        it('should remove token and user from localStorage', () => {
            localStorage.setItem('token', 'old-token');
            localStorage.setItem('user', '{"id":"1"}');

            const loggedInState = {
                user: { id: '1', firstName: 'A', lastName: 'B', email: 'a@b.com', globalRole: 'ADMIN' },
                token: 'old-token',
                isAuthenticated: true,
                loading: false,
                error: null,
            };
            reducer(loggedInState, logout());

            expect(localStorage.getItem('token')).toBeNull();
            expect(localStorage.getItem('user')).toBeNull();
        });
    });

    // ── setUser ──
    describe('setUser', () => {
        it('should update the user without changing other state', () => {
            const prevState = {
                ...initialState,
                token: 'existing-token',
                isAuthenticated: true,
            };
            const newUser = {
                id: 'user-2',
                firstName: 'Jane',
                lastName: 'Smith',
                email: 'jane@test.com',
                globalRole: 'ADMIN',
            };
            const state = reducer(prevState, setUser(newUser));

            expect(state.user).toEqual(newUser);
            expect(state.token).toBe('existing-token');
            expect(state.isAuthenticated).toBe(true);
        });

        it('should update user in localStorage', () => {
            const newUser = {
                id: 'user-3',
                firstName: 'Bob',
                lastName: 'Brown',
                email: 'bob@test.com',
                globalRole: 'DEVELOPER',
            };
            reducer(initialState, setUser(newUser));

            expect(JSON.parse(localStorage.getItem('user')!)).toEqual(newUser);
        });
    });
});
