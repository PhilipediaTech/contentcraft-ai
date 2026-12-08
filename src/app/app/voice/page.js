import VoiceForm from "@/components/VoiceForm";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Your voice" };

export default async function VoicePage() {
  const { voiceAbout, voiceStyle, voiceAvoid } = await requireUser();
  return (
    <>
      <h1 className="mb-1 text-2xl sm:text-3xl">Your voice</h1>
      <p className="mb-6 max-w-xl text-soft">Say this once, and every draft and edit will sound more like you.</p>
      <section className="card max-w-2xl"><VoiceForm voice={{ voiceAbout, voiceStyle, voiceAvoid }} /></section>
    </>
  );
}
