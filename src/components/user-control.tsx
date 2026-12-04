"use client";

import { UserButton } from "@clerk/nextjs";

import { useClerkAppearance } from "@/hooks/use-clerk-appearance";

export const UserControl = () => {
  const appearance = useClerkAppearance();
  return (
    <UserButton
      appearance={{
        ...appearance,
        elements: { userButtonAvatarBox: "size-8! rounded-md!" },
      }}
    />
  );
};
