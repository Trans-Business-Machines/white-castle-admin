import type { Metadata } from "next"

import { UserGuideView } from "@/components/guide/user-guide-view"

export const metadata: Metadata = { title: "User Guide" }

export default function UserGuidePage() {
  return <UserGuideView />
}
