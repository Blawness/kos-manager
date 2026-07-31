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
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Masuk — Kos Manager",
};

export default function SignInPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Masuk</CardTitle>
        <CardDescription>
          Masuk ke akun Anda untuk mengelola kos.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SignInForm />
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          Belum punya akun?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-foreground underline"
          >
            Daftar
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
