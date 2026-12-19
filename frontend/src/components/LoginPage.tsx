import { useEffect, useRef } from 'react';
import mtlLogo from '../assets/mtl-light.webp';
import Footer from './Footer';

const GOOGLE_CLIENT_ID = '840076504590-v7tdndm1grlulv3sofeku0ns9m4rokeo.apps.googleusercontent.com';

interface Props {
  onCredential: (credential: string) => void;
  error?: string;
}

export default function LoginPage({ onCredential, error }: Props) {
  const btnRef = useRef<HTMLDivElement>(null);

  const initGIS = (cb: (credential: string) => void) => {
    if (!window.google || !btnRef.current) return;
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (res) => cb(res.credential),
      auto_select: false,
      use_fedcm_for_prompt: false,
    });
    window.google.accounts.id.renderButton(btnRef.current, {
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'pill',
      width: 280,
    });
  };

  useEffect(() => { initGIS(onCredential); }, [onCredential]);

  useEffect(() => {
    if (window.google) return;
    const t = setInterval(() => {
      if (window.google) { initGIS(onCredential); clearInterval(t); }
    }, 200);
    return () => clearInterval(t);
  }, [onCredential]);

  return (
    <div className="min-h-screen bg-[#eef7f4] flex flex-col relative overflow-hidden">
      <div className="relative flex-1 flex items-center justify-center px-4">
        <div className="w-full max-w-sm flex flex-col items-center gap-10">
          {/* Brand */}
          <div className="flex flex-col items-center gap-4 text-center">
            <img src={mtlLogo} alt="Midlands Tech Leaders" className="w-40 h-40 rounded-full shadow-[0_20px_60px_rgba(18,32,44,0.10)]" />
            <p className="font-display text-sm tracking-wide text-violet-400 font-semibold">
              Run by the community, for the community
            </p>
          </div>

          {/* Sign-in card */}
          <div className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col items-center gap-6 shadow-2xl shadow-slate-900/10">
            <div className="text-center">
              <p className="font-display text-base font-bold text-zinc-200 tracking-wide">Member sign-in</p>
              <p className="text-xs text-zinc-500 mt-1">Access is restricted to approved members</p>
            </div>

            <div ref={btnRef} className="flex justify-center w-full min-h-[44px]" />

            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 text-center">{error}</p>
            )}

            <p className="text-xs text-zinc-600 text-center leading-relaxed">
              New account? You'll be reviewed by the admin before gaining access.
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
