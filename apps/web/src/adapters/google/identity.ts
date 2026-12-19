type CredentialResponse = { credential?: string };

type GoogleIdentity = {
  accounts: {
    id: {
      initialize(options: {
        client_id: string;
        callback: (response: CredentialResponse) => void;
        nonce: string;
        ux_mode?: 'popup';
        use_fedcm_for_button?: boolean;
        itp_support?: boolean;
      }): void;
      renderButton(
        parent: HTMLElement,
        options: {
          type?: 'standard';
          theme?: 'outline' | 'filled_blue' | 'filled_black';
          size?: 'small' | 'medium' | 'large';
          text?: 'signin_with' | 'signin' | 'continue_with';
          shape?: 'rectangular' | 'pill';
          logo_alignment?: 'left' | 'center';
          width?: number;
        },
      ): void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

const SCRIPT = 'https://accounts.google.com/gsi/client';
let loading: Promise<GoogleIdentity> | null = null;

export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => (window.google ? resolve(window.google) : reject(new Error('gsi')));
    script.onerror = () => {
      loading = null;
      reject(new Error('gsi'));
    };
    document.head.append(script);
  });
  return loading;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export type GoogleCredential = { token: string; nonce: string };

let setup: Promise<void> | null = null;
let handler: ((credential: GoogleCredential) => void) | null = null;

function initializeOnce(google: GoogleIdentity, clientId: string): Promise<void> {
  setup ??= (async () => {
    const nonce = crypto.randomUUID();
    google.accounts.id.initialize({
      client_id: clientId,
      nonce: await sha256Hex(nonce),
      ux_mode: 'popup',
      use_fedcm_for_button: true,
      itp_support: true,
      callback: (response) => {
        if (response.credential) handler?.({ token: response.credential, nonce });
      },
    });
  })();
  return setup;
}

export async function renderGoogleButton(
  parent: HTMLElement,
  clientId: string,
  width: number | undefined,
  text: 'signin' | 'signin_with',
  onCredential: (credential: GoogleCredential) => void,
): Promise<void> {
  const google = await loadGoogleIdentity();
  await initializeOnce(google, clientId);
  handler = onCredential;
  google.accounts.id.renderButton(parent, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text,
    shape: 'pill',
    logo_alignment: 'left',
    ...(width ? { width } : {}),
  });
}
