import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { supabase } from '../services/supabase.js';

const steps = [
  { title: 'Personal details', description: 'Start with the details that introduce you.' },
  { title: 'Family & background', description: 'Share family and work details that feel comfortable.' },
  { title: 'Preferences & account', description: 'Add optional horoscope details and create your account.' }
];

const stepFields = [
  ['full_name', 'date_of_birth', 'gender', 'marital_status', 'height_or_complexion', 'education', 'occupation', 'work_location', 'income'],
  ['family_deity', 'father_name', 'mother_name', 'siblings_male', 'siblings_female', 'married_siblings_male', 'married_siblings_female', 'own_house', 'place_of_birth', 'native_place', 'contact_number', 'current_address'],
  ['star', 'zodiac_sign', 'ascendant', 'expectations', 'sub_caste', 'horoscope_type', 'birth_time', 'dasha_balance', 'dasha_year', 'dasha_month', 'dasha_day', 'email', 'password', 'consent']
];

const defaultValues = {
  full_name: '',
  date_of_birth: '',
  gender: '',
  marital_status: '',
  family_deity: '',
  star: '',
  zodiac_sign: '',
  ascendant: '',
  education: '',
  occupation: '',
  work_location: '',
  income: '',
  height_or_complexion: '',
  father_name: '',
  mother_name: '',
  siblings_male: '',
  siblings_female: '',
  married_siblings_male: '',
  married_siblings_female: '',
  own_house: '',
  place_of_birth: '',
  native_place: '',
  contact_number: '',
  expectations: '',
  current_address: '',
  sub_caste: '',
  horoscope_type: '',
  birth_time: '',
  dasha_balance: '',
  dasha_year: '',
  dasha_month: '',
  dasha_day: '',
  email: '',
  password: '',
  consent: false
};

function isAdult(dateOfBirth) {
  const birthDate = new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();
  if (Number.isNaN(birthDate.getTime()) || birthDate > today) return false;

  let age = today.getFullYear() - birthDate.getFullYear();
  const birthdayHasNotPassed =
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate());
  if (birthdayHasNotPassed) age -= 1;
  return age >= 18;
}

const schema = z.object({
  full_name: z.string().trim().min(2, 'Enter your name').max(100),
  date_of_birth: z.string().date('Enter a valid date of birth'),
  gender: z.enum(['female', 'male', 'other'], {
    error: 'Choose an option'
  }),
  marital_status: z.string().min(1, 'Choose your marital status').max(50),
  family_deity: z.string().max(100),
  star: z.string().max(100),
  zodiac_sign: z.string().max(100),
  ascendant: z.string().max(100),
  education: z.string().max(150),
  occupation: z.string().max(150),
  work_location: z.string().max(150),
  income: z.string().max(100),
  height_or_complexion: z.string().max(100),
  father_name: z.string().max(100),
  mother_name: z.string().max(100),
  siblings_male: z.string().regex(/^\d*$/, 'Enter a whole number').max(3),
  siblings_female: z.string().regex(/^\d*$/, 'Enter a whole number').max(3),
  married_siblings_male: z.string().regex(/^\d*$/, 'Enter a whole number').max(3),
  married_siblings_female: z.string().regex(/^\d*$/, 'Enter a whole number').max(3),
  own_house: z.enum(['', 'yes', 'no', 'prefer_not_to_say']),
  place_of_birth: z.string().max(150),
  native_place: z.string().max(150),
  contact_number: z.string().max(30).regex(/^[+\d\s().-]*$/, 'Enter a valid phone number'),
  expectations: z.string().max(600),
  current_address: z.string().max(300),
  sub_caste: z.string().max(100),
  horoscope_type: z.string().max(100),
  birth_time: z.string().max(50),
  dasha_balance: z.string().max(150),
  dasha_year: z.string().regex(/^\d*$/, 'Enter a whole number').max(4),
  dasha_month: z.string().regex(/^\d*$/, 'Enter a whole number').max(3),
  dasha_day: z.string().regex(/^\d*$/, 'Enter a whole number').max(3),
  email: z.email('Enter a valid email address'),
  password: z.string().min(12, 'Use at least 12 characters'),
  consent: z.literal(true, { error: 'You must accept the Terms and Privacy Policy' })
}).superRefine((values, context) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(values.date_of_birth) && !isAdult(values.date_of_birth)) {
    context.addIssue({
      code: 'custom',
      path: ['date_of_birth'],
      message: 'You must be at least 18 years old to register.'
    });
  }
});

