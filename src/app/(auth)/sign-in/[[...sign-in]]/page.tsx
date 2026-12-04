"use client";

import { SignIn } from "@clerk/nextjs";

import { useClerkAppearance } from "@/hooks/use-clerk-appearance";

export default function SignInPage() {
  const appearance = useClerkAppearance();
  return (
    <SignIn
      appearance={{
        ...appearance,
        elements: { cardBox: "shadow-none! border! border-border!" },
      }}
    />
  );
}
