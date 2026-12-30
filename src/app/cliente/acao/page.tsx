import { Suspense } from "react";
import EmailAction from "@/components/portal/EmailAction";

/** Abre os links dos e-mails do Firebase (criar senha e confirmar e-mail) no próprio site. */
export default function Page() {
  return (
    <Suspense>
      <EmailAction />
    </Suspense>
  );
}
