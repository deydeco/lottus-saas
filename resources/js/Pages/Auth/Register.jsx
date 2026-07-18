import React from 'react';
import SectionForm from '@/Components/SectionForm';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import SocialButton from '@/Components/SocialButton';
import InputError from '@/Components/InputError';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useTranslation } from '../../TranslationContext';

// Safely define the "route" function if it is not already available (fixes no-undef error)
const route = window.route
    ? window.route
    : (...args) => {
          if (typeof window.route === 'function') {
              return window.route(...args);
          }
          throw new Error('route helper is not defined');
      };

export default function Register() {
  const { t } = useTranslation();
  let logo;
  try {
    logo = new URL('../../../img/logo_lottus.png', import.meta.url).href;
  } catch {
    logo = '../img/logo_lottus.png';
  }

  let APP_URL = import.meta.env.VITE_ASSET_URL
    || import.meta.env.APP_URL
    || (typeof window !== "undefined" && window.APP_URL)
    || 'http://localhost:8000';

  const GOOGLE_AUTH_URL = `${APP_URL}/auth/google/redirect`;
  const MICROSOFT_AUTH_URL = `${APP_URL}/auth/microsoft/redirect`;
  const FACEBOOK_AUTH_URL = `${APP_URL}/auth/facebook/redirect`;

  const handleGoogleLogin = () => {
    window.location.href = GOOGLE_AUTH_URL;
  };
  const handleMicrosoftLogin = () => {
    window.location.href = MICROSOFT_AUTH_URL;
  };
  const handleFacebookLogin = () => {
    window.location.href = FACEBOOK_AUTH_URL;
  };


  const { data, setData, post, processing, errors, reset } = useForm({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  });

  const submit = (e) => {
    e.preventDefault();

    post(route('register'), {
      onFinish: () => reset('password', 'password_confirmation'),
    });
  };

  return (
    <GuestLayout>
      <Head title={t("Register")} />
      <SectionForm id="register-form" title={t("Register")} className='!max-w-[360px]'>
        <form onSubmit={submit}>
          <div className='flex justify-center pb-8 -mt-4'>
            <Link href="/">
              <img src={logo} className="w-[96px] h-[96px]" alt="logo Lottus" />
            </Link>
          </div>
          <div>
            <InputLabel htmlFor="name" value={t("Name")} />

            <TextInput
              id="name"
              name="name"
              value={data.name}
              className="mt-1 block w-full"
              autoComplete="name"
              isFocused={true}
              onChange={(e) => setData('name', e.target.value)}
              required
            />
            <InputError message={errors.name && t(errors.name)} className="mt-2" />
          </div>

          <div className="mt-4">
            <InputLabel htmlFor="email" value={t("Email")} />

            <TextInput
              id="email"
              type="email"
              name="email"
              value={data.email}
              className="mt-1 block w-full"
              autoComplete="username"
              onChange={(e) => setData('email', e.target.value)}
              required
            />
            <InputError message={errors.email && t(errors.email)} className="mt-2" />
          </div>

          <div className="mt-4">
            <InputLabel htmlFor="password" value={t("Password")} />

            <TextInput
              id="password"
              type="password"
              name="password"
              value={data.password}
              className="mt-1 block w-full"
              autoComplete="new-password"
              onChange={(e) => setData('password', e.target.value)}
              required
            />
            <InputError message={errors.password && t(errors.password)} className="mt-2" />
          </div>

          <div className="mt-4">
            <InputLabel
              htmlFor="password_confirmation"
              value={t("Confirm Password")}
            />

            <TextInput
              id="password_confirmation"
              type="password"
              name="password_confirmation"
              value={data.password_confirmation}
              className="mt-1 block w-full"
              autoComplete="new-password"
              onChange={(e) =>
                setData('password_confirmation', e.target.value)
              }
              required
            />
            <InputError message={errors.password_confirmation && t(errors.password_confirmation)} className="mt-2" />

          </div>

          <div className="mt-4 flex flex-col items-center center">
            <PrimaryButton className="!bg-blue-900" disabled={processing}>
              {t("Register")}
            </PrimaryButton>

            <Link
              href={route('login')}
              className="mt-4 rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              {t("Already registered?")}
            </Link>
          </div>
          <div id="or-register" className='pt-8'>
            <div className="flex justify-center items-center">
              <div className="line-social-login bg-gray-300 w-[48px] h-0.5 mx-2" />
              {t("Or sign in with")}
              <div className="line-social-login bg-gray-300 w-[48px] h-0.5 mx-2" />
            </div>

            <div id="social-login-button" className='mt-4 -ms-4 '>
              <SocialButton onClick={handleGoogleLogin} image="google" className="mb-2 ms-2 min-w-[100%] text-[14px] justify-center !bg-blue-500" disabled={processing}>
                Google
              </SocialButton>
              <SocialButton onClick={handleMicrosoftLogin} image="microsoft" className="mb-2 ms-2 min-w-[100%] text-[14px] justify-center !bg-black" disabled={processing}>
                Microsoft
              </SocialButton>
              <SocialButton onClick={handleFacebookLogin} image="facebook" className="ms-2 min-w-[100%] text-[14px] justify-center !bg-blue-900" disabled={processing}>
                Facebook
              </SocialButton>
            </div>

            <div id="terms" className='mt-4 text-[12px] text-center'>
              {t("By signing in you accept the")} &nbsp;
              <Link href={route('privacity')}
                className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
                {t("Terms of Use and acknowledge the Privacy Statement and Cookie Policy")}.
              </Link>
            </div>
          </div>
        </form>
      </SectionForm>
    </GuestLayout>
  );
}
