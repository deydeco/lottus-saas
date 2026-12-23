import React from 'react';
import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import Alert from '@/Components/Alert';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import SocialButton from '@/Components/SocialButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useTranslation } from '../../TranslationContext';
import PropTypes from 'prop-types';

// Safely define the "route" function if it is not already available (fixes no-undef error)
const route = window.route
    ? window.route
    : (...args) => {
        if (typeof window.route === 'function') {
            return window.route(...args);
        }
        throw new Error('route helper is not defined');
    };

export default function Login({ status, canResetPassword }) {
  const { t } = useTranslation();

  let APP_URL = import.meta.env.VITE_ASSET_URL
    || import.meta.env.APP_URL
    || (typeof window !== "undefined" && window.APP_URL)
    || 'https://lottus-saas-3.onrender.com'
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
    email: '',
    password: '',
    remember: false,
  });

  const submit = (event) => {
    event.preventDefault();

    post(route('login'), {
      onFinish: () => reset('password'),
    });
  };

  let logo;
  try {
    logo = new URL('../../../img/logo_lottus.png', import.meta.url).href;
  } catch {
    logo = '../img/logo_lottus.png';
  }

  return (
    <GuestLayout>
      <Head title={t("Login")} />
      {status && (
        <Alert className="mb-4 absolute top-5 right-5" typeTitle="success" title={t("Successfully completed")}>
          {t(status)}
        </Alert>
      )}

      <div id="login-form" className='flex-auto bg-opacity-90 max-w-[360px] px-8 pt-auto pb-16 rounded-md items-center ms:items-center justify-center  shadow-blue-100 shadow-inner bg-white'>

        <form onSubmit={submit}>
          <div className='flex justify-center pb-8'>
            <Link href="/">
              <img src={logo} className="w-[96px] h-[96px] block" alt="logo Lottus" />
            </Link>
          </div>
          <div>
            <InputLabel htmlFor="email" value={t("Email")} className="!font-bold text-[16px]" />

            <TextInput
              id="email"
              type="email"
              name="email"
              value={data.email}
              className="mt-1 block w-full"
              autoComplete="username"
              isFocused={true}
              onChange={e => setData('email', e.target.value)}
            />

            <InputError message={errors.email && t(errors.email)} className="mt-2" />
          </div>

          <div className="mt-4 flex-auto justify-between">
            <InputLabel htmlFor="password" value={t("Password")} className="!font-bold text-[16px]" />

            <TextInput
              id="password"
              type="password"
              name="password"
              value={data.password}
              className="mt-1 block w-full"
              autoComplete="current-password"
              onChange={e => setData('password', e.target.value)}
            />

            <InputError message={errors.password && t(errors.password)} className="mt-2" />
            {canResetPassword && (
              <div id="forgot-pass" className='mt-4 flex justify-end'>
                <Link
                  href={route('password.request')}
                  className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                  {t("Forgot your password?")}
                </Link>
              </div>
            )}
          </div>

          <div className="mt-4 block">
            <label className="flex items-center">
              <Checkbox
                name="remember"
                checked={data.remember}
                onChange={e => setData('remember', e.target.checked)}
              />
              <span className="ms-2 text-sm text-gray-600">
                {t("Remember me")}
              </span>
            </label>
          </div>

          <div className="mt-4 flex items-center justify-center">
            <PrimaryButton className="ms-4 !bg-blue-900" disabled={processing}>
              {t("Login")}
            </PrimaryButton>
          </div>
        </form>

        <div id="register-now" className='pt-8'>
          {t("Don't have an account yet?")} &nbsp;
          <Link
            href={route('register')}
            className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            {t("Register now")}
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

      </div>
    </GuestLayout>
  );
}

Login.propTypes = {
  status: PropTypes.string,
  canResetPassword: PropTypes.bool,
};
