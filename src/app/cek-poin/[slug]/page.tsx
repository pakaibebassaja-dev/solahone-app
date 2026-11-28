import React from "react";
import { PublicLoyaltyView } from "@/components/PublicLoyaltyView";

export default function CekPoinPage({ params }: { params: { slug: string } }) {
  return <PublicLoyaltyView slug={params.slug} />;
}