function Field({ name, label, tamil, register, errors, type = 'text', required = false, multiline = false, options, inputMode }) {
  const controlClass = 'mt-2 w-full rounded-lg border border-[#C5A059] bg-white px-3 py-3 text-sm text-[#4B111A] focus:border-[#6B1D2A]';
  const controlProps = { id: name, ...register(name), className: controlClass, required };

  return (
    <label htmlFor={name} className="block text-sm font-semibold text-[#4B111A]">
      <span className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span>{label}{required && <span aria-hidden="true"> *</span>}</span>
        {tamil && <span lang="ta" className="text-xs font-normal text-[#6B1D2A]">{tamil}</span>}
      </span>
      {options ? (
        <select {...controlProps}>
          <option value="">Select…</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : multiline ? (
        <textarea {...controlProps} rows={3} />
      ) : (
        <input {...controlProps} type={type} inputMode={inputMode} />
      )}
      {errors[name] && <span className="mt-1 block text-sm font-normal text-red-700">{errors[name].message}</span>}
    </label>
  );
}

export default function Register() {
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  const [accountCreated, setAccountCreated] = useState(false);
  const { register, handleSubmit, trigger, getValues, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onTouched'
  });

  async function nextStep() {
    setMessage('');
    const valid = await trigger(stepFields[step], { shouldFocus: true });
    if (!valid) return;
    if (step === 0 && !isAdult(getValues('date_of_birth'))) {
      setError('date_of_birth', {
        type: 'validate',
        message: 'You must be at least 18 years old to register.'
      }, { shouldFocus: true });
      return;
    }
    clearErrors('date_of_birth');
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    if (step < steps.length - 1) {
      void nextStep();
      return;
    }
    void handleSubmit(createAccount)(event);
  }

  async function createAccount(values) {
    setMessage('');
    if (!isAdult(values.date_of_birth)) {
      setError('date_of_birth', {
        type: 'validate',
        message: 'You must be at least 18 years old to register.'
      });
      setStep(0);
      return;
    }
    if (!supabase) {
      setMessage('Supabase is not configured.');
      return;
    }

    const { email, password, ...accountData } = values;
    delete accountData.consent;
    const { full_name, date_of_birth, gender, marital_status, ...biodata } = accountData;
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name, date_of_birth, gender, marital_status, biodata }
        }
      });
      if (error) {
        setMessage(error.message);
        return;
      }
      setAccountCreated(true);
      setMessage('Check your inbox for the Saathi verification email. Confirm your email, then sign in. You can add a private photo from Profile → Photos.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Account creation failed. Please try again.');
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <h1 className="font-display text-4xl font-semibold text-[#4B111A] sm:text-5xl">Create your account</h1>
      <p className="mt-2 text-sm leading-6 text-[#6B1D2A]">
        Complete three steps at your own pace. Only your basic profile and account details are required.
      </p>

      <ol aria-label="Registration progress" className="mt-7 grid grid-cols-3 gap-2 sm:gap-4">
        {steps.map((item, index) => (
          <li key={item.title} aria-current={index === step ? 'step' : undefined}>
            <div className={`h-1.5 rounded-full ${index <= step ? 'bg-[#6B1D2A]' : 'bg-[#FAF6F0]'}`} />
            <p className={`mt-2 text-xs font-semibold sm:text-sm ${index === step ? 'text-[#6B1D2A]' : 'text-[#6B1D2A]'}`}>
              <span className="sr-only">Step {index + 1}: </span>{item.title}
            </p>
          </li>
        ))}
      </ol>

      <form onSubmit={handleFormSubmit} noValidate className="mt-6 rounded-2xl border border-[#FAF6F0] bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#6B1D2A]">Step {step + 1} of {steps.length}</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#4B111A]">{steps[step].title}</h2>
          <p className="mt-1 text-sm leading-6 text-[#6B1D2A]">{steps[step].description}</p>
        </div>

        {step === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="full_name" label="Full name" tamil="வரன் பெயர்" register={register} errors={errors} required />
            <Field name="date_of_birth" label="Date of birth" tamil="பிறந்த தேதி" type="date" register={register} errors={errors} required />
            <Field name="gender" label="Gender" tamil="பாலினம்" register={register} errors={errors} required options={[
              { value: 'female', label: 'Female' },
              { value: 'male', label: 'Male' },
              { value: 'other', label: 'Other' }
            ]} />
            <Field name="marital_status" label="Marital status" tamil="திருமண நிலை" register={register} errors={errors} required options={[
              { value: 'Never married', label: 'Never married' },
              { value: 'Divorced', label: 'Divorced' },
              { value: 'Widowed', label: 'Widowed' },
              { value: 'Separated', label: 'Separated' }
            ]} />
            <Field name="height_or_complexion" label="Height / complexion" tamil="உயரம் / நிறம்" register={register} errors={errors} />
            <Field name="education" label="Education" tamil="கல்வித்தகுதி" register={register} errors={errors} />
            <Field name="occupation" label="Occupation" tamil="வேலை" register={register} errors={errors} />
            <Field name="work_location" label="Work location" tamil="இடம்" register={register} errors={errors} />
            <Field name="income" label="Income (optional)" tamil="வருமானம்" register={register} errors={errors} />
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="family_deity" label="Family deity" tamil="குலதெய்வம்" register={register} errors={errors} />
            <Field name="father_name" label="Father's name" tamil="தந்தை பெயர்" register={register} errors={errors} />
            <Field name="mother_name" label="Mother's name" tamil="தாயார் பெயர்" register={register} errors={errors} />
            <Field name="siblings_male" label="Brothers" tamil="உடன் பிறந்தவர்கள் — ஆண்" type="number" inputMode="numeric" register={register} errors={errors} />
            <Field name="siblings_female" label="Sisters" tamil="உடன் பிறந்தவர்கள் — பெண்" type="number" inputMode="numeric" register={register} errors={errors} />
            <Field name="married_siblings_male" label="Married brothers" tamil="திருமணமான ஆண் உடன்பிறப்புகள்" type="number" inputMode="numeric" register={register} errors={errors} />
            <Field name="married_siblings_female" label="Married sisters" tamil="திருமணமான பெண் உடன்பிறப்புகள்" type="number" inputMode="numeric" register={register} errors={errors} />
            <Field name="own_house" label="Own house" tamil="சொந்த வீடு" register={register} errors={errors} options={[
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
              { value: 'prefer_not_to_say', label: 'Prefer not to say' }
            ]} />
            <Field name="place_of_birth" label="Place of birth" tamil="பிறந்த ஊர்" register={register} errors={errors} />
            <Field name="native_place" label="Native place" tamil="பூர்வீகம்" register={register} errors={errors} />
            <Field name="contact_number" label="Contact number (optional)" tamil="தொடர்பு எண்" type="tel" inputMode="tel" register={register} errors={errors} />
            <Field name="current_address" label="Current address (optional)" tamil="தற்போதைய முகவரி" register={register} errors={errors} multiline />
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="star" label="Star" tamil="நட்சத்திரம்" register={register} errors={errors} />
            <Field name="zodiac_sign" label="Zodiac sign" tamil="ராசி" register={register} errors={errors} />
            <Field name="ascendant" label="Ascendant" tamil="லக்கனம்" register={register} errors={errors} />
            <Field name="horoscope_type" label="Horoscope type" tamil="ஜாதகவகை" register={register} errors={errors} />
            <Field name="birth_time" label="Birth time (optional)" tamil="பிறந்த நேரம்" register={register} errors={errors} />
            <Field name="dasha_balance" label="Dasha balance (optional)" tamil="ஜனன கால தசை இருப்பு" register={register} errors={errors} />
            <Field name="dasha_year" label="Dasha years" tamil="தசை வருடம்" type="number" inputMode="numeric" register={register} errors={errors} />
            <Field name="dasha_month" label="Dasha months" tamil="தசை மாதம்" type="number" inputMode="numeric" register={register} errors={errors} />
            <Field name="dasha_day" label="Dasha days" tamil="தசை நாள்" type="number" inputMode="numeric" register={register} errors={errors} />
            <Field name="sub_caste" label="Sub-caste (optional)" tamil="உட்பிரிவு" register={register} errors={errors} />
            <div className="sm:col-span-2">
              <Field name="expectations" label="Partner expectations (optional)" tamil="எதிர்பார்ப்பு" register={register} errors={errors} multiline />
            </div>

            <div className="sm:col-span-2">
              <div className="mb-5 rounded-xl bg-[#FAF6F0] p-4">
                <h3 className="text-sm font-bold text-[#4B111A]">Create your login</h3>
                <p className="mt-1 text-xs leading-5 text-[#6B1D2A]">Family, community, contact and horoscope details are optional. They are saved as a private account draft and are not published to member profiles by this form.</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field name="email" label="Email" register={register} errors={errors} type="email" required />
                <Field name="password" label="Password" register={register} errors={errors} type="password" required />
              </div>
              <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-[#4B111A]">
                <input type="checkbox" {...register('consent')} className="mt-1 h-4 w-4 accent-[#6B1D2A]" />
                <span>I confirm that I am at least 18 and accept the <Link className="font-semibold underline" to="/terms">Terms</Link> and <Link className="font-semibold underline" to="/privacy">Privacy Policy</Link>.</span>
              </label>
              {errors.consent && <p className="mt-1 text-sm text-red-700">{errors.consent.message}</p>}
            </div>
          </div>
        )}

        {message && (
          <div role="status" className="mt-5 rounded-lg bg-[#FAF6F0] p-3 text-sm text-[#6B1D2A]">
            <p>{message}</p>
            {accountCreated && <Link to="/login" className="mt-2 inline-block font-semibold underline">Go to sign in</Link>}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#FAF6F0] pt-5">
          <button type="button" onClick={() => setStep((current) => Math.max(current - 1, 0))} disabled={step === 0}
            className="min-h-11 rounded-lg border border-[#C5A059] px-4 py-2 text-sm font-semibold text-[#6B1D2A] transition hover:bg-[#FAF6F0] disabled:invisible">
            Back
          </button>
          <span className="text-xs text-[#6B1D2A]">Step {step + 1} of {steps.length}</span>
          {step < steps.length - 1 ? (
            <button type="button" onClick={nextStep} className="min-h-11 rounded-lg bg-[#6B1D2A] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#4B111A]">
              Next
            </button>
          ) : (
            <button type="submit" disabled={isSubmitting || accountCreated} className="min-h-11 rounded-lg bg-[#6B1D2A] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#4B111A] disabled:opacity-60">
              {isSubmitting ? 'Creating account…' : accountCreated ? 'Account created' : 'Create account'}
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
