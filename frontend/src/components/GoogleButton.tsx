import { useEffect, useRef } from 'react';

const GOOGLE_CLIENT_ID = '840076504590-v7tdndm1grlulv3sofeku0ns9m4rokeo.apps.googleusercontent.com';

// "Sign in with Google" button. Waits for Google's script if it hasn't loaded yet.
export default function GoogleButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = () => {
      if (!window.google || !ref.current) return false;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => onCredential(res.credential),
        auto_select: false,
        use_fedcm_for_prompt: false,
      });
      window.google.accounts.id.renderButton(ref.current, {
        theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 280,
      });
      return true;
    };
    if (init()) return;
    const t = setInterval(() => { if (init()) clearInterval(t); }, 200);
    return () => clearInterval(t);
  }, [onCredential]);

  return <div ref={ref} className="flex justify-center w-full min-h-[44px]" />;
}
