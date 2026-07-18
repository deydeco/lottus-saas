import React from 'react';
import SectionForm from '@/Components/SectionForm';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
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

export default function ResetPassword({ token, email }) {
  const { t } = useTranslation();
  const { data, setData, post, processing, errors, reset } = useForm({
    token: token,
    email: email,
    password: '',
    password_confirmation: '',
  });

  let logo;
  try {
    logo = new URL('../../../img/logo_lottus.png', import.meta.url).href;
  } catch {
    logo = '../img/logo_lottus.png';
  }

  const submit = event => {
    event.preventDefault();
    post(route('password.store'), {
      onFinish: () => reset('password', 'password_confirmation'),
    });
  };

  return (
    <GuestLayout>
      <Head title={t("Reset Password")} />
      <SectionForm id="reset-password-form" title={t("Reset Password")} className='!max-w-[360px]'>
        <form onSubmit={submit}>
          <div className='flex lg:hidden justify-center pb-8 -mt-4'>
            <Link href="/">
              <img src={logo} className="w-[96px] h-[96px]" alt="logo Lottus" />
            </Link>
          </div>
          <div>
            <InputLabel htmlFor="email" value={t("Email")} />
            <TextInput
              id="email"
              type="email"
              name="email"
              value={data.email}
              className="mt-1 block w-full"
              autoComplete="username"
              onChange={e => setData('email', e.target.value)}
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
              isFocused={true}
              onChange={e => setData('password', e.target.value)}
            />
            <InputError message={errors.password && t(errors.password)} className="mt-2" />
          </div>
          <div className="mt-4">
            <InputLabel
              htmlFor="password_confirmation"
              value={t("Confirm Password")}
            />
            <TextInput
              type="password"
              id="password_confirmation"
              name="password_confirmation"
              value={data.password_confirmation}
              className="mt-1 block w-full"
              autoComplete="new-password"
              onChange={e =>
                setData('password_confirmation', e.target.value)
              }
            />
            <InputError
              message={errors.password_confirmation && t(errors.password_confirmation)}
              className="mt-2"
            />
          </div>
          <div className="mt-4 flex items-center justify-center">
            <PrimaryButton className="ms-4 !bg-blue-900" disabled={processing}>
              {t("Reset Password")}
            </PrimaryButton>
          </div>
        </form>
        <div className='flex justify-center mt-8 -mb-4'>
          <Link
            href={route('login')}
            className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            {t("I want to log in!")}
          </Link>
        </div>
      </SectionForm>
    </GuestLayout>
  );
}

ResetPassword.propTypes = {
  token: PropTypes.string.isRequired,
  email: PropTypes.string.isRequired,
};
