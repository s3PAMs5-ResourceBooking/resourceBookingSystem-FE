import { WebStorageStateStore } from 'oidc-client-ts';

export const oidcConfig = {
 authority: import.meta.env.VITE_OIDC_AUTHORITY,
client_id: import.meta.env.VITE_OIDC_CLIENT_ID,
redirect_uri: `${window.location.origin}/`,
post_logout_redirect_uri: `${window.location.origin}/`,

  response_type: 'code',
  scope: 'openid profile email',
  automaticSilentRenew: true,

  userStore: new WebStorageStateStore({
    store: window.sessionStorage,
  }),

  onSigninCallback: () => {
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname
    );
  },
};