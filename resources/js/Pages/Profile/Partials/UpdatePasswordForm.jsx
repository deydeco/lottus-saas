import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { useForm } from '@inertiajs/react';
import { useTranslation } from '../../../TranslationContext';

export default function UpdatePasswordForm({ className = '' }) {
  const { t } = useTranslation();
  const passwordInput = useRef();
  const currentPasswordInput = useRef();

  const {
    data,
    setData,
    errors,
    put,
    reset,
    processing,
    recentlySuccessful,
  } = useForm({
    current_password: '',
    password: '',
    password_confirmation: '',
  });

  const updatePassword = (e) => {
    e.preventDefault();

    // Use window.route if available, otherwise just use plain string route name
    const routeFn =
      typeof window !== 'undefined' && typeof window.route === 'function'
        ? window.route
        : (name) => name;

    put(routeFn('password.update'), {
      preserveScroll: true,
      onSuccess: () => reset(),
      onError: (errors) => {
        if (errors.password) {
          reset('password', 'password_confirmation');
          if (passwordInput.current) {
            passwordInput.current.focus();
          }
        }
        if (errors.current_password) {
          reset('current_password');
          if (currentPasswordInput.current) {
            currentPasswordInput.current.focus();
          }
        }
      },
    });
  };

  return (
    <section className={className}>
      <header>
        <h2 className="text-lg font-medium text-gray-900">
          {t("Update Password")}
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          {t("Ensure your account is using a long, random password to stay secure")}.
        </p>
      </header>
      <form onSubmit={updatePassword} className="mt-6 space-y-6">
        <div>
          <InputLabel
            htmlFor="current_password"
            value={t("Current Password")}
          />
          <TextInput
            id="current_password"
            ref={currentPasswordInput}
            value={data.current_password}
            onChange={(e) =>
              setData('current_password', e.target.value)
            }
            type="password"
            className="mt-1 block w-full"
            autoComplete="current-password"
          />
          <InputError
            message={t(errors.current_password)}
            className="mt-2"
          />
        </div>
        <div>
          <InputLabel htmlFor="password" value={t("New Password")} />
          <TextInput
            id="password"
            ref={passwordInput}
            value={data.password}
            onChange={(e) => setData('password', e.target.value)}
            type="password"
            className="mt-1 block w-full"
            autoComplete="new-password"
          />
          <InputError message={t(errors.password)} className="mt-2" />
        </div>
        <div>
          <InputLabel
            htmlFor="password_confirmation"
            value={t("Confirm Password")}
          />
          <TextInput
            id="password_confirmation"
            value={data.password_confirmation}
            onChange={(e) =>
              setData('password_confirmation', e.target.value)
            }
            type="password"
            className="mt-1 block w-full"
            autoComplete="new-password"
          />
          <InputError
            message={t(errors.password_confirmation)}
            className="mt-2"
          />
        </div>
        <div className="flex items-center gap-4">
          <PrimaryButton className='!bg-blue-900' disabled={processing}>{t("Save")}</PrimaryButton>
          <Transition
            show={recentlySuccessful}
            enter="transition ease-in-out"
            enterFrom="opacity-0"
            leave="transition ease-in-out"
            leaveTo="opacity-0"
          >
            <p className="text-sm text-gray-600">
              {t("Saved")}.
            </p>
          </Transition>
        </div>
      </form>
    </section>
  );
}

UpdatePasswordForm.propTypes = {
  className: PropTypes.string,
};
