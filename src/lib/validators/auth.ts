import { z } from "zod";

/** Login: email + password. */
export const signInSchema = z.object({
  email: z.email({ message: "Masukkan alamat email yang valid." }),
  password: z.string().min(1, { message: "Kata sandi wajib diisi." }),
});

export type SignInInput = z.infer<typeof signInSchema>;

/**
 * Public sign-up: always creates an owner + one organization. Note there is
 * NO role field here — role is set server-side only.
 */
export const signUpSchema = z.object({
  name: z.string().min(1, { message: "Nama wajib diisi." }),
  businessName: z.string().min(1, { message: "Nama usaha wajib diisi." }),
  email: z.email({ message: "Masukkan alamat email yang valid." }),
  password: z.string().min(8, { message: "Kata sandi minimal 8 karakter." }),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
