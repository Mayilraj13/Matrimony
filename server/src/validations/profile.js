import { z } from 'zod';

const optionalText = (max = 200) => z.string().trim().max(max).optional();
const optionalTextList = z.array(z.string().trim().max(100)).max(30).optional();

export const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  date_of_birth: z.string().date(),
  gender: z.enum(['female', 'male', 'non_binary', 'other', 'prefer_not_to_disclose']),
  marital_status: z.string().trim().min(1).max(50),
  height_cm: z.number().int().min(100).max(250).optional(),
  mother_tongue: z.string().trim().max(100).optional(),
  profile_created_by: z.string().trim().max(100).optional(),
  public_display_name: optionalText(80),
  public_intro: optionalText(500),
  visibility: z.enum(['private', 'registered_users', 'public']).default('registered_users'),
  show_religion: z.boolean().optional(),
  show_cultural_details: z.boolean().optional(),
  photo_visibility: z.boolean().optional(),
  personal_details: z.object({
    education: optionalText(),
    qualification: optionalText(),
    occupation: optionalText(),
    company: optionalText(),
    work_location: optionalText(),
    annual_income: optionalText(100),
    country: optionalText(100),
    state: optionalText(100),
    city: optionalText(100),
    languages_known: optionalTextList
  }).strict().optional(),
  family_details: z.object({
    father_details: optionalText(500),
    mother_details: optionalText(500),
    siblings: optionalText(500),
    family_type: optionalText(100),
    family_values: optionalText(300),
    family_location: optionalText(200),
    additional_information: optionalText(1000)
  }).strict().optional(),
  cultural_details: z.object({
    religion: optionalText(100),
    community: optionalText(100),
    caste: optionalText(100),
    gothram: optionalText(100),
    star: optionalText(100),
    rasi: optionalText(100),
    lagnam: optionalText(100),
    family_deity: optionalText(100)
  }).strict().optional(),
  horoscope_details: z.object({
    horoscope_details: optionalText(2000),
    is_visible: z.boolean().optional()
  }).strict().optional(),
  partner_preferences: z.object({
    min_age: z.number().int().min(18).max(100).optional(),
    max_age: z.number().int().min(18).max(100).optional(),
    education: optionalTextList,
    occupation: optionalTextList,
    locations: optionalTextList,
    languages: optionalTextList,
    religions: optionalTextList,
    communities: optionalTextList
  }).strict().refine((value) =>
    value.min_age === undefined || value.max_age === undefined || value.min_age <= value.max_age,
  { message: 'Minimum preferred age cannot exceed maximum preferred age' }).optional()
}).strict();
