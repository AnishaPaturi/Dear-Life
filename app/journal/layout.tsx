import AuthGate from "@/components/auth/AuthGate";
import { Lamp } from "@/components/journal/Lamp";
import { Chrome } from "@/components/journal/Chrome";
export default function JournalLayout({ children }: { children: React.ReactNode }) {
  return (<AuthGate><Chrome /><Lamp />{children}</AuthGate>);
}
