import type { Metadata } from "next";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = {
  title: "Daftar — Kos Manager",
};

export default function SignUpPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar sebagai pemilik</CardTitle>
        <CardDescription>
          Buat akun pemilik dan usaha kos Anda dalam satu langkah.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SignUpForm />
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          Sudah punya akun?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-foreground underline"
          >
            Masuk
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
