import { Companion } from "@/components/Companion";
import { LogoHomeLink } from "@/components/LogoHomeLink";

export default function AppPage() {
  return (
    <>
      <LogoHomeLink />
      <Companion conversationApp />
    </>
  );
}
