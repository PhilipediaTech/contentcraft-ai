import SettingsForms from "@/components/SettingsForms";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <>
      <h1 className="mb-6 text-2xl sm:text-3xl">Settings</h1>
      <SettingsForms name={user.name} email={user.email} demo={Boolean(user.demoUntil)} />
    </>
  );
}
