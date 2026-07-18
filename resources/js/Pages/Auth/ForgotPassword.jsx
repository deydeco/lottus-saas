import React from 'react';
import SectionForm from '@/Components/SectionForm';
import Alert from '@/Components/Alert';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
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

export default function ForgotPassword({ status }) {
  const { t } = useTranslation();
  const { data, setData, post, processing, errors } = useForm({
    email: '',
  });

  let logo;
  try {
    logo = new URL('../../../img/logo_lottus.png', import.meta.url).href;
  } catch {
    logo = '../img/logo_lottus.png';
  }

  const submit = (event) => {
    event.preventDefault();
    post(route('password.email'));
  };

  return (
    <GuestLayout>
      <Head title={t("Forgot Password")} />
      <div>
        {status && (
          <Alert className="mb-4 absolute top-5 right-5" typeTitle="success" title={t("Email sent successfully")}>
            {t(status)}
          </Alert>
        )}
        <SectionForm id="forgot-password-form" title={t("Forgot Password")} className='!max-w-[360px]'>
          <Alert className="mb-4">
            {t("Please enter your email address and we will email you a password reset link that will allow you to choose a new one")}.
          </Alert>
          <div>
            <form onSubmit={submit}>
              <div className='flex lg:hidden justify-center pb-8 -mt-4'>
                <Link href="/">
                  <img src={logo} className="w-[96px] h-[96px] block lg:hidden" alt="logo Lottus" />
                </Link>
              </div>
              <TextInput
                id="email"
                type="email"
                name="email"
                placeholder={t("Email")}
                value={data.email}
                className="mt-1 block w-full"
                isFocused={true}
                onChange={(e) => setData('email', e.target.value)}
              />

              <InputError message={errors.email && t(errors.email)} className="mt-2" />

              <div className="mt-4 flex items-center justify-center">
                <PrimaryButton className="!bg-blue-900" disabled={processing}>
                  <FontAwesomeIcon icon="envelope" className="me-2" />
                  {t("Email Password Reset Link")}
                </PrimaryButton>
              </div>
            </form>
            <div className='flex justify-center mt-8 -mb-4'>
              <Link
                href={route('login')}
                className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                {t("Already registered?")}
              </Link>
            </div>
          </div>
        </SectionForm>
      </div>
    </GuestLayout>
  );
}

ForgotPassword.propTypes = {
  status: PropTypes.string,
};
