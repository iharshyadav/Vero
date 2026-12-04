"use client";

import { SignUp } from "@clerk/nextjs";

import { useClerkAppearance } from "@/hooks/use-clerk-appearance";

export default function SignUpPage() {
  const appearance = useClerkAppearance();
  return (
    <SignUp
      appearance={{
        ...appearance,
        elements: { cardBox: "shadow-none! border! border-border!" },
      }}
    />
  );
}
