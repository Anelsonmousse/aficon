# Authentication Flow - Screen Order

## Sign Up Flow (New User Registration)

1. **Sign Up** (`sign_up.tsx`)
   - User enters email address
   - Navigates to: OTP Verify

2. **OTP Verify** (`otp_verify.tsx`)
   - User enters 6-digit OTP code sent to email
   - Can resend OTP code
   - Navigates to: Create Password

3. **Create Password** (`create_password.tsx`)
   - User creates password with requirements validation
   - Stores tokens and user data
   - Navigates to: Birthday

4. **Birthday** (`birthday.tsx`)
   - User selects date of birth
   - Validates age (must be 13+)
   - Navigates to: Full Name

5. **Full Name** (`full_name.tsx`)
   - User enters first name and last name
   - Navigates to: Country & Phone

6. **Country & Phone** (`country_phone.tsx`)
   - User selects country from list
   - User enters phone number
   - Navigates to: Username

7. **Username** (`username.tsx`)
   - User creates username/nickname
   - Navigates to: Gender

8. **Gender** (`gender.tsx`)
   - User selects gender (Male, Female, Other, Prefer not to say)
   - Calls API to update user profile with all collected data (username, first_name, last_name, gender, country, phone, dob)
   - Navigates to: Profile Picture

9. **Profile Picture** (`profile_picture.tsx`)
    - User can upload profile picture (optional, can skip)
    - Uploads image to API
    - Navigates to: Main App (/(tabs))

---

## Sign In Flow (Existing User)

1. **Sign In** (`sign_in.tsx`)
   - User enters email and password
   - Calls login API
   - Stores tokens and user data
   - Navigates to: Main App (/(tabs))

---

## Password Reset Flow (Forgot Password)

1. **Forgot Password** (`forgot_password.tsx`)
   - User enters email address
   - Sends password reset code
   - Navigates to: Reset Password

2. **Reset Password** (`reset_password.tsx`)
   - User enters 6-digit OTP code
   - User enters new password
   - Resets password via API
   - Navigates to: Sign In

---

## Complete Flow Diagram

```
SIGN UP FLOW:
sign_up → otp_verify → create_password → birthday → full_name → country_phone → username → gender → profile_picture → (tabs)

SIGN IN FLOW:
sign_in → (tabs)

PASSWORD RESET FLOW:
forgot_password → reset_password → sign_in
```

---

## Screen Files

- `app/auth/sign_up.tsx` - Email registration
- `app/auth/otp_verify.tsx` - OTP verification
- `app/auth/create_password.tsx` - Password creation
- `app/auth/birthday.tsx` - Date of birth selection
- `app/auth/full_name.tsx` - First and last name
- `app/auth/country_phone.tsx` - Country and phone number
- `app/auth/username.tsx` - Username creation
- `app/auth/gender.tsx` - Gender selection and profile data completion (API call)
- `app/auth/profile_picture.tsx` - Profile picture upload
- `app/auth/sign_in.tsx` - Email/password login
- `app/auth/forgot_password.tsx` - Password reset request
- `app/auth/reset_password.tsx` - New password with OTP

